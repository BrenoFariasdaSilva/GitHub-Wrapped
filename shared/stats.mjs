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
