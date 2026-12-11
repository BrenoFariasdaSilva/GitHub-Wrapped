export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY = 86400000;
export const validLogin = (v) => typeof v === 'string' && /^(?=.{1,39}$)[a-z\d]+(?:-[a-z\d]+)*$/i.test(v);
export const currentYear = () => new Date().getUTCFullYear();
export const validYear = (y, now = new Date()) => Number.isInteger(y) && y >= 2008 && y <= now.getUTCFullYear();
export function bounds(year, now = new Date()) {
    if (!validYear(year, now))
        throw new RangeError('Invalid year');
    return { from: `${year}-01-01T00:00:00.000Z`, to: new Date(Math.min(Date.parse(`${year}-12-31T23:59:59.999Z`), now.getTime())).toISOString() };
}
export const fmt = (n) => new Intl.NumberFormat('en-US').format(n);
export const compact = (n) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
export function rankFor(n) {
    // Heuristic bands, not a measured GitHub-wide percentile.
    return n >= 5000 ? 'Top 0.5%' : n >= 2000 ? 'Top 1%' : n >= 1000 ? 'Top 3%' : n >= 500 ? 'Top 5%' : n >= 200 ? 'Top 25%' : n >= 50 ? 'Top 50%' : 'Getting started';
}
export function powerFor(n) { return n >= 10000 ? 'God Mode' : n >= 4000 ? 'Super Saiyan' : n >= 2000 ? 'Sage Mode' : n >= 500 ? 'Ninja' : n >= 100 ? 'Builder' : n > 0 ? 'Explorer' : 'New chapter'; }
export function languageMix(repos) {
    const totals = new Map();
    for (const r of repos)
        for (const l of r.languages?.edges ?? []) {
            if (l.node?.name && Number.isFinite(l.size) && l.size > 0) {
                const prev = totals.get(l.node.name) ?? { name: l.node.name, bytes: 0, color: l.node.color ?? '#a0a0a0' };
                prev.bytes += l.size;
                totals.set(l.node.name, prev);
            }
        }
    const ordered = [...totals.values()].sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
    const sum = ordered.reduce((s, l) => s + l.bytes, 0);
    return ordered.slice(0, 5).map(l => ({ ...l, percent: Math.round(l.bytes / sum * 1000) / 10 }));
}
export function summarize({ profile, rawDays, repos = [], commitCount = null, year, now = new Date(), demo = false }) {
    const { from, to } = bounds(year, now), first = from.slice(0, 10), last = to.slice(0, 10);
    const byDate = new Map();
    for (const d of rawDays)
        if (typeof d.date === 'string' && d.date >= first && d.date <= last && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && Number.isSafeInteger(d.contributionCount) && d.contributionCount >= 0)
            byDate.set(d.date, d.contributionCount);
    const months = MONTHS.map(name => ({ name, count: 0 })), weekdays = WEEKDAYS.map(name => ({ name, count: 0 }));
    const days = [];
    let total = 0, active = 0, streak = 0, best = 0, start = null, bestStart = null, bestEnd = null;
    for (let t = Date.parse(first); t <= Date.parse(last); t += DAY) {
        const dt = new Date(t), date = dt.toISOString().slice(0, 10), count = byDate.get(date) ?? 0;
        days.push({ date, count, weekday: dt.getUTCDay() });
        total += count;
        months[dt.getUTCMonth()].count += count;
        weekdays[dt.getUTCDay()].count += count;
        if (count > 0) {
            active++;
            if (streak === 0)
                start = date;
            streak++;
            if (streak > best) {
                best = streak;
                bestStart = start;
                bestEnd = date;
            }
        }
        else {
            streak = 0;
            start = null;
        }
    }
    const peak = (arr) => arr.reduce((a, b) => b.count > a.count ? b : a, { name: '—', count: 0 });
    return { profile, year, asOf: last, days, total, commitCount, activeDays: active, average: days.length ? total / days.length : 0, longestStreak: best, streakStart: bestStart, streakEnd: bestEnd, currentStreak: streak, months, weekdays, bestMonth: peak(months), bestDay: peak(weekdays), stars: repos.reduce((s, r) => s + (r.stargazerCount ?? 0), 0), repositories: repos.length, languages: languageMix(repos), rank: rankFor(total), power: powerFor(total), demo };
}
export function demoStats(year = currentYear(), variant = 0, now = new Date()) {
    const { from, to } = bounds(year, now);
    const rawDays = [];
    let seed = 1234 + variant * 997;
    const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let t = Date.parse(from); t <= Date.parse(to.slice(0, 10)); t += DAY) {
        const d = new Date(t);
        rawDays.push({ date: d.toISOString().slice(0, 10), contributionCount: random() < 0.23 ? 0 : Math.floor(random() * 19) + 1 });
    }
    const edges = [['TypeScript', 65, '#3178c6'], ['Python', 20, '#3572A5'], ['CSS', 10, '#563d7c'], ['HTML', 5, '#e34c26']].map(([name, size, color]) => ({ size, node: { name, color } }));
    return summarize({ profile: { login: variant ? 'demo-friend' : 'demo', name: variant ? 'Demo Friend' : 'Demo Developer', avatarUrl: '', url: '', bio: 'Synthetic demonstration profile' }, rawDays, repos: [{ stargazerCount: variant ? 876 : 1248, languages: { edges } }], commitCount: null, year, now, demo: true });
}
