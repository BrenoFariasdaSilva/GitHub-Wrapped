import { demoStats } from '../../shared/stats.mjs';
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
test('home, demo story, navigation, card options and PNG export', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/2025');
    await expect(page.getByRole('heading', { name: 'Your year in code.' })).toBeVisible();
    await page.getByRole('link', { name: 'Watch a demo' }).click();
    await expect(page.getByText('Demo · synthetic data')).toBeVisible();
    await page.getByRole('button', { name: 'Next chapter' }).click();
    await expect(page.getByRole('heading', { name: 'contributions.' })).toBeVisible();
    await page.getByRole('button', { name: 'Skip to cards' }).click();
    await expect(page.getByRole('heading', { name: 'Download the cards.' })).toBeVisible();
    await expect(page.locator('.card-preview img')).toHaveCount(4);
    await page.getByRole('button', { name: 'Square 1:1' }).click();
    await page.getByRole('button', { name: 'Graphite', exact: true }).click();
    const event = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PNG ↓', exact: true }).first().click();
    const download = await event;
    expect(download.suggestedFilename()).toContain('square.png');
    const path = await download.path();
    expect(path).not.toBeNull();
    const data = await readFile(path!);
    expect(data.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(data.readUInt32BE(16)).toBe(1080);
    expect(data.readUInt32BE(20)).toBe(1080);
});
test('comparison demo and direct link to second variant', async ({ page }) => {
    await page.goto('/compare?mock=1&year=2025');
    await expect(page.getByRole('heading', { level: 2, name: '@demo', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: '@demo-friend', exact: true })).toBeVisible();
    await expect(page.getByText('Longest streak (days)')).toBeVisible();
    await page.getByRole('link', { name: 'Watch story' }).last().click();
    await expect(page.locator('.story-stage .eyebrow')).toHaveText('@demo-friend');
});
test('invalid username handled locally', async ({ page }) => { await page.goto('/2025'); await page.getByRole('textbox', { name: 'GitHub username', exact: true }).fill('a b'); await page.getByRole('button', { name: 'Unwrap 2025' }).click(); await expect(page.getByRole('alert')).toContainText('valid GitHub username'); });
test('API error rendered with retry and demo path', async ({ page }) => { await page.route('**/api/stats?*', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'GitHub user not found.' }) })); await page.goto('/story/2025/missing'); await expect(page.getByRole('alert')).toHaveText('GitHub user not found.'); await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible(); });

test('dashboard controls, featured cards and information routes', async ({ page }) => {
    await page.goto('/2025');
    await expect(page.locator('.feature-grid .feature')).toHaveCount(6);
    await page.getByRole('button', { name: 'Today' }).click();
    await expect(page.getByRole('button', { name: 'Today' })).toHaveClass(/selected/);
    await page.getByRole('button', { name: 'Feed', exact: true }).click();
    await expect(page.getByText('No public entries yet.')).toBeVisible();
    const globe = page.getByRole('img', { name: /Interactive world globe/ });
    await globe.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('+');
    await expect(globe).toBeFocused();
    await page.goto('/guide');
    await expect(page.getByRole('heading', { name: 'What’s in your Wrapped?' })).toBeVisible();
    await page.goto('/github-wrapped-2026');
    await expect(page.getByRole('heading', { name: 'What’s in your Wrapped?' })).toBeVisible();
    await page.goto('/sponsor');
    await expect(page.getByText('No sponsorship is configured', { exact: false })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('demo profile cards and missing-token recovery', async ({ page }) => {
    await page.goto('/profiles/demo?mock=1&year=2025');
    await expect(page.getByRole('heading', { name: '@demo in code.' })).toBeVisible();
    await expect(page.locator('.card-preview img')).toHaveCount(4);
    await page.getByRole('button', { name: 'Wide 4:3' }).click();
    await expect(page.getByText('1200 × 900 px')).toBeVisible();
    await expect(page.locator('.embed-panel')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/profiles/example');
    await expect(page.getByRole('alert')).toContainText('GITHUB_TOKEN');
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    await page.getByRole('link', { name: 'Back home' }).click();
    await expect(page.getByRole('heading', { name: 'Your year in code.' })).toBeVisible();
});

test('story timing pauses on command and when hidden', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-11T12:00:00Z') });
    await page.goto('/story/2025/demo?mock=1');
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Intro');
    await page.clock.runFor(9_100);
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Contributions');
    await page.getByRole('button', { name: 'Pause story' }).click();
    await page.clock.runFor(12_000);
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Contributions');
    await page.getByRole('button', { name: 'Play story' }).click();
    await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.getByRole('button', { name: 'Play story' })).toBeVisible();
    await page.clock.runFor(12_000);
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Contributions');
});

test('story keyboard, swipe and reduced-motion controls', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/story/2025/demo?mock=1');
    await expect(page.getByRole('button', { name: 'Play story' })).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Contributions');
    await page.evaluate(() => {
        const stage = document.querySelector('.story-stage')!;
        const start = new Touch({ identifier: 1, target: stage, clientX: 280, clientY: 400 });
        const end = new Touch({ identifier: 1, target: stage, clientX: 100, clientY: 400 });
        stage.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, changedTouches: [start] }));
        stage.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [end] }));
    });
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Streak');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Contributions');
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL('/2025');
});

test('late sponsor configuration keeps the card finale selected', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/config', async route => {
        await gate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ year: 2025, dataAvailable: false, sponsor: { name: 'Test Sponsor', url: 'https://example.com' } }) });
    });
    await page.goto('/story/2025/demo?mock=1');
    await page.getByRole('button', { name: 'Skip to cards' }).click();
    release();
    await expect(page.getByRole('button', { name: 'Sponsor', exact: true })).toBeVisible();
    await expect(page.locator('.story-progress [aria-current]')).toHaveAttribute('aria-label', 'Cards');
    await expect(page.locator('.story-final')).toBeVisible();
});

test('opted-in wrap records consent and shows public embed controls', async ({ page }) => {
    const stats = demoStats(2025);
    stats.demo = false;
    stats.profile = { ...stats.profile, login: 'octocat', name: 'Octocat', url: 'https://github.com/octocat' };
    await page.route('**/api/stats?*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(stats) }));
    await page.route('**/api/activity', route => route.request().method() === 'POST'
        ? route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}' })
        : route.continue());
    await page.goto('/2025');
    await page.getByRole('textbox', { name: 'GitHub username', exact: true }).first().fill('octocat');
    await page.getByRole('checkbox', { name: /Include my searched username/ }).check();
    const recorded = page.waitForRequest(r => r.url().endsWith('/api/activity') && r.method() === 'POST');
    await page.getByRole('button', { name: 'Unwrap 2025' }).first().click();
    expect((await recorded).postDataJSON()).toMatchObject({ login: 'octocat', year: 2025, publicFeed: true, source: 'Direct' });
    await page.getByRole('button', { name: 'Skip to cards' }).click();
    await expect(page.locator('.embed-panel')).toBeVisible();
    await expect(page.locator('.code-row code')).toContainText('/api/card?username=octocat');
    await page.getByRole('button', { name: 'HTML', exact: true }).click();
    await expect(page.locator('.code-row code')).toContainText('<img src=');
    await page.getByRole('button', { name: 'Image URL' }).click();
    await expect(page.locator('.code-row code')).toHaveText(/\/api\/card\?/);
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download 1200 × 630 PNG' }).click();
    const path = await (await pending).path();
    expect(path).not.toBeNull();
    const data = await readFile(path!);
    expect(data.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('comparison counts equal metrics as ties', async ({ page }) => {
    const stats = demoStats(2025);
    stats.demo = false;
    await page.route('**/api/stats?*', route => {
        const login = new URL(route.request().url()).searchParams.get('username');
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...stats, profile: { ...stats.profile, login, name: login } }) });
    });
    await page.goto('/compare?a=alice&b=bob&year=2025');
    await expect(page.locator('.duel-score strong').first()).toHaveText('0');
    await expect(page.locator('.duel-score strong').last()).toHaveText('0');
    await expect(page.locator('.duel-score small')).toHaveText('4 tied');
    await expect(page.locator('.duel-row .winner')).toHaveCount(0);
});

test('late comparison responses cannot replace a newer pair', async ({ page }) => {
    const stats = demoStats(2025);
    stats.demo = false;
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/stats?*', async route => {
        const login = new URL(route.request().url()).searchParams.get('username');
        if (login === 'alice' || login === 'bob') await gate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...stats, profile: { ...stats.profile, login, name: login } }) });
    });
    await page.goto('/compare?a=alice&b=bob&year=2025');
    await page.getByRole('textbox', { name: 'First GitHub username' }).fill('charlie');
    await page.getByRole('textbox', { name: 'Second GitHub username' }).fill('dave');
    await page.getByRole('button', { name: 'Compare →' }).click();
    await expect(page.getByRole('heading', { level: 2, name: '@charlie' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: '@dave' })).toBeVisible();
    const oldResponses = Promise.all(['alice', 'bob'].map(login => page.waitForResponse(r => new URL(r.url()).searchParams.get('username') === login)));
    release();
    await oldResponses;
    await expect(page.getByRole('heading', { level: 2, name: '@alice' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: '@bob' })).toHaveCount(0);
});

test('compatibility story routes and successful pages avoid browser errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto('/2025?u=demo&mock=1');
    await expect(page).toHaveURL(/\/story\/2025\/demo\?mock=1/);
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Intro');
    await page.goto('/2025/demo?mock=1');
    await expect(page.locator('.story-stage')).toHaveAttribute('data-chapter', 'Intro');
    await page.goto('/profiles/demo?mock=1&year=2025');
    await expect(page.locator('.card-preview img')).toHaveCount(4);
    await page.goto('/compare?mock=1&year=2025');
    await expect(page.locator('.duel-row')).toHaveCount(4);
    expect(errors).toEqual([]);
});

test('Pages loads six lazy featured cards two at a time and advances past a failed image', async ({ page }) => {
    await page.route('**/api/config', route => route.fulfill({ json: {
        year: 2026, dataAvailable: true, activityAvailable: false, sponsor: null
    } }));
    let active = 0, peak = 0;
    const names = new Set<string>();
    await page.route('**/api/card?*', async route => {
        const login = new URL(route.request().url()).searchParams.get('username')!;
        names.add(login);
        peak = Math.max(peak, ++active);
        await new Promise(resolve => setTimeout(resolve, login === 'torvalds' ? 150 : 30));
        active--;
        await route.fulfill(login === 'octocat' && route.request().url().includes('year=2026') ? { status: 503 } : {
            contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"/>'
        });
    });
    await page.goto('/2026');
    await page.locator('.feature-grid').scrollIntoViewIfNeeded();
    await expect(page.locator('img.feature-real')).toHaveCount(5);
    await expect(page.locator('.feature-art strong')).toHaveText('octocat');
    await expect.poll(() => page.locator('img.feature-real').evaluateAll(images =>
        images.filter(image => (image as HTMLImageElement).naturalWidth > 0).length)).toBe(5);
    expect(names.size).toBe(6);
    await page.getByRole('link', { name: 'Missed 2025?', exact: false }).click();
    await expect(page.locator('.feature-art')).toHaveCount(6);
    await page.goto('/2025');
    await page.locator('.feature-grid').scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('img.feature-real').evaluateAll(images =>
        images.filter(image => (image as HTMLImageElement).naturalWidth > 0).length)).toBe(6);
    expect(peak).toBeLessThanOrEqual(2);
});

test('reuse successful profiles across stories, profiles and comparisons, retry errors', async ({ page }) => {
    const sample = demoStats();
    const calls: string[] = [];
    await page.route('**/api/stats?*', route => {
        const login = new URL(route.request().url()).searchParams.get('username')!.toLowerCase();
        calls.push(login);
        if (calls.length === 1) return route.fulfill({ status: 429, json: { error: 'Busy' } });
        return route.fulfill({ json: { ...sample, demo: false, profile: { ...sample.profile, login } } });
    });
    await page.goto('/story/' + new Date().getUTCFullYear() + '/Alice');
    await page.getByRole('button', { name: 'Retry' }).click();
    await page.getByRole('button', { name: 'Skip to cards' }).click();
    await page.getByRole('link', { name: 'Public profile' }).click();
    await expect(page.locator('.profile-hero')).toBeVisible();
    await page.getByLabel('Git Wrapped home').click();
    await page.locator('input[name=a]').fill('ALICE');
    await page.locator('input[name=b]').fill('Bob');
    await page.locator('.compare-form button').click();
    await expect(page.locator('.duel')).toBeVisible();
    expect(calls).toEqual(['alice', 'alice', 'bob']);
});

test('historical editions survive story, guide and home navigation', async ({ page }) => {
    await page.route('**/api/config', route => route.fulfill({ json: { dataAvailable: false } }));
    await page.goto('/?year=2008&u=demo&mock=1');
    await expect(page.locator('.story-header b')).toHaveText('2008');
    await page.getByLabel('Close story').click();
    await expect(page).toHaveURL('/2008');
    await expect(page.locator('a[href="/2007"]')).toHaveCount(0);
    await page.locator('footer a[href^="/guide"]').click();
    await expect(page.locator('header b')).toHaveText('2008');
    await page.getByLabel('Git Wrapped home').click();
    await expect(page).toHaveURL('/2008');
    await page.goto('/2024?year=2025');
    await expect(page.getByRole('link', { name: 'Watch a demo' })).toHaveAttribute('href', '/story/2024/demo?mock=1');
});

test('edition dropdown defaults to UTC year and retains form and route context', async ({ page }) => {
    await page.route('**/api/config', route => route.fulfill({ json: { dataAvailable: false } }));
    const current = new Date().getUTCFullYear();
    const selector = page.getByRole('combobox', { name: 'Edition year', exact: true });
    await page.goto('/');
    await expect(selector).toHaveText(String(current));
    const choose = async (year: string) => {
        await selector.click();
        await page.getByRole('listbox').getByRole('option', { name: year, exact: true }).click();
        await expect(selector).toHaveText(year);
    };
    await selector.click();
    await expect(page.getByRole('listbox').getByRole('option')).toHaveText(
        Array.from({ length: current - 2007 }, (_, i) => String(current - i))
    );
    await selector.press('Escape');
    await page.locator('input[name=username]').fill('octocat');
    await choose('2008');
    await expect(page.getByRole('button', { name: 'Unwrap 2008' })).toBeVisible();
    await expect(page.locator('input[name=username]')).toHaveValue('octocat');
    await page.reload();
    await expect(selector).toHaveText('2008');
    await page.goto('/2024');
    await choose('2025');
    await expect(page).toHaveURL('/2025');
    await page.goBack();
    await expect(selector).toHaveText('2024');
    await page.goto('/profiles/demo?mock=1&year=2025');
    await choose('2024');
    await expect(page.locator('.profile-hero a.primary')).toHaveAttribute('href', '/story/2024/demo?mock=1');
    await page.goto('/compare?year=2025');
    await page.locator('[name=left]').fill('octocat');
    await page.locator('[name=right]').fill('torvalds');
    await choose('2024');
    await expect(page).toHaveURL('/compare?year=2024');
    await expect(page.locator('[name=left]')).toHaveValue('octocat');
    await expect(page.locator('[name=right]')).toHaveValue('torvalds');
    await expect(page.locator('.duel')).toHaveCount(0);
    await page.goto('/compare?mock=1&year=2024');
    await choose('2008');
    await expect(page.locator('.duel')).toBeVisible();
    await expect(page.locator('select[name=year] option:checked')).toHaveText('2008');
    await expect(page.locator('.duel a').first()).toHaveAttribute('href', /story\/2008\//);
});

test('year wheel opens below the trigger and only commits explicit choices', async ({ page }) => {
    await page.route('**/api/config', route => route.fulfill({ json: { dataAvailable: false } }));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/2024');
    const trigger = page.getByRole('combobox', { name: 'Edition year' });
    const wheel = page.getByRole('listbox');
    await trigger.click();
    await expect(wheel).toBeVisible();
    const button = (await trigger.boundingBox())!, list = (await wheel.boundingBox())!;
    expect(list.y).toBeGreaterThan(button.y + button.height);
    expect(list.x).toBeGreaterThanOrEqual(0);
    expect(list.x + list.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await wheel.hover();
    await page.mouse.wheel(0, 310);
    await expect.poll(() => wheel.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await expect(trigger).not.toHaveAttribute('aria-activedescendant', 'year-2024');
    await expect(wheel.locator('.active')).toBeInViewport();
    await expect(page).toHaveURL('/2024');
    await trigger.press('Escape');
    await expect(wheel).toBeHidden();
    await trigger.press('ArrowDown');
    await trigger.press('End');
    await expect(trigger).toHaveAttribute('aria-activedescendant', 'year-2008');
    await trigger.press('ArrowUp');
    await trigger.press('Enter');
    await expect(page).toHaveURL('/2009');
    await expect(wheel).toBeHidden();
    await trigger.click();
    await expect(wheel.getByRole('option', { selected: true })).toBeInViewport();
    await page.locator('h1').click();
    await expect(wheel).toBeHidden();
    await trigger.click();
    await trigger.press('Tab');
    await expect(wheel).toBeHidden();
    await trigger.click();
    // Dispatch in the same task, before a browser can deliver scrollend.
    await trigger.evaluate(button => {
        document.getElementById('edition-years')!.scrollTo({ top: 0, behavior: 'instant' });
        button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    await expect(trigger).toHaveText(String(new Date().getUTCFullYear() - 2));
});

test('privacy policy is directly accessible without profile or tracking requests', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', request => {
        const url = new URL(request.url());
        if (url.pathname.startsWith('/api/') || url.hostname !== '127.0.0.1') requests.push(url.pathname);
    });
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
    await expect(page).toHaveTitle(/Privacy Policy/);
    await expect(page.locator('main time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
    await expect(page.locator('main')).toContainText('one-minute windows');
    await expect(page.locator('main')).toContainText('15 minutes');
    await expect(page.locator('main')).toContainText('five minutes');
    await expect(page.getByRole('link', { name: 'Cloudflare Privacy Policy' })).toHaveAttribute('href', 'https://www.cloudflare.com/privacypolicy/');
    await expect(page.getByRole('link', { name: 'GitHub General Privacy Statement' })).toHaveAttribute('href', 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement');
    await expect(page.locator('main a[rel~="noreferrer"]')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(requests).toEqual([]);
});

test('shared footer carries just the edition to privacy and back', async ({ page }) => {
    await page.route('**/api/config', route => route.fulfill({ json: { dataAvailable: false } }));
    const link = page.locator('footer').getByRole('link', { name: 'Privacy Policy', exact: true });
    for (const path of ['/2024', '/guide?year=2024', '/sponsor?year=2024',
        '/profiles/demo?mock=1&year=2024', '/compare?mock=1&a=alice&b=bob&year=2024']) {
        await page.goto(path);
        await expect(link).toHaveAttribute('href', '/privacy?year=2024');
    }
    await link.click();
    await expect(page).toHaveURL('/privacy?year=2024');
    await page.reload();
    await expect(page.locator('header b')).toHaveText('2024');
    await page.getByLabel('Git Wrapped home').click();
    await expect(page).toHaveURL('/2024');
    await expect(page).not.toHaveTitle(/Privacy Policy/);
});

test('real profile cards and embed use the same-origin raster avatar', async ({ page }) => {
    const avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP8z4AdMOEQH6QSAM1BAQ/oQeJvAAAAAElFTkSuQmCC';
    const stats = demoStats(2025);
    stats.demo = false;
    stats.profile.login = 'alice';
    stats.profile.avatarUrl = 'https://github.com/alice.png?size=120';
    await page.route('**/api/stats?*', route => route.fulfill({ json: stats }));
    await page.route('**/api/avatar?username=alice', route => route.fulfill({ json: { avatar } }));
    await page.goto('/profiles/alice?year=2025');
    await expect(page.locator('.card-preview img')).toHaveCount(4);
    for (const img of await page.locator('.card-preview img').all()) {
        await expect.poll(async () => decodeURIComponent((await img.getAttribute('src')) ?? '')).toContain(avatar);
    }
    await expect.poll(async () => decodeURIComponent((await page.locator('.embed-preview').getAttribute('src')) ?? '')).toContain(avatar);
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PNG ↓', exact: true }).first().click();
    const path = await (await pending).path();
    const png = (await readFile(path!)).toString('base64');
    const pixel = await page.evaluate(async encoded => {
        const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + encoded)).blob());
        const canvas = document.createElement('canvas');
        canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(image, 0, 0);
        const at = Math.round(52 * image.width / 600);
        return Array.from(ctx.getImageData(at, at, 1, 1).data);
    }, png);
    expect(pixel).toEqual([255, 0, 0, 255]);
});
