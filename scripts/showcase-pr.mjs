// Runs only from the trusted main checkout. Never check out or execute the PR head.
import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const owner = 'BrenoFariasdaSilva';
const repository = owner + '/GitHub-Wrapped';
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const title = 'docs(showcase): refresh the public 2026 snapshot';

function requireSafe(condition) {
    if (!condition) throw new Error('Showcase publication blocked. Check the branch, assignment and validation results.');
}

export function ready(pr, checks, { head, base, branch }) {
    requireSafe(pr.user.login === 'github-actions[bot]' && pr.state === 'open' && !pr.draft && same(pr.head.repo.full_name, repository) &&
        pr.head.ref === branch && pr.head.sha === head && pr.base.ref === 'main' && pr.base.sha === base &&
        pr.assignees.some(user => same(user.login, owner)));
    requireSafe(checks.total_count === checks.check_runs.length);
    const runs = checks.check_runs;
    requireSafe(runs.every(run => run.head_sha === head && (run.status !== 'completed' || run.conclusion === 'success')));
    return pr.mergeable === true && pr.mergeable_state === 'clean' &&
        runs.some(run => run.app.slug === 'github-actions' && run.name === 'build-test') &&
        runs.some(run => run.app.slug === 'cloudflare-workers-and-pages' && run.name === 'Cloudflare Pages') &&
        runs.every(run => run.status === 'completed');
}

function api(endpoint, method = 'GET', data) {
    const output = execFileSync('gh', ['api', 'repos/' + repository + '/' + endpoint, '--method', method,
        ...(data ? ['--input', '-'] : [])], { input: JSON.stringify(data), encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
    return output && JSON.parse(output);
}

export function verifySource(source, artifacts, { head, base, branch }) {
    const [, id, attempt] = branch.split('-').slice(-3);
    requireSafe(String(source.id) === id && source.path === '.github/workflows/showcase.yml' &&
        ['schedule', 'workflow_dispatch'].includes(source.event) && source.status === 'in_progress' && source.conclusion === null &&
        source.head_branch === 'main' && source.head_sha === base && String(source.run_attempt) === attempt);
    requireSafe(artifacts.some(item => !item.expired && item.name === 'approved-tree-' + attempt + '-' + head));
}

// The called workflow shares the active refresh run. Its publish job has
// already succeeded. Validate is a separate, read-only run on the approved SHA.
export function validationPassed(run, { id, branch, head }) {
    requireSafe(String(run.id) === id && run.path === '.github/workflows/ci.yml' &&
        run.event === 'workflow_dispatch' && run.head_branch === branch && run.head_sha === head &&
        same(run.head_repository.full_name, repository));
    if (run.status !== 'completed') return false;
    if (run.conclusion !== 'success') throw new Error('Snapshot validation did not pass.');
    return true;
}

export function assignAndRequestReview(number, request = api) {
    const issue = request('issues/' + number + '/assignees', 'POST', { assignees: [owner] });
    requireSafe(issue.assignees.some(user => same(user.login, owner)));
    const pr = request('pulls/' + number + '/requested_reviewers', 'POST', { reviewers: [owner] });
    requireSafe(pr.requested_reviewers.some(user => same(user.login, owner)));
    // A submitted review clears the pending request. Only verify it at creation.
}

async function run() {
    const { BRANCH: branch, HEAD_SHA: head, GITHUB_SHA: base } = process.env;
    requireSafe(/^docs\/showcase-2026-\d+-\d+$/.test(branch) && /^[a-f0-9]{40}$/.test(head) && /^[a-f0-9]{40}$/.test(base));
    const list = () => api('pulls?state=open&head=' + owner + ':' + branch);
    if (process.argv[2] === 'preflight') {
        const open = api('pulls?state=open&base=main&per_page=100');
        requireSafe(open.length < 100 && !open.some(pr => pr.user.login === 'github-actions[bot]' &&
            pr.head.ref.startsWith('docs/showcase-2026-')));
        return;
    }
    if (process.argv[2] === 'unclaimed') {
        requireSafe(list().length === 0);
        return;
    }
    if (process.argv[2] === 'open') {
        const pr = api('pulls', 'POST', { title, head: branch, base: 'main',
            body: 'Rebuilt the complete 2026 showcase from both public profiles. Snapshot validation and tests passed.' });
        requireSafe(Number.isSafeInteger(pr.number) && pr.head.sha === head && pr.base.sha === base);
        assignAndRequestReview(pr.number);
        console.log('Assigned and requested owner review on showcase PR #' + pr.number);
        return;
    }

    requireSafe(process.argv[2] === 'merge');
    const { GITHUB_RUN_ID: sourceId, GITHUB_RUN_ATTEMPT: attempt, VALIDATION_RUN: id } = process.env;
    requireSafe(branch === 'docs/showcase-2026-' + sourceId + '-' + attempt && /^[1-9]\d*$/.test(id));
    const sourcePath = 'actions/runs/' + sourceId;
    verifySource(api(sourcePath), api(sourcePath + '/artifacts?per_page=100').artifacts, { head, base, branch });
    const prs = list();
    requireSafe(prs.length === 1 && Number.isSafeInteger(prs[0].number));
    const number = prs[0].number;
    const path = 'pulls/' + number;
    for (let i = 0; i < 80; i++) {
        if (!validationPassed(api('actions/runs/' + id), { id, branch, head })) {
            await wait(15000);
            continue;
        }
        const checks = api('commits/' + head + '/check-runs?per_page=100');
        if (ready(api(path), checks, { head, base, branch })) {
            requireSafe(api('git/ref/heads/main').object.sha === base);
            const result = api(path + '/merge', 'PUT', {
                sha: head, merge_method: 'merge', commit_title: title + ' (#' + number + ')'
            });
            requireSafe(result.merged);
            console.log('Merged showcase PR #' + number);
            return;
        }
        await wait(15000);
    }
    throw new Error('Checks did not finish in time. The showcase PR remains open.');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    run().catch(error => {
        if (!error.cmd) console.error(error.message);
        console.error('Showcase operation failed. Check permissions, existing PRs, provenance, assignment and validation.');
        process.exitCode = 1;
    });
}
