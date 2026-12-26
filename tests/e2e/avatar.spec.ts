import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { SIZES, STYLES, THEMES } from '../../shared/card.mjs';
import { demoStats } from '../../shared/stats.mjs';

const red = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP8z4AdMOEQH6QSAM1BAQ/oQeJvAAAAAElFTkSuQmCC';
const blue = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAIElEQVR4AdzKQQ0AAACCQGb/zmoCA8jG7wT2uoDZBwgAAAD//w36lLMAAAAGSURBVAMAY8kQATxKvIsAAAAASUVORK5CYII=';

test.beforeEach(async ({ page }) => {
    await page.addLocatorHandler(page.locator('.project-star-prompt'), async () => {
        await page.getByRole('button', { name: 'Not now' }).click();
    });
    await page.route('**/api/stats?*', route => {
        const stats = demoStats(2025);
        stats.demo = false;
        stats.profile.login = new URL(route.request().url()).searchParams.get('username')!;
        stats.profile.avatarUrl = stats.profile.login === 'alice' ? red : blue;
        return route.fulfill({ json: stats });
    });
});

async function pixels(preview: Locator, png = '') {
    return preview.evaluate(async (element, src) => {
        const image = src ? new Image() : element as HTMLImageElement;
        if (src) image.src = src;
        await image.decode();
        const ctx = document.createElement('canvas').getContext('2d')!;
        const at = Math.round(52 * image.naturalWidth / 600);
        ctx.drawImage(image, -at, -at);
        return [image.naturalWidth, image.naturalHeight, ...ctx.getImageData(0, 0, 1, 1).data];
    }, png);
}

async function checkDownload(page: Page, button: Locator, preview: Locator, name: string, expected: number[]) {
    const pending = page.waitForEvent('download');
    await button.click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe(name);
    const bytes = await readFile(await download.path());
    expect(await pixels(preview, 'data:image/png;base64,' + bytes.toString('base64'))).toEqual(expected);
}

for (const theme of THEMES) {
    test('avatar pixels in previews and downloads for ' + theme.id, async ({ page }) => {
        await page.route('**/api/avatar?*', route => route.fulfill({ json: { avatar: red } }));
        await page.goto('/profiles/alice?year=2025');
        await page.getByRole('button', { name: theme.name, exact: true }).click();
        for (const { id, width, height } of SIZES) {
            const embed = id === 'embed';
            if (!embed) await page.locator('[aria-label="Card size"] button').nth(SIZES.findIndex(s => s.id === id)).click();
            for (const style of embed ? ['bento'] : STYLES) {
                const preview = embed ? page.locator('.embed-preview') : page.getByAltText(style + ' card for alice');
                const button = embed ? page.getByRole('button', { name: /Download 1200/ }) :
                    page.locator('.card-option').filter({ has: preview }).getByRole('button');
                const expected = [width, height, 255, 0, 0, 255];
                await expect.poll(() => pixels(preview)).toEqual(expected);
                await checkDownload(page, button, preview, `git-wrapped-alice-2025-${style}-${theme.id}-${id}.png`, expected);
            }
        }
    });
}

test('late avatar and pending download cannot follow navigation to another profile', async ({ page }) => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/avatar?username=alice', async route => {
        await gate;
        await route.fulfill({ json: { avatar: red } });
    });
    await page.route('**/api/avatar?username=bob', route => route.fulfill({ json: { avatar: blue } }));
    const downloads: string[] = [];
    page.on('download', d => downloads.push(d.suggestedFilename()));
    const request = page.waitForRequest('**/api/avatar?username=alice');
    await page.goto('/profiles/alice?year=2025');
    await request;
    await page.locator('.card-option button').first().click();
    await expect(page.locator('.card-option button').first()).toBeDisabled();
    await page.evaluate(() => {
        history.pushState({}, '', '/profiles/bob?year=2025');
        dispatchEvent(new PopStateEvent('popstate'));
    });
    const preview = page.getByAltText('bento card for bob');
    const expected = [1080, 1920, 0, 0, 255, 255];
    await expect.poll(() => pixels(preview)).toEqual(expected);
    const late = page.waitForResponse('**/api/avatar?username=alice');
    release();
    await (await late).finished();
    const name = 'git-wrapped-bob-2025-bento-festival-story.png';
    await checkDownload(page, page.locator('.card-option button').first(), preview, name, expected);
    expect(downloads).toEqual([name]);
    expect(await pixels(preview)).toEqual(expected);
});

test('malformed avatar response keeps the fallback and logs only the failure stage', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', message => {
        if (message.type() === 'warning') warnings.push(message.text());
    });
    await page.route('**/api/avatar?*', route => route.fulfill({ body: 'private details' }));
    await page.goto('/profiles/alice?year=2025');
    await expect.poll(() => warnings).toContain('Avatar request failed: json');
    expect(warnings.join(' ')).not.toContain('private details');
    const preview = page.locator('.embed-preview');
    expect(decodeURIComponent(await preview.getAttribute('src') ?? '')).not.toContain('<image');
    const expected = await pixels(preview);
    expect(expected.slice(2)).not.toEqual([255, 0, 0, 255]);
    await checkDownload(page, page.getByRole('button', { name: /Download 1200/ }), preview,
        'git-wrapped-alice-2025-bento-festival-embed.png', expected);
});

test('Pages can preload scripts from nested story URLs before parsing the base element', async ({ request }) => {
    const html = await (await request.get('/story/2025/alice')).text();
    // Pages promotes modulepreload links into HTTP Link headers, resolved against the request path.
    const links = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)];
    expect(links.length).toBeGreaterThan(0);
    for (const [, href] of links) expect(href).toMatch(/^\/[^/]+\.js$/);
});
