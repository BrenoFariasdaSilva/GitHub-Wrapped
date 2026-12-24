import test from 'node:test';
import assert from 'node:assert/strict';
import { avatarData } from '../shared/avatar.mjs';
const profile = { avatarUrl: 'https://github.com/alice.png?size=120' };
test('avatar follows only approved GitHub redirect and rejects unsafe or oversized responses', async () => {
    const calls = [];
    const data = await avatarData(profile, async (url, options) => {
        calls.push(url);
        assert.equal(options.credentials, 'omit');
        if (calls.length === 1) return new Response(null, { status: 302, headers: { location: 'https://avatars.githubusercontent.com/u/1?s=120' } });
        assert.equal(options.redirect, 'error');
        return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
    });
    assert.equal(data, 'data:image/png;base64,AQID');
    assert.equal(calls.length, 2);
    for (const location of ['https://example.org/a', 'https://user@avatars.githubusercontent.com/u/1']) {
        assert.equal(await avatarData(profile, async () => new Response(null, { status: 302, headers: { location } })), '');
    }
    assert.equal(await avatarData(profile, async () => new Response(new Uint8Array(524289), { headers: { 'content-type': 'image/png' } })), '');
});
