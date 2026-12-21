import { Router } from '@angular/router';
import { currentYear, validYear } from '../../../shared/stats.mjs';
export function parseYear(v: string | null): number { const n = v && /^\d{4}$/.test(v) ? Number(v) : NaN; return validYear(n) ? n : currentYear(); }
export function goStory(router: Router, year: number, user: string, extras: Record<string, string | number | boolean> = {}): void { void router.navigate(['/story', year, user], { queryParams: extras }); }
export function profileUrl(login: string, year: number): string { return `/profiles/${encodeURIComponent(login)}?year=${year}`; }
