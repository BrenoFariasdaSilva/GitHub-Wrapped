import { demoStats } from '../shared/stats.mjs';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../functions/api/[[path]].js';
import { publicStats, repositories } from '../server/public.mjs';

const now = new Date('2026-01-01T12:00:00Z');
const clock = () => now;
const day = '<td data-date="2026-01-01"></td> <tool-tip for="day">3 contributions on January 1st.</tool-tip>';
const row = 'Repositories <span title="1" class="Counter"></span><li itemprop="owns"><a href="/alice/test" itemprop="name codeRepository">test</a><span itemprop="programmingLanguage">Python</span><span><svg aria-label="star"></svg>1,234</span></li>';
const run = (handler, path, options) => handler({ request: new Request('https://example.org/api/' + path, options) });
const fetcher = async url => new Response(url.includes('/contributions?') ? day : row);

test('anonymous calendar and repository parsing preserves units and drops upstream metadata', async () => {
    const stats = await publicStats('alice', 2026, now, async (url, init) => {
        assert.equal(new URL(url).origin, 'https://github.com');
        assert.equal(init.redirect, 'manual');
        assert.equal(new Headers(init.headers).has('authorization'), false);
        return fetcher(url);
    });
    assert.equal(stats.stars, 1234);
    assert.equal(stats.total, 3);
    assert.equal(stats.rank, null);
    assert.equal(stats.commitCount, null);
    assert.equal(stats.languages[0].repositories, 1);
    assert.equal(stats.languages[0].bytes, undefined);
});

test('reject missing days, redirects, oversized pages, duplicate repos and malformed numeric data', async () => {
    for (const response of [new Response(''), new Response('', { status: 302 }), new Response('x'.repeat(800001))]) {
        await assert.rejects(publicStats('alice', 2026, now, async () => response), { status: 502 });
    }
    for (const bad of [row + row, row.replace('alice', 'bob'), row.replace('1,234', '1,,1'), row.replace('1,234', '9'.repeat(40))]) {
        assert.throws(() => repositories(bad, 'alice', new Map()), { status: 502 });
    }
    assert.throws(() => repositories(row.replace('title="1"', 'title="301"'), 'alice', new Map()), { status: 422 });
});

test('Pages validates requests before doing any upstream work and disables analytics', async () => {
    let calls = 0;
    const h = createHandler(() => { calls++; }, clock);
    for (const path of ['stats?username=a--b', 'stats?username=x&year=2e3', 'stats?username=x&username=y', 'stats?username=x&year=2027', 'demo?variant=2', 'card?username=x&theme=9', 'card?username=x&style=z', 'card?username=x&size=z', 'config?extra=1']) {
        assert.equal((await run(h, path)).status, 400);
    }
    assert.equal((await run(h, 'activity')).status, 404);
    assert.equal((await run(h, 'stats', { method: 'POST', body: '{}' })).status, 405);
    assert.equal((await (await run(h, 'config')).json()).activityAvailable, false);
    assert.equal((await (await run(h, 'demo')).json()).demo, true);
    assert.equal(calls, 0);
});

test('Pages isolates profiles and years, reuses stats across SVG aliases and resets quotas', async () => {
    let time = now.getTime(), calls = 0;
    const h = createHandler(async (login, year) => {
        calls++;
        return year === 2026 && login === 'alice' ? publicStats(login, year, now, fetcher) : { login, year };
    }, () => new Date(time));
    const request = path => run(h, path + '?username=alice&year=2026');
    assert.equal((await (await request('stats')).json()).total, 3);
    for (const path of ['card', 'github/wrapped-card']) {
        const svg = await request(path);
        assert.match(svg.headers.get('content-security-policy'), /sandbox/);
        assert.match(await svg.text(), /<svg.*alice/);
    }
    assert.equal(calls, 1);
    assert.equal((await (await run(h, 'stats?username=bob')).json()).login, 'bob');
    assert.equal((await (await run(h, 'stats?username=alice&year=2025')).json()).year, 2025);
    assert.equal(calls, 3);
    for (let i = 3; i < 12; i++) assert.equal((await request('stats')).status, 200);
    assert.equal((await request('stats')).status, 429);
    assert.equal((await request('card')).status, 200);
    time += 60000;
    assert.equal((await request('stats')).status, 200);
    time += 900000;
    await request('stats');
    assert.equal(calls, 4);
});

test('Pages hides upstream failures and does not cache them', async () => {
    let calls = 0;
    const h = createHandler(() => { calls++; throw Error('internal detail'); }, clock);
    for (let i = 0; i < 2; i++) {
        const r = await run(h, 'stats?username=x');
        assert.equal(r.status, 502);
        assert.doesNotMatch(await r.text(), /internal detail/);
    }
    assert.equal(calls, 2);
});

const featured = ['torvalds', 'yyx990803', 'BrenoFariasdaSilva', 'octocat', 'taylorotwell', 'levelsio'];
const fixture = login => ({ ...demoStats(2026, 0, now), profile: { login } });

test('six distinct cold cards complete with at most four active lookups, even with a slow first lookup', async () => {
    let active = 0, peak = 0, release;
    const gate = new Promise(resolve => { release = resolve; });
    const starts = [];
    const h = createHandler(async login => {
        starts.push(login);
        peak = Math.max(peak, ++active);
        if (login === featured[0]) await gate;
        else await delay(10);
        active--;
        return fixture(login);
    }, clock);
    const [slow, ...rest] = featured.map(login => run(h, 'card?username=' + login));
    assert.deepEqual(starts, featured.slice(0, 4));
    const others = await Promise.all(rest);
    release();
    const responses = [await slow, ...others];
    assert.equal(peak, 4);
    assert.equal(starts.length, 6);
    for (const [i, r] of responses.entries()) {
        assert.equal(r.status, 200);
        assert.ok((await r.text()).includes(featured[i]));
    }
});

test('duplicates share one lookup across routes and casing but render separately and count against quota', async () => {
    let calls = 0;
    const h = createHandler(async login => { calls++; await delay(10); return fixture(login); }, clock);
    const requests = ['stats?username=Alice', 'card?username=alice&size=wide', 'github/wrapped-card?username=ALICE&size=story'];
    const [stats, wide, story] = await Promise.all(requests.map(path => run(h, path)));
    assert.equal(calls, 1);
    assert.equal((await stats.json()).profile.login, 'Alice');
    assert.equal(wide.headers.get('cache-control'), 'private, max-age=300');
    assert.match(await wide.text(), /height="900"/);
    assert.match(await story.text(), /height="1920"/);
    for (let i = 1; i < 12; i++) assert.equal((await run(h, requests[0])).status, 200);
    assert.equal((await run(h, requests[0])).status, 429);
});

test('queue size and time are bounded, stalled loads expire and slots recover', async () => {
    let calls = 0;
    const h = createHandler(async login => {
        if (++calls <= 4) return new Promise(() => {});
        return { login };
    }, clock, { queueMs: 25, loadMs: 150 });
    const jobs = Array.from({ length: 8 }, (_, i) => run(h, 'stats?username=u' + i));
    const overflow = await run(h, 'stats?username=overflow');
    assert.equal(overflow.status, 503);
    assert.deepEqual(await overflow.json(), { error: 'Busy. Try again later.' });
    for (const r of await Promise.all(jobs)) assert.equal(r.status, 503);
    assert.equal(calls, 4);
    assert.equal((await run(h, 'stats?username=u0')).status, 200);
});

test('duplicate waiters are capped and share safe failures without poisoning retries', async () => {
    let calls = 0;
    const h = createHandler(async () => {
        if (++calls === 1) { await delay(10); throw null; }
        return { ok: true };
    }, clock);
    const request = () => run(h, 'stats?username=alice');
    const jobs = Array.from({ length: 8 }, request);
    assert.equal((await request()).status, 503);
    for (const r of await Promise.all(jobs)) {
        assert.equal(r.status, 502);
        assert.doesNotMatch(await r.text(), /internal detail/);
    }
    assert.equal(calls, 1);
    assert.equal((await request()).status, 200);
});

test('SVG aliases share a quota and cannot multiply cold work or consume cached profile reads', async () => {
    let loads = 0;
    const h = createHandler(async login => { loads++; return fixture(login); }, clock);
    for (let i = 0; i < 12; i++) {
        const route = i % 2 ? 'card' : 'github/wrapped-card';
        assert.equal((await run(h, route + '?username=user' + i)).status, 200);
    }
    assert.equal((await run(h, 'card?username=user0')).status, 429);
    assert.equal((await run(h, 'stats?username=user0')).status, 200);
    assert.equal((await run(h, 'stats?username=another')).status, 429);
    assert.equal(loads, 12);
});

test('historical public calendars cover the full year and feed the matching card', async () => {
    const handler = createHandler((login, year) => publicStats(login, year, now, async url => {
        if (!url.includes('/contributions?')) return new Response(row);
        const query = new URL(url).searchParams;
        assert.equal(query.get('from'), year + '-01-01');
        assert.equal(query.get('to'), year + '-12-31');
        const dates = demoStats(year, 0, now).days.map(d => day.replace('2026-01-01', d.date));
        return new Response(dates.join(''));
    }), clock);
    for (const [year, count] of [[2008, 366], [2024, 366], [2025, 365]]) {
        const query = '?username=alice&year=' + year;
        const stats = await (await run(handler, 'stats' + query)).json();
        assert.equal(stats.year, year);
        assert.equal(stats.asOf, year + '-12-31');
        assert.equal(stats.days.length, count);
        assert.equal(stats.total, count * 3);
        const card = await run(handler, 'card' + query);
        assert.equal(card.status, 200);
        assert.match(await card.text(), new RegExp(String(year)));
    }
});

test('same-origin avatar route validates login and embeds raster data in SVG', async () => {
    const avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aP1sAAAAASUVORK5CYII=';
    let calls = 0;
    const h = createHandler(async () => demoStats(2026, 0, now), clock, { fetchAvatar: async profile => { calls++; if (calls === 1) assert.equal(profile.avatarUrl, "https://github.com/alice.png?size=120"); return avatar; } });
    for (const path of ['avatar?username=../x', 'avatar?username=alice&username=bob', 'avatar?username=alice&url=https://example.org']) assert.equal((await run(h, path)).status, 400);
    assert.equal(calls, 0);
    assert.deepEqual(await (await run(h, 'avatar?username=alice')).json(), { avatar });
    const card = await run(h, 'card?username=alice');
    assert.match(card.headers.get('content-security-policy'), /img-src data:/);
    assert.ok((await card.text()).includes(avatar));
});
