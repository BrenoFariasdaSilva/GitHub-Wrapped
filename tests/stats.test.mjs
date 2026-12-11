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
