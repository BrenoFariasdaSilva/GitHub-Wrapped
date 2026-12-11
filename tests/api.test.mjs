import test from 'node:test';
import assert from 'node:assert/strict';
import { createProvider, HttpError } from '../server/github.mjs';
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
