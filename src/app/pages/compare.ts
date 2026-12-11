import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Api, errorText } from '../core/api';
import { parseYear } from '../core/navigation';
import { HeaderComponent, FooterComponent } from '../shared/header';
import { HeatmapComponent } from '../shared/heatmap';
import { demoStats, fmt, validLogin } from '../../../shared/stats.mjs';
import type { Stats } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-compare', standalone: true, imports: [FormsModule, RouterLink, HeaderComponent, FooterComponent, HeatmapComponent], templateUrl: './compare.html' })
export class ComparePage implements OnInit, OnDestroy {
    private api = inject(Api);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private sub?: Subscription;
    private generation = 0;
    year = signal(new Date().getUTCFullYear());
    years = Array.from({ length: new Date().getUTCFullYear() - 2007 }, (_, i) => new Date().getUTCFullYear() - i);
    selectedYear = this.year();
    left = '';
    right = '';
    pair = signal<[
        Stats,
        Stats
    ] | null>(null);
    loading = signal(false);
    error = signal('');
    status = signal('');
    fmt = fmt;
    rows = computed(() => { const p = this.pair(); if (!p)
        return []; return [{ name: 'Contributions', a: p[0].total, b: p[1].total }, { name: 'Longest streak (days)', a: p[0].longestStreak, b: p[1].longestStreak }, { name: 'Active days', a: p[0].activeDays, b: p[1].activeDays }, { name: 'Repository stars', a: p[0].stars, b: p[1].stars }]; });
    score = computed(() => this.rows().reduce((a, r) => { a[r.a > r.b ? 0 : r.b > r.a ? 1 : 2]++; return a; }, [0, 0, 0]));
    ngOnInit() { this.sub = this.route.queryParamMap.subscribe(q => { this.year.set(parseYear(q.get('year'))); this.selectedYear = this.year(); this.left = q.get('a') ?? ''; this.right = q.get('b') ?? ''; void this.load(q.get('mock') === '1'); }); }
    ngOnDestroy() { this.generation++; this.sub?.unsubscribe(); }
    submit() { const a = this.left.trim().replace(/^@/, ''), b = this.right.trim().replace(/^@/, ''); if (!validLogin(a) || !validLogin(b)) {
        this.error.set('Enter two valid GitHub usernames.');
        return;
    } void this.router.navigate(['/compare'], { queryParams: { a, b, year: this.selectedYear } }); }
    async load(mock: boolean) { const id = ++this.generation; this.error.set(''); this.pair.set(null); this.status.set(''); this.loading.set(false); if (!mock && !this.left && !this.right)
        return; if (!mock && (!validLogin(this.left) || !validLogin(this.right))) {
        this.error.set('Enter two valid GitHub usernames.');
        return;
    } this.loading.set(true); try {
        const y = this.year(), p: [
            Stats,
            Stats
        ] = mock ? [demoStats(y, 0), demoStats(y, 1)] : await Promise.all([this.api.stats(this.left, y), this.api.stats(this.right, y)]);
        if (id === this.generation)
            this.pair.set(p);
    }
    catch (e) {
        if (id === this.generation)
            this.error.set(errorText(e));
    }
    finally {
        if (id === this.generation)
            this.loading.set(false);
    } }
    async share() { try {
        await navigator.clipboard.writeText(location.href);
        this.status.set('Comparison link copied.');
    }
    catch {
        this.status.set('Copy the link from your browser address bar.');
    } }
}
