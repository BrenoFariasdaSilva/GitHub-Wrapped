import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { avatarData } from '../shared/avatar.mjs';
import { cardSvg } from '../shared/card.mjs';

// Re-encode once so no upstream metadata or remote references enter the snapshot.
async function snapshotAvatar(browser, source) {
    if (!source) return '';
    const page = await browser.newPage({ viewport: { width: 120, height: 120 }, deviceScaleFactor: 1 });
    try {
        await page.setContent('<body style="margin:0"><img width="120" height="120" style="object-fit:cover"></body>');
        const decoded = await page.locator('img').evaluate(async (img, src) => {
            img.src = src;
            return img.decode().then(() => true, () => false);
        }, source);
        if (!decoded) return '';
        return 'data:image/png;base64,' + (await page.screenshot()).toString('base64');
    } finally {
        await page.close();
    }
}

export function matchesAvatar(request, site, login) {
    return request.method() === 'GET' &&
        request.url() === site + '/api/avatar?username=' + encodeURIComponent(login);
}

// Serve the production build inside an isolated browser context. Use the same
// anonymous results for every view, even if the live calendar changes mid-run.
export async function renderShowcase({ site, profile, story, compare, accounts, cards, save, fetchAvatar = avatarData }) {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({
            viewport: { width: 1280, height: 1100 }, deviceScaleFactor: 2,
            reducedMotion: 'reduce', timezoneId: 'UTC', locale: 'en-US', serviceWorkers: 'block'
        });
        const snapshots = await Promise.all(accounts.map(async account => {
            const avatarUrl = await snapshotAvatar(browser, await fetchAvatar(account.profile));
            return { ...account, profile: { ...account.profile, avatarUrl } };
        }));
        const primary = snapshots[0];
        const avatar = primary.profile.avatarUrl;
        const failures = [];
        page.on('pageerror', () => failures.push('Application error'));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            const path = url.pathname;
            if (matchesAvatar(route.request(), site, primary.profile.login)) {
                return route.fulfill({ json: { avatar } });
            }
            if (url.origin === site) {
                if ([profile, story, compare].includes(url.href)) {
                    return route.fulfill({ path: 'dist/git-wrapped/browser/index.html' });
                }
                if (/^\/[\w.-]+\.(js|css|svg)$/.test(path)) {
                    return route.fulfill({ path: 'dist/git-wrapped/browser' + path });
                }
                if (path === '/api/config') {
                    return route.fulfill({ json: { year: primary.year, dataAvailable: true, activityAvailable: false, sponsor: null } });
                }
                if (path === '/api/stats') {
                    const account = snapshots.find(a => a.profile.login === url.searchParams.get('username')
                        && String(a.year) === url.searchParams.get('year'));
                    if (account) return route.fulfill({ json: account });
                }
            }
            failures.push('Unexpected request');
            return route.abort();
        });

        async function capture(name, start, end, pad = 0) {
            await page.locator(start).waitFor();
            await page.evaluate(async () => {
                window.scrollTo({ top: 0, behavior: 'instant' });
                await document.fonts.ready;
                await Promise.all(Array.from(document.images, img => img.decode()));
            });
            const box = await page.locator(start).boundingBox();
            const y = Math.max(0, Math.floor(box.y - pad));
            const bottom = end ? (await page.locator(end).boundingBox()).y : box.y + box.height + pad;
            const clip = { x: 0, y, width: page.viewportSize().width, height: Math.floor(bottom - y) };
            save('screenshots/' + name + '.png', await page.screenshot({ clip, fullPage: true, animations: 'disabled' }));
        }

        const avatarResponse = page.waitForResponse(response =>
            matchesAvatar(response.request(), site, primary.profile.login));
        await page.goto(profile);
        assert.ok((await avatarResponse).ok());
        if (avatar) {
            await page.waitForFunction(expected => {
                const previews = document.querySelectorAll('.card-preview img, .embed-panel img');
                return previews.length === 5 && [...previews].every(img => decodeURIComponent(img.src).includes(expected));
            }, avatar);
        }
        await page.locator('.profile-hero').waitFor();
        await capture('dashboard', '.header', '.card-studio');
        await capture('studio', '.card-studio', '.embed-panel');
        await capture('details', '.detail-section');
        await capture('embed', '.embed-panel', null, 20);

        await page.setViewportSize({ width: 1024, height: 1200 });
        await page.goto(compare);
        await capture('compare', '.duel', null, 24);
        assert.deepEqual(await page.locator('.duel-header h2').allTextContents(), accounts.map(a => '@' + a.profile.login));
        const values = await page.locator('.duel-row b').allTextContents();
        assert.deepEqual(values.map(v => Number(v.replaceAll(',', ''))),
            ['total', 'longestStreak', 'activeDays', 'stars'].flatMap(key => accounts.map(a => a[key])));

        await page.setViewportSize({ width: 1080, height: 910 });
        await page.goto(story);
        for (const chapter of ['Intro', 'Contributions', 'Streak', 'Best month', 'Best day', 'Stars', 'Languages', 'Power']) {
            await page.getByRole('button', { name: chapter, exact: true }).click();
            await page.locator('.story-stage[data-chapter="' + chapter + '"]').waitFor();
            await capture(chapter.toLowerCase().replace(' ', '-'), '.story-page');
        }
        assert.deepEqual(failures, []);

        // Rasterize the actual standalone SVGs at their declared export sizes.
        const canvas = await browser.newPage({ deviceScaleFactor: 1 });
        for (const { style, theme, size } of cards) {
            const svg = cardSvg(primary, style, theme, size.id, avatar) + '\n';
            save(style + '.svg', svg);
            await canvas.setViewportSize({ width: size.width, height: size.height });
            await canvas.setContent('<body style="margin:0"><img src="data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') + '"></body>');
            await canvas.locator('img').evaluate(img => img.decode());
            save(style + '.png', await canvas.screenshot());
        }
    } finally {
        await browser.close();
    }
}
