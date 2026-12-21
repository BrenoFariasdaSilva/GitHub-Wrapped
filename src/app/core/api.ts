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
    private readonly profiles = new Map<string, { expires: number; result: Promise<Stats> }>();

    stats(username: string, year: number): Promise<Stats> {
        const key = username.toLowerCase() + ':' + year;
        const cached = this.profiles.get(key);
        if (cached && cached.expires > Date.now()) return cached.result;

        const result = firstValueFrom(this.http.get<Stats>('/api/stats', {
            params: { username, year }
        })).then(stats => {
            if (stats.demo || stats.year !== year || stats.profile?.login?.toLowerCase() !== username.toLowerCase()) {
                throw new Error('Unexpected profile response.');
            }
            return stats;
        }).catch(error => {
            if (this.profiles.get(key)?.result === result) this.profiles.delete(key);
            throw error;
        });
        this.profiles.delete(key);
        if (this.profiles.size >= 16) this.profiles.delete(this.profiles.keys().next().value!);
        this.profiles.set(key, { expires: Date.now() + 300000, result });
        return result;
    }
    // Keep rapid edition switches from spending the cold lookup budget on artwork.
    private previewWindow?: { year: number; until: number };
    previewDelay(year: number): number {
        const now = Date.now();
        if (!this.previewWindow || this.previewWindow.until <= now) {
            this.previewWindow = { year, until: now + 60000 };
        }
        return this.previewWindow.year === year ? 0 : this.previewWindow.until - now;
    }

    private settings?: Promise<Config>;
    config(): Promise<Config> { return this.settings ??= firstValueFrom(this.http.get<Config>('/api/config')); }
    activity(period: string): Promise<Activity> { return firstValueFrom(this.http.get<Activity>('/api/activity', { params: { period } })); }
    record(login: string, year: number, publicFeed: boolean, source: string): Promise<unknown> { return firstValueFrom(this.http.post('/api/activity', { login, year, publicFeed, source })); }
}
