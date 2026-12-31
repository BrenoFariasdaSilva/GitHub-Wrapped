import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { checkShowcase } from '../scripts/check-showcase.mjs';

test('publication accepts a complete public snapshot and rejects unsafe replacements', t => {
    const dir = mkdtempSync(join(tmpdir(), 'showcase-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    cpSync('examples/2026/BrenoFariasdaSilva', dir, { recursive: true });
    const manifest = readdirSync(dir, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f !== 'screenshots');
    const check = () => checkShowcase(dir, manifest);
    check();
    for (const [name, replacement] of [
        ['compare.md', '# BrenoFariasDaSilva\nCookie:'],
        ['compare.md', '# BrenoFariasDaSilva\n[link](https://example.org/)'],
        ['compare.md', '# BrenoFariasDaSilva\n[link](//example.org/)'],
        ['compare.md', "# BrenoFariasDaSilva\n<img SRC='//example.org/'>"],
        ['compare.md', '# BrenoFariasDaSilva\n[link]: //example.org/'],
        ['calendar.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'],
        ['days.csv', 'date,contributions\n2026-01-01,=1'],
        ['screenshots/compare.png', 'invalid'],
        ['unexpected.md', '# BrenoFariasDaSilva']
    ]) {
        const file = join(dir, name);
        writeFileSync(file, replacement);
        assert.throws(check, /Publication blocked/);
        if (manifest.includes(name)) cpSync(join('examples/2026/BrenoFariasdaSilva', name), file);
        else rmSync(file);
    }
    const compare = join(dir, 'compare.md');
    rmSync(compare);
    assert.throws(check, /Publication blocked/);
    symlinkSync('overview.md', compare);
    assert.throws(check, /Publication blocked/);
});

test('only the assigned, unchanged PR with successful CI and Pages checks can merge', async () => {
    const { ready } = await import('../scripts/showcase-pr.mjs');
    const expected = { head: 'candidate', base: 'source', branch: 'docs/showcase-2026-1-1' };
    const pr = {
        user: { login: 'github-actions[bot]' }, state: 'open', draft: false, mergeable: true, mergeable_state: 'clean',
        head: { repo: { full_name: 'BrenoFariasdaSilva/GitHub-Wrapped' }, ref: expected.branch, sha: expected.head },
        base: { ref: 'main', sha: expected.base }, assignees: [{ login: 'BrenoFariasdaSilva' }]
    };
    const ci = { name: 'build-test', app: { slug: 'github-actions' }, head_sha: expected.head,
        status: 'completed', conclusion: 'success' };
    const pages = { ...ci, app: { slug: 'cloudflare-workers-and-pages' }, name: 'Cloudflare Pages' };
    const canMerge = (changes = {}, runs = [ci, pages]) =>
        ready({ ...pr, ...changes }, { total_count: runs.length, check_runs: runs }, expected);
    assert.equal(canMerge(), true);
    const canonical = { ...pages, name: 'Cloudflare Pages: githubwrapped' };
    const legacy = { ...pages, name: 'Cloudflare Pages: github-wrapped' };
    assert.equal(canMerge({}, [ci, legacy, canonical]), true);
    assert.equal(canMerge({}, [ci, legacy]), false);
    assert.equal(canMerge({}, [ci, legacy, { ...canonical, app: { slug: 'other' } }]), false);
    assert.equal(canMerge({}, [ci, legacy, { ...canonical, status: 'in_progress', conclusion: null }]), false);
    assert.throws(() => canMerge({}, [ci, legacy, { ...canonical, conclusion: 'failure' }]), /publication blocked/);
    assert.equal(canMerge({ requested_reviewers: pr.assignees }), true);
    assert.equal(canMerge({ requested_reviewers: [] }), true);
    for (const runs of [[], [ci], [pages], [ci, { ...pages, app: { slug: 'other' } }], [ci, { ...pages, status: 'in_progress' }],
        [{ ...ci, app: { slug: 'other' } }, pages]]) assert.equal(canMerge({}, runs), false);
    assert.equal(canMerge({ mergeable_state: 'blocked' }), false);
    for (const changes of [{ user: { login: 'other' } }, { assignees: [] }, { state: 'closed' }, { draft: true },
        { head: { ...pr.head, sha: 'replaced' } }, { base: { ref: 'main', sha: 'new' } }]) {
        assert.throws(() => canMerge(changes), /publication blocked/);
    }
    for (const changes of [{ conclusion: 'failure' }, { head_sha: 'stale' }]) {
        assert.throws(() => canMerge({}, [ci, { ...pages, ...changes }]), /publication blocked/);
    }
});

test('merge requires a matching unexpired commit marker from the active trusted main refresh', async () => {
    const { verifySource } = await import('../scripts/showcase-pr.mjs');
    const source = { id: 12, path: '.github/workflows/showcase.yml', event: 'schedule',
        head_branch: 'main', head_sha: 'base', run_attempt: 1, status: 'in_progress', conclusion: null };
    const artifact = { name: 'approved-tree-1-head', expired: false };
    const expected = { head: 'head', base: 'base', branch: 'docs/showcase-2026-12-1' };
    verifySource(source, [artifact], expected);
    for (const change of [{ event: 'pull_request' }, { path: 'untrusted' }, { head_branch: 'fork' },
        { id: 13 }, { head_sha: 'stale' }, { run_attempt: 2 }, { status: 'completed' }, { conclusion: 'failure' }]) {
        assert.throws(() => verifySource({ ...source, ...change }, [artifact], expected));
    }
    for (const artifacts of [[], [{ ...artifact, expired: true }], [{ name: 'approved-tree-1-other' }]]) {
        assert.throws(() => verifySource(source, artifacts, expected));
    }
});

test('only the exact dispatched validation on the approved branch and commit unlocks merging', async () => {
    const { validationPassed } = await import('../scripts/showcase-pr.mjs');
    const expected = { id: '123', branch: 'docs/showcase-2026-12-1', head: 'candidate' };
    const run = {
        id: 123, path: '.github/workflows/ci.yml', event: 'workflow_dispatch',
        head_repository: { full_name: 'BrenoFariasdaSilva/GitHub-Wrapped' },
        head_branch: expected.branch, head_sha: expected.head, status: 'completed', conclusion: 'success'
    };
    assert.equal(validationPassed(run, expected), true);
    for (const status of ['queued', 'in_progress']) {
        assert.equal(validationPassed({ ...run, status, conclusion: null }, expected), false);
    }
    for (const change of [{ id: 124 }, { path: 'other.yml' }, { event: 'pull_request' },
        { head_repository: { full_name: 'other/GitHub-Wrapped' } }, { head_branch: 'main' }, { head_sha: 'other' }]) {
        assert.throws(() => validationPassed({ ...run, ...change }, expected), /publication blocked/);
    }
    for (const conclusion of ['failure', 'cancelled', 'action_required', 'skipped', 'timed_out', null]) {
        assert.throws(() => validationPassed({ ...run, conclusion }, expected), /did not pass/);
    }
});

test('a snapshot assigns the owner without requesting a review', async () => {
    const { assignOwner } = await import('../scripts/showcase-pr.mjs');
    const owner = 'BrenoFariasdaSilva';
    const calls = [];
    const users = [{ login: owner.toLowerCase() }];
    assignOwner(42, (...args) => {
        calls.push(args);
        return { assignees: users };
    });
    assert.deepEqual(calls, [['issues/42/assignees', 'POST', { assignees: [owner] }]]);
    for (const assignees of [[], [{ login: 'other' }]]) {
        assert.throws(() => assignOwner(42, () => ({ assignees })), /publication blocked/);
    }
});

test('showcase only serves the exact primary avatar request', async () => {
    const { matchesAvatar } = await import('../scripts/showcase-images.mjs');
    const site = 'https://githubwrapped.pages.dev';
    const url = site + '/api/avatar?username=alice';
    const accepts = (href, method = 'GET') => matchesAvatar({ url: () => href, method: () => method }, site, 'alice');
    assert.ok(accepts(url));
    assert.ok(!accepts(url, 'POST'));
    for (const other of [url + 'x', url + '&username=bob', url.replace(site, 'https://example.org'), url.replace('avatar', 'other')]) {
        assert.ok(!accepts(other));
    }
});

test('card publication rejects modified avatar markup and invalid raster content', async t => {
    const { cardSvg } = await import('../shared/card.mjs');
    const { demoStats } = await import('../shared/stats.mjs');
    const dir = mkdtempSync(join(tmpdir(), 'card-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const files = ['README.md', 'compare.md', 'og.svg'];
    for (const file of files.slice(0, 2)) writeFileSync(join(dir, file), '# BrenoFariasDaSilva');
    const svg = cardSvg(demoStats(2026), 'og', 'festival', 'embed', 'data:image/png;base64,PHN2Zy8+');
    assert.match(svg, /<image /);
    for (const invalid of [svg, svg.replace('image/png', 'image/svg+xml'),
        svg.replace('data:image/png;base64,PHN2Zy8+', 'https://example.org/bad.png'),
        svg.replace('<image ', '<image onload="bad()" '), svg.replace('PHN2Zy8+', 'A'.repeat(90000))]) {
        writeFileSync(join(dir, 'og.svg'), invalid);
        assert.throws(() => checkShowcase(dir, files), /Publication blocked/);
    }
});
