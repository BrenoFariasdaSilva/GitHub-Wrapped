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
