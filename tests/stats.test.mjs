import test from 'node:test';
import assert from 'node:assert/strict';
import { bounds, validYear, validLogin, summarize, languageMix, demoStats, rankFor, powerFor } from '../shared/stats.mjs';
const profile = { login: 'example', name: 'Example', avatarUrl: '', url: 'https://github.com/example', bio: null };
const now = new Date('2026-12-04T23:59:00Z');
const data = (date, contributionCount) => ({ date, contributionCount });
const calculate = (rawDays, opts = {}) => summarize({ profile, rawDays, year: 2024, now, ...opts });
test('validates GitHub logins and year bounds', () => { for (const v of ['a', 'A1', 'BrenoFariasdaSilva', 'a-b', 'a'.repeat(39)])
    assert.equal(validLogin(v), true, v); for (const v of ['', '-a', 'a-', 'a--b', 'a b', '../a', '@a', 'a'.repeat(40), null, 42])
    assert.equal(validLogin(v), false, String(v)); assert.equal(validYear(2007, now), false); assert.equal(validYear(2027, now), false); assert.equal(validYear(2026, now), true); assert.throws(() => bounds(2027, now)); });
test('UTC current year ends at current instant; past year ends December 31', () => { assert.deepEqual(bounds(2026, now), { from: '2026-01-01T00:00:00.000Z', to: '2026-12-04T23:59:00.000Z' }); assert.equal(bounds(2024, now).to, '2024-12-31T23:59:59.999Z'); });
test('leap year contains 366 UTC days; non-leap 365', () => { assert.equal(calculate([]).days.length, 366); assert.equal(calculate([], { year: 2025 }).days.length, 365); assert.equal(calculate([]).days[59].date, '2024-02-29'); });
test('current year stops at today without future days', () => { const s = calculate([data('2026-12-05', 5)], { year: 2026 }); assert.equal(s.asOf, '2026-12-04'); assert.equal(s.days.at(-1).date, s.asOf); assert.equal(s.total, 0); });
test('padding days, invalid and out-of-year counts excluded', () => { const s = calculate([data('2023-12-31', 90), data('2024-01-01', 4), data('2024-01-02', -1), data('2024-01-03', 1.5), data('2025-01-01', 60)]); assert.equal(s.total, 4); assert.equal(s.activeDays, 1); });
test('sorts dates, deduplicates and treats missing days as zero', () => { const s = calculate([data('2024-01-03', 3), data('2024-01-01', 2), data('2024-01-01', 2), data('2024-01-05', 4)]); assert.equal(s.total, 9); assert.equal(s.longestStreak, 1); assert.equal(s.streakStart, '2024-01-01'); });
test('streak crosses month and leap-day boundaries', () => { const s = calculate([data('2024-02-28', 1), data('2024-02-29', 2), data('2024-03-01', 1), data('2024-03-04', 1)]); assert.equal(s.longestStreak, 3); assert.equal(s.streakStart, '2024-02-28'); assert.equal(s.streakEnd, '2024-03-01'); assert.equal(s.bestMonth.name, 'February'); });
test('latest streak and longest streak are distinct', () => { const s = calculate([data('2024-01-01', 2), data('2024-01-02', 2), data('2024-12-31', 4)]); assert.equal(s.currentStreak, 1); assert.equal(s.longestStreak, 2); });
test('empty activity has no arbitrary peak and no streak', () => { const s = calculate([]); assert.deepEqual(s.bestDay, { name: '—', count: 0 }); assert.equal(s.bestMonth.name, '—'); assert.equal(s.streakStart, null); assert.equal(s.longestStreak, 0); assert.equal(s.average, 0); });
test('weekday count uses UTC and actual totals', () => { const s = calculate([data('2024-01-01', 10), data('2024-01-08', 5), data('2024-01-02', 6)]); assert.deepEqual(s.bestDay, { name: 'Monday', count: 15 }); assert.equal(s.bestMonth.count, 21); assert.equal(s.weekdays.reduce((a, b) => a + b.count, 0), s.total); });
test('contributions and commits remain distinct', () => { const s = calculate([data('2024-01-01', 9)], { commitCount: 5 }); assert.equal(s.total, 9); assert.equal(s.commitCount, 5); });
