import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type { Stats } from '../../../shared/stats.mjs';
export interface CountRow {
    name: string;
    count: number;
}
export interface Activity {
    total: number;
    count: number;
    active: number;
    countries: CountRow[];
    sources: CountRow[];
    devices: CountRow[];
    recent: {
        login: string;
        year: number;
        at: number;
    }[];
}
export interface Config {
    year: number;
    dataAvailable: boolean;
    activityAvailable: boolean;
    sponsor: {
        name: string;
        url: string;
    } | null;
}
export const errorText = (err: unknown): string => err instanceof HttpErrorResponse ? (typeof err.error?.error === 'string' ? err.error.error : err.status === 0 ? 'Could not reach the application server. Check your connection.' : `Request failed (${err.status}). Try again.`) : err instanceof Error ? err.message : 'Something went wrong. Try again.';
@Injectable({ providedIn: 'root' })
export class Api {
    private readonly http = inject(HttpClient);
    stats(username: string, year: number): Promise<Stats> { return firstValueFrom(this.http.get<Stats>('/api/stats', { params: { username, year } })); }
    private settings?: Promise<Config>;
    config(): Promise<Config> { return this.settings ??= firstValueFrom(this.http.get<Config>('/api/config')); }
    activity(period: string): Promise<Activity> { return firstValueFrom(this.http.get<Activity>('/api/activity', { params: { period } })); }
    record(login: string, year: number, publicFeed: boolean, source: string): Promise<unknown> { return firstValueFrom(this.http.post('/api/activity', { login, year, publicFeed, source })); }
}
