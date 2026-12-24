import test from 'node:test';
import assert from 'node:assert/strict';
import { createProvider, HttpError } from '../server/github.mjs';
import { createActivity } from '../server/activity.mjs';
import { createApp } from '../server/index.mjs';
import { demoStats } from '../shared/stats.mjs';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const now = new Date('2026-12-04T20:00:00Z');
const clock = () => now;
const user = { login: 'example', name: 'Example', avatarUrl: '', url: 'https://github.com/example', bio: null, contributionsCollection: { totalCommitContributions: 2, contributionCalendar: { weeks: [{ contributionDays: [{ date: '2026-01-01', contributionCount: 3 }] }] } } };
const response = data => new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } });
function fakeGitHub() { const calls = []; const fetcher = async (url, opts) => { assert.equal(url, 'https://api.github.com/graphql'); assert.equal(opts.headers.Authorization, 'Bearer test-token'); const { query, variables } = JSON.parse(opts.body); calls.push({ query, variables }); if (query.includes('query Profile'))
    return response({ user }); const after = variables.after; return response({ user: { repositories: { nodes: [{ stargazerCount: after ? 7 : 5, languages: { edges: [{ size: after ? 3 : 4, node: { name: 'TypeScript', color: '#3178c6' } }] } }], pageInfo: { hasNextPage: !after, endCursor: after ? null : 'page2' } } } }); }; return { calls, fetcher }; }
test('GitHub provider paginates, requests public owned repos, calculates and caches case-insensitively', async () => { const { fetcher, calls } = fakeGitHub(); const get = createProvider({ token: 'test-token', fetcher, clock }); const a = await get('example', 2026); assert.equal(a.total, 3); assert.equal(a.commitCount, 2); assert.equal(a.stars, 12); assert.equal(a.repositories, 2); assert.equal(calls.length, 3); assert.match(calls[1].query, /privacy:PUBLIC/); assert.match(calls[1].query, /ownerAffiliations:\[OWNER\]/); assert.equal(calls[2].variables.after, 'page2'); assert.equal(await get('EXAMPLE', 2026), a); assert.equal(calls.length, 3); });
test('concurrent identical requests are coalesced', async () => { const { fetcher, calls } = fakeGitHub(); const get = createProvider({ token: 'test-token', fetcher, clock }); const [a, b] = await Promise.all([get('example', 2026), get('EXAMPLE', 2026)]); assert.equal(a, b); assert.equal(calls.length, 3); });
test('missing token and invalid arguments fail clearly', async () => { const get = createProvider({ token: '', clock }); await assert.rejects(get('example', 2026), e => e.status === 503); await assert.rejects(get('../x', 2026), e => e.status === 400); });
test('GitHub error paths never expose token or upstream details', async () => { for (const [res, status] of [[new Response('', { status: 401 }), 503], [new Response('', { status: 403 }), 503], [new Response('', { status: 429 }), 503], [new Response(JSON.stringify({ errors: [{ type: 'NOT_FOUND', message: 'secret' }] })), 404], [new Response('bad'), 502]]) {
    const get = createProvider({ token: 'test-token', clock, fetcher: async () => res });
    await assert.rejects(get('example', 2026), e => e.status === status && !e.message.includes('secret') && !e.message.includes('test-token'));
} });
test('malformed GraphQL envelopes and calendar weeks map to safe 502 errors', async () => { const badBodies = ['null', '[]', JSON.stringify({ errors: [null] }), JSON.stringify({ errors: 'bad' })]; for (const body of badBodies) { const get = createProvider({ token: 'test-token', clock, fetcher: async () => new Response(body) }); await assert.rejects(get('example', 2026), e => e instanceof HttpError && e.status === 502); } const malformed = { ...user, contributionsCollection: { ...user.contributionsCollection, contributionCalendar: { weeks: [null] } } }; const get = createProvider({ token: 'test-token', clock, fetcher: async () => response({ user: malformed }) }); await assert.rejects(get('example', 2026), e => e instanceof HttpError && e.status === 502); });
test('non-Response fetch results map to safe 502 errors', async () => { const get = createProvider({ token: 'test-token', clock, fetcher: async () => null }); await assert.rejects(get('example', 2026), e => e instanceof HttpError && e.status === 502); });
test('repeated cursors and the repository page cap stop pagination', async () => {
    const makeFetcher = (cursor) => async (_url, opts) => {
        const { query } = JSON.parse(opts.body);
        if (query.includes('query Profile')) return response({ user });
        return response({ user: { repositories: { nodes: [], pageInfo: { hasNextPage: true, endCursor: cursor() } } } });
    };
    const repeated = createProvider({ token: 'test-token', clock, fetcher: makeFetcher(() => 'same') });
    await assert.rejects(repeated('example', 2026), e => e instanceof HttpError && e.status === 502);
    let pages = 0;
    const capped = createProvider({ token: 'test-token', clock, fetcher: makeFetcher(() => `page-${++pages}`) });
    await assert.rejects(capped('example', 2026), e => e instanceof HttpError && e.status === 503);
    assert.equal(pages, 100);
});
test('cache TTL and capacity evict stale or older profiles', async () => {
    const { fetcher, calls } = fakeGitHub();
    let time = now.getTime();
    const get = createProvider({ token: 'test-token', fetcher, clock: () => new Date(time), ttl: 1000, maxCache: 1 });
    await get('alice', 2026);
    await get('bob', 2026);
    await get('alice', 2026);
    assert.equal(calls.length, 9);
    time += 1001;
    await get('alice', 2026);
    assert.equal(calls.length, 12);
});
test('pending cap rejects a ninth distinct request and releases slots', async () => {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const fetcher = async (_url, opts) => {
        const { query } = JSON.parse(opts.body);
        if (query.includes('query Profile')) { await gate; return response({ user }); }
        return response({ user: { repositories: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } } });
    };
    const get = createProvider({ token: 'test-token', clock, fetcher });
    const first = Array.from({ length: 8 }, (_, i) => get(`user${i}`, 2026));
    await assert.rejects(get('ninth', 2026), e => e instanceof HttpError && e.status === 503);
    release();
    await Promise.all(first);
    assert.equal((await get('ninth', 2026)).profile.login, 'example');
});
test('failed requests clear pending entries for a retry', async () => {
    let calls = 0;
    const get = createProvider({ token: 'test-token', clock, fetcher: async () => { calls++; throw new Error('fixture failure'); } });
    await assert.rejects(get('example', 2026), e => e instanceof HttpError && e.status === 502);
    await assert.rejects(get('example', 2026), e => e instanceof HttpError && e.status === 502);
    assert.equal(calls, 2);
});
test('invalid contribution days and commit totals return safe 502 errors', async () => {
    for (const collection of [
        { ...user.contributionsCollection, contributionCalendar: { weeks: [{ contributionDays: [null] }] } },
        { ...user.contributionsCollection, contributionCalendar: { weeks: [{ contributionDays: [{ date: '2026-01-01', contributionCount: -1 }] }] } },
        { ...user.contributionsCollection, totalCommitContributions: 'two' }
    ]) {
        const malformed = { ...user, contributionsCollection: collection };
        const get = createProvider({ token: 'test-token', clock, fetcher: async () => response({ user: malformed }) });
        await assert.rejects(get('example', 2026), e => e instanceof HttpError && e.status === 502);
    }
});
test('missing data is upstream failure while an explicit null user is not found', async () => {
    for (const [body, status] of [
        ['{}', 502],
        [JSON.stringify({ data: {} }), 502],
        [JSON.stringify({ data: { user: 'invalid' } }), 502],
        [JSON.stringify({ data: { user: null } }), 404]
    ]) {
        const get = createProvider({ token: 'test-token', clock, fetcher: async () => new Response(body) });
        await assert.rejects(get('example', 2026), e => e instanceof HttpError && e.status === status);
    }
});
test('activity respects opt-in, filters dates and persists', () => { const dir = mkdtempSync(join(tmpdir(), 'wrapped-test-')); try {
    let time = now.getTime();
    const a = createActivity({ directory: dir, clock: () => time });
    a.record({ login: 'hidden', year: 2026, publicFeed: false, device: 'Mobile', country: 'BR' });
    a.record({ login: 'shown', year: 2026, publicFeed: true, source: 'Featured' });
    assert.equal(a.snapshot('1d').count, 2);
    assert.equal(a.snapshot().recent.length, 1);
    assert.equal(a.snapshot().recent[0].login, 'shown');
    assert.equal(a.snapshot().active, 2);
    time += 2 * 86400000;
    assert.equal(a.snapshot('1d').count, 0);
    assert.equal(a.snapshot('7d').count, 2);
    assert.equal(createActivity({ directory: dir, clock: () => time }).snapshot().total, 2);
}
finally {
    rmSync(dir, { recursive: true, force: true });
} });
test('activity groups period counts and normalizes untrusted dimensions', () => {
    let time = now.getTime();
    const activity = createActivity({ clock: () => time });
    activity.record({ login: 'alice', year: 2026, publicFeed: true, device: 'Mobile', source: 'Shared link', country: 'BR' });
    time += 2 * 86400000;
    activity.record({ login: 'bad login', year: 2026, publicFeed: true, device: 'Tablet', source: 'Forged', country: 'BRA' });
    const daily = activity.snapshot('1d');
    assert.equal(daily.count, 1);
    assert.deepEqual(daily.devices, [{ name: 'Unknown', count: 1 }]);
    assert.deepEqual(daily.sources, [{ name: 'Direct', count: 1 }]);
    assert.deepEqual(daily.countries, [{ name: 'Unknown', count: 1 }]);
    assert.equal(daily.recent.length, 1);
    assert.equal(daily.recent[0].login, 'alice');
    const weekly = activity.snapshot('7d');
    assert.equal(weekly.count, 2);
    assert.deepEqual(weekly.countries, [{ name: 'BR', count: 1 }, { name: 'Unknown', count: 1 }]);
    assert.equal(weekly.active, 1);
});
test('activity caps retained events and prunes after thirty days', () => {
    let time = now.getTime();
    const activity = createActivity({ clock: () => time });
    for (let i = 0; i < 20005; i++) activity.record({ year: 2026, publicFeed: false });
    assert.equal(activity.snapshot('30d').count, 20000);
    assert.equal(activity.snapshot().total, 20005);
    time += 31 * 86400000;
    const expired = activity.snapshot('30d');
    assert.equal(expired.count, 0);
    assert.equal(expired.total, 20005);
});
test('activity does not count a wrap when persistence fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'wrapped-failure-'));
    try {
        const activity = createActivity({ directory: dir, clock: () => now.getTime() });
        mkdirSync(join(dir, 'activity.json.tmp'));
        assert.throws(() => activity.record({ login: 'alice', year: 2026, publicFeed: true }));
        assert.equal(activity.snapshot().total, 0);
        assert.equal(activity.snapshot().count, 0);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
async function withServer(fn, options = {}) {
    const dir = mkdtempSync(join(tmpdir(), 'wrapped-web-'));
    writeFileSync(join(dir, 'index.html'), '<html>Angular fixture</html>');
    const provider = async (login, year) => {
        if (login === 'missing') throw new HttpError(404, 'GitHub user not found.');
        return { ...demoStats(year, 0, now), demo: false, profile: { ...user, login, contributionsCollection: undefined } };
    };
    const app = createApp({ root: dir, provider, clock, activity: createActivity({ clock: () => now.getTime() }), ...options });
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
    try {
        await fn(`http://127.0.0.1:${app.address().port}`, dir);
    } finally {
        await new Promise(resolve => app.close(resolve));
        rmSync(dir, { recursive: true, force: true });
    }
}
test('HTTP health and static routes use safe status, MIME and deep links', () => withServer(async base => {
    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });
    assert.match(await (await fetch(base + '/profiles/example')).text(), /Angular fixture/);
    assert.equal((await fetch(base + '/missing.js')).status, 404);
    assert.equal((await fetch(base + '/index.html', { method: 'HEAD' })).status, 200);
    assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
    assert.equal((await fetch(base + '/api/unknown')).status, 404);
}));
test('HTTP config, real fixture and demo validate login and year', () => withServer(async base => {
    const config = await (await fetch(base + '/api/config')).json();
    assert.equal(config.year, 2026);
    const stats = await (await fetch(base + '/api/stats?username=example&year=2026')).json();
    assert.equal(stats.profile.login, 'example');
    assert.equal(stats.demo, false);
    assert.equal((await (await fetch(base + '/api/demo?year=2026')).json()).demo, true);
    assert.equal((await fetch(base + '/api/stats?username=missing')).status, 404);
    assert.equal((await fetch(base + '/api/stats?username=bad%20name')).status, 400);
    assert.equal((await fetch(base + '/api/stats?username=example&year=3000')).status, 400);
    assert.equal((await fetch(base + '/api/demo?year=3000')).status, 400);
}));
test('HTTP activity records verified wraps with explicit public-feed consent', () => withServer(async base => {
    const post = input => fetch(base + '/api/activity', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
    assert.equal((await post({ login: 'example', year: 2026, publicFeed: false })).status, 201);
    assert.equal((await post({ login: 'example', year: 2026, publicFeed: true })).status, 201);
    assert.equal((await post({ login: 'missing', year: 2026, publicFeed: true })).status, 404);
    assert.equal((await post({ login: 'example', year: 2026 })).status, 400);
    const activity = await (await fetch(base + '/api/activity?period=1d')).json();
    assert.equal(activity.total, 2);
    assert.equal(activity.recent.length, 1);
    assert.equal(activity.recent[0].login, 'example');
    assert.deepEqual(activity.countries, [{ name: 'Unknown', count: 2 }]);
}));
test('HTTP activity rejects non-JSON, malformed and oversized bodies', () => withServer(async base => {
    const post = (body, type = 'application/json') => fetch(base + '/api/activity', { method: 'POST', headers: { 'content-type': type }, body });
    assert.equal((await post('{}', 'text/plain')).status, 415);
    assert.equal((await post('{}', 'application/json-malformed')).status, 415);
    assert.equal((await post('{')).status, 400);
    assert.equal((await post(' '.repeat(4097))).status, 413);
    assert.equal((await post(JSON.stringify({ login: 'example', year: 2026, publicFeed: 'yes' }))).status, 400);
}));
test('HTTP real-data route reports unavailable credentials without exposing one', () => withServer(async base => {
    const response = await fetch(base + '/api/stats?username=example&year=2026');
    assert.equal(response.status, 503);
    const body = await response.text();
    assert.doesNotMatch(body, /test-token|Bearer|GITHUB_TOKEN=/);
}, { provider: createProvider({ token: '' }) }));
test('HTTP card and compatibility routes serve validated SVG', () => withServer(async base => {
    const card = await fetch(base + '/api/github/wrapped-card?username=example&year=2026&theme=0');
    assert.equal(card.status, 200);
    assert.match(card.headers.get('content-type'), /image\/svg\+xml/);
    assert.match(card.headers.get('cache-control'), /max-age=900/);
    assert.match(await card.text(), /width="1200" height="630"/);
    assert.equal((await fetch(base + '/api/card?username=example&style=bad')).status, 400);
    assert.equal((await fetch(base + '/api/card?username=example&theme=unknown')).status, 400);
    assert.equal((await fetch(base + '/api/card?username=example&size=bad')).status, 400);
}));
test('HTTP static routes reject hidden files, symlinks and malformed paths', () => withServer(async (base, dir) => {
    const outside = mkdtempSync(join(tmpdir(), 'wrapped-outside-'));
    try {
        writeFileSync(join(dir, '.env'), 'LOCAL_TEST_MARKER');
        writeFileSync(join(outside, 'private.txt'), 'OUTSIDE_TEST_MARKER');
        symlinkSync(join(outside, 'private.txt'), join(dir, 'link.txt'));
        assert.equal((await fetch(base + '/.env')).status, 403);
        assert.equal((await fetch(base + '/link.txt')).status, 403);
        assert.equal((await fetch(base + '/%zz')).status, 400);
        assert.equal((await fetch(base + '/api/%zz')).status, 404);
    } finally {
        rmSync(outside, { recursive: true, force: true });
    }
}));
test('HTTP rate limiting uses the socket address, not forwarded headers', () => withServer(async base => {
    for (let i = 0; i < 60; i++) {
        const response = await fetch(base + '/api/demo?year=2026', { headers: { 'x-forwarded-for': `fake-${i}` } });
        assert.equal(response.status, 200);
        await response.arrayBuffer();
    }
    assert.equal((await fetch(base + '/api/demo?year=2026')).status, 429);
    assert.equal((await fetch(base + '/api/health')).status, 200);
}));
test('HTTP static route reports a missing build as not found', () => withServer(async (base, dir) => {
    rmSync(dir, { recursive: true, force: true });
    assert.equal((await fetch(base + '/')).status, 404);
}));
test('HTTP config accepts only credential-free HTTPS sponsor URLs', () => withServer(async base => {
    const oldName = process.env.SPONSOR_NAME, oldUrl = process.env.SPONSOR_URL;
    try {
        process.env.SPONSOR_NAME = 'Example sponsor';
        for (const url of ['javascript:alert(1)', 'http://example.com', 'https://user:secret@example.com', 'invalid']) {
            process.env.SPONSOR_URL = url;
            assert.equal((await (await fetch(base + '/api/config')).json()).sponsor, null);
        }
        process.env.SPONSOR_URL = 'https://example.com/sponsor';
        assert.deepEqual((await (await fetch(base + '/api/config')).json()).sponsor, { name: 'Example sponsor', url: 'https://example.com/sponsor' });
    } finally {
        if (oldName === undefined) delete process.env.SPONSOR_NAME; else process.env.SPONSOR_NAME = oldName;
        if (oldUrl === undefined) delete process.env.SPONSOR_URL; else process.env.SPONSOR_URL = oldUrl;
    }
}));

test('HTTP avatar endpoint validates login and returns bounded avatar data', () => withServer(async base => {
    const invalid = await fetch(base + '/api/avatar?username=alice&url=https://example.org');
    assert.equal(invalid.status, 400);
    const response = await fetch(base + '/api/avatar?username=alice');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { avatar: 'data:image/png;base64,YQ==' });
}, { fetchAvatar: async profile => {
    assert.equal(profile.avatarUrl, 'https://github.com/alice.png?size=120');
    return 'data:image/png;base64,YQ==';
} }));
