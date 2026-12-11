import { bounds, summarize, validLogin, validYear } from '../shared/stats.mjs';
export class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}
const PROFILE = `query Profile($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){login name avatarUrl url bio contributionsCollection(from:$from,to:$to){totalCommitContributions contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
const REPOS = `query Repos($login:String!,$after:String){user(login:$login){repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:NAME,direction:ASC}){pageInfo{hasNextPage endCursor} nodes{stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}`;
export function createProvider({ token = process.env.GITHUB_TOKEN, fetcher = fetch, ttl = 15 * 60000, maxCache = 500, clock = () => new Date() } = {}) {
    const cache = new Map(), pending = new Map();
    async function gql(query, variables) {
        let res;
        try {
            res = await fetcher('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'git-wrapped-angular' }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(25000) });
        }
        catch {
            throw new HttpError(502, 'Could not reach GitHub. Please try again.');
        }
        if (!res || typeof res.status !== 'number' || typeof res.json !== 'function')
            throw new HttpError(502, 'GitHub returned an unexpected response.');
        if (res.status === 401)
            throw new HttpError(503, 'GitHub API credentials are invalid. Contact the server operator.');
        if (res.status === 429 || res.status === 403)
            throw new HttpError(503, 'GitHub API is rate-limited or unavailable. Try again later.');
        if (!res.ok)
            throw new HttpError(502, 'GitHub returned an unexpected response.');
        let body;
        try {
            body = await res.json();
        }
        catch {
            throw new HttpError(502, 'GitHub returned invalid data.');
        }
        if (!body || typeof body !== 'object' || Array.isArray(body) || (body.errors != null && !Array.isArray(body.errors)))
            throw new HttpError(502, 'GitHub returned invalid data.');
        if (body.errors?.length) {
            if (body.errors.some(e => e?.type === 'NOT_FOUND'))
                throw new HttpError(404, 'GitHub user not found.');
            throw new HttpError(502, 'GitHub could not complete the query. Try again later.');
        }
        if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data) || !('user' in body.data))
            throw new HttpError(502, 'GitHub returned invalid data.');
        if (body.data.user === null)
            throw new HttpError(404, 'GitHub user not found.');
        if (!body.data.user || typeof body.data.user !== 'object' || Array.isArray(body.data.user))
            throw new HttpError(502, 'GitHub returned invalid data.');
        return body.data.user;
    }
    async function load(login, year) {
        if (!token)
            throw new HttpError(503, 'Set GITHUB_TOKEN on the server to load real GitHub profiles. Demo mode is available without a token.');
        const now = clock(), { from, to } = bounds(year, now);
        const p = await gql(PROFILE, { login, from, to });
        const { contributionsCollection: c, ...profile } = p;
        const weeks = c?.contributionCalendar?.weeks;
        if (!Array.isArray(weeks) || weeks.some(w => !Array.isArray(w?.contributionDays) || w.contributionDays.some(d => !d || typeof d.date !== 'string' || !Number.isSafeInteger(d.contributionCount) || d.contributionCount < 0)) || (c.totalCommitContributions != null && (!Number.isSafeInteger(c.totalCommitContributions) || c.totalCommitContributions < 0)))
            throw new HttpError(502, 'GitHub contribution calendar is unavailable.');
        const repos = [];
        let after = null;
        const seen = new Set();
        do {
            const u = await gql(REPOS, { login, after });
            const r = u.repositories;
            if (!Array.isArray(r?.nodes) || !r.pageInfo)
                throw new HttpError(502, 'GitHub repository information is unavailable.');
            repos.push(...r.nodes.filter(Boolean));
            if (!r.pageInfo.hasNextPage)
                break;
            after = r.pageInfo.endCursor;
            if (!after || seen.has(after))
                throw new HttpError(502, 'GitHub returned invalid pagination.');
            seen.add(after);
            if (seen.size >= 100)
                throw new HttpError(503, 'Profile exceeds the configured repository scan limit.');
        } while (after);
        return summarize({ profile, rawDays: weeks.flatMap(w => w.contributionDays), repos, commitCount: c.totalCommitContributions ?? null, year, now });
    }
    return async function get(login, year) {
        if (!validLogin(login) || !validYear(year, clock()))
            throw new HttpError(400, 'Enter a valid GitHub username and year.');
        const key = `${login.toLowerCase()}:${year}`, old = cache.get(key);
        if (old && old.expires > clock().getTime())
            return old.value;
        if (pending.has(key))
            return pending.get(key);
        if (pending.size >= 8)
            throw new HttpError(503, 'The server is busy. Try again shortly.');
        const task = load(login, year).then(value => { cache.delete(key); cache.set(key, { value, expires: clock().getTime() + ttl }); while (cache.size > maxCache)
            cache.delete(cache.keys().next().value); return value; }).finally(() => pending.delete(key));
        pending.set(key, task);
        return task;
    };
}
