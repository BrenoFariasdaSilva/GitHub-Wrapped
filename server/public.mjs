import { bounds, DAY, summarize, validLogin } from '../shared/stats.mjs';
import { HttpError } from './github.mjs';

function invalid() {
    throw new HttpError(502, 'Incomplete public GitHub data. Try again later.');
}

// Never forward client headers or follow links from the upstream HTML.
async function read(path, signal, fetcher) {
    const response = await fetcher('https://github.com/' + path, {
        headers: { 'User-Agent': 'GitHub-Wrapped', 'Accept-Language': 'en' },
        redirect: 'manual', signal
    });
    if (response.status === 404) throw new HttpError(404, 'GitHub user not found.');
    if ([429, 403].includes(response.status)) throw new HttpError(503, 'GitHub is busy. Try again later.');
    if (response.status !== 200 || !response.body) invalid();
    const reader = response.body.getReader(), decoder = new TextDecoder();
    let html = '', bytes = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done) return html + decoder.decode();
        if ((bytes += value.length) > 800000) {
            void reader.cancel().catch(() => {});
            invalid();
        }
        html += decoder.decode(value, { stream: true });
    }
}

function number(text) {
    if (!/^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})$/.test(text)) invalid();
    return Number(text.replaceAll(',', ''));
}

export function calendar(html, first, last) {
    const days = new Map();
    for (const [, date, count] of html.matchAll(/data-date="(\d{4}-\d\d-\d\d)"[^>]*><\/td>\s*<tool-tip [^>]*>(No|[\d,]+) contributions? on /g)) {
        if (date < first || date > last) continue;
        const n = count === 'No' ? 0 : number(count);
        if (!Number.isSafeInteger(n) || n > 10000000 || days.has(date)) invalid();
        days.set(date, n);
    }
    const result = [];
    for (let t = Date.parse(first); t <= Date.parse(last); t += DAY) {
        const date = new Date(t).toISOString().slice(0, 10);
        if (!days.has(date)) invalid();
        result.push({ date, contributionCount: days.get(date) });
    }
    return result;
}

export function repositories(html, login, seen) {
    const count = html.match(/Repositories\s*<span title="([\d,]+)"[^>]*class="Counter"/)?.[1];
    if (!count) invalid();
    const total = number(count);
    if (total > 300) throw new HttpError(422, 'Pages supports up to 300 public repositories.');
    const rows = html.split('itemprop="owns"').slice(1);
    if (rows.length > 30 || (!rows.length && total)) invalid();
    for (const part of rows) {
        const row = part.split('</li>', 1)[0];
        const match = row.match(/href="\/([\w-]+)\/([\w.-]+)" itemprop="name codeRepository"/);
        if (!match || match[1].toLowerCase() !== login.toLowerCase() || seen.has(match[2])) invalid();
        const stars = row.match(/aria-label="star"[^]*?<\/svg>\s*([\d,]+)\s*<\/span>/);
        if (!stars && (row.includes('aria-label="star"') || row.includes('octicon-star'))) invalid();
        const lang = row.match(/itemprop="programmingLanguage">([^<>]{1,64})<\/span>/);
        if (!lang && row.includes('programmingLanguage')) invalid();
        const name = lang?.[1].replaceAll('&amp;', '&');
        const color = row.match(/repo-language-color" style="background-color: (#[\da-f]{6})"/i)?.[1];
        seen.set(match[2], {
            stargazerCount: stars ? number(stars[1]) : 0,
            languages: { edges: name ? [{ node: { name, color }, size: 1 }] : [] }
        });
    }
    return total;
}

export async function publicStats(login, year, now = new Date(), fetcher = fetch) {
    if (!validLogin(login)) throw new HttpError(400, 'Invalid username.');
    const { from, to } = bounds(year, now);
    const first = from.slice(0, 10), last = to.slice(0, 10);
    const signal = AbortSignal.timeout(15000);
    const get = path => read(path, signal, fetcher);
    try {
        const rawDays = calendar(await get(`users/${login}/contributions?from=${first}&to=${last}`), first, last);
        const seen = new Map();
        let total;
        for (let page = 1; page <= 10; page++) {
            const html = await get(`${login}?page=${page}&tab=repositories`);
            const n = repositories(html, login, seen);
            if (total !== undefined && total !== n) invalid();
            total = n;
            if (seen.size === total) break;
            if (!html.includes('class="next_page"')) invalid();
        }
        if (seen.size !== total) invalid();
        const url = 'https://github.com/' + login;
        const profile = { login, name: null, bio: null, url, avatarUrl: url + '.png?size=120' };
        const stats = summarize({ profile, year, rawDays, repos: [...seen.values()], now });
        stats.rank = null;
        stats.languageBasis = 'repositories';
        stats.languages = stats.languages.map(({ bytes, ...language }) => ({ ...language, repositories: bytes }));
        return stats;
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new HttpError(502, 'Could not load public GitHub data. Try again later.');
    }
}
