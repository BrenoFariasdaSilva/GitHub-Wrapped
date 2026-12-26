import test from 'node:test';
import assert from 'node:assert/strict';
import { avatarData } from '../shared/avatar.mjs';
import { demoStats } from '../shared/stats.mjs';
import { createHandler } from '../functions/api/[[path]].js';
import { createApp } from '../server/index.mjs';

const profile = { login: 'alice', avatarUrl: 'https://github.com/alice.png?size=120' };
const cdn = 'https://avatars.githubusercontent.com/u/1?s=120';
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP8z4AdMOEQH6QSAM1BAQ/oQeJvAAAAAElFTkSuQmCC';
const expected = 'data:image/png;base64,' + png;
const redirect = location => new Response(null, { status: 302, headers: { location } });
const image = (bytes = Buffer.from(png, 'base64'), type = 'image/png') =>
    new Response(bytes, { headers: { 'content-type': type } });

function pagesFetch(url, options) {
    if (options.redirect !== 'manual') throw new TypeError('Unsupported redirect mode');
    if (url === profile.avatarUrl) return redirect(cdn);
    if (url === cdn) return image();
    throw new Error('Unexpected upstream');
}

test('Pages-compatible fetch validates one redirect under the same deadline', async () => {
    const calls = [];
    const data = await avatarData(profile, async (url, options) => {
        calls.push({ url, ...options });
        return pagesFetch(url, options);
    });
    assert.equal(data, expected);
    assert.deepEqual(calls.map(c => c.url), [profile.avatarUrl, cdn]);
    for (const call of calls) {
        assert.equal(call.credentials, 'omit');
        assert.equal(call.redirect, 'manual');
        assert.ok(call.signal instanceof AbortSignal);
        assert.equal(call.signal, calls[0].signal);
    }
});

test('direct CDN supports each raster signature', async () => {
    for (const [type, bytes] of [
        ['png', Buffer.from(png, 'base64')],
        ['jpeg', Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAIAAgDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAHCf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/ADoDFU3/2Q==', 'base64')],
        ['webp', Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64')]
    ]) {
        assert.equal(await avatarData({ avatarUrl: cdn }, async () => image(bytes, 'image/' + type)),
            'data:image/' + type + ';base64,' + bytes.toString('base64'));
    }
});

test('reject unsafe origins and redirects, missing locations and second hops', async () => {
    for (const location of ['https://example.org/a', 'https://user@avatars.githubusercontent.com/u/1',
        'http://avatars.githubusercontent.com/', 'https://avatars.githubusercontent.com:8443/', '']) {
        let calls = 0;
        const fetcher = async () => { calls++; return redirect(location); };
        assert.equal(await avatarData({ avatarUrl: location }, fetcher), '');
        assert.equal(calls, 0);
        assert.equal(await avatarData(profile, fetcher), '');
        assert.equal(calls, 1);
    }
    let calls = 0;
    assert.equal(await avatarData(profile, async () => { calls++; return redirect(cdn); }), '');
    assert.equal(calls, 2);
});

test('empty, invalid, unavailable, oversized, stalled and broken streams fall back safely', async t => {
    const warn = t.mock.method(console, 'warn', () => {});
    const oversized = Buffer.alloc(524289);
    Buffer.from(png, 'base64').copy(oversized);
    for (const response of [image(''), image('<svg/>'), image('x', 'image/svg+xml'), image(oversized),
        new Response(null, { status: 404 }), image(new ReadableStream({ start(c) { c.error(Error('private')); } }))]) {
        assert.equal(await avatarData(profile, async () => response), '');
    }
    const controller = new AbortController();
    t.mock.method(AbortSignal, 'timeout', ms => {
        assert.equal(ms, 4000);
        return controller.signal;
    });
    const pending = avatarData(profile, (_, { signal }) => new Promise((resolve, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason))));
    controller.abort(new DOMException('private', 'TimeoutError'));
    assert.equal(await pending, '');
    assert.deepEqual(warn.mock.calls.map(c => c.arguments[1]),
        ['signature', 'signature', 'content', 'size', 'http-404', 'stream', 'fetch-timeout']);
});

test('Pages and Node serve the retrieved raster through JSON and both SVG routes', async t => {
    const provider = async () => ({ ...demoStats(2025), demo: false, profile });
    const fetchAvatar = p => avatarData(p, pagesFetch);
    const pages = createHandler(provider, undefined, { fetchAvatar });
    const server = createApp({ provider, fetchAvatar });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => server.close());
    const base = 'http://127.0.0.1:' + server.address().port + '/api/';
    for (const get of [path => pages({ request: new Request(base + path) }), path => fetch(base + path)]) {
        assert.deepEqual(await (await get('avatar?username=alice')).json(), { avatar: expected });
        for (const route of ['card', 'github/wrapped-card']) {
            const response = await get(route + '?username=alice&year=2025');
            assert.match(response.headers.get('content-security-policy'), /img-src data:/);
            assert.ok((await response.text()).includes(expected));
        }
    }
});
