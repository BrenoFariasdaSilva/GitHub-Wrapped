import { Component, inject, signal, computed, OnInit, OnDestroy, HostListener } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';
import { Api, errorText, Config } from '../core/api';
import { parseYear } from '../core/navigation';
import { HeatmapComponent, BarsComponent } from '../shared/heatmap';
import { CardsComponent } from '../shared/cards';
import { fmt, demoStats, validLogin } from '../../../shared/stats.mjs';
import type { Stats } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-story', standalone: true, imports: [RouterLink, HeatmapComponent, BarsComponent, CardsComponent], templateUrl: './story.html' })
export class StoryPage implements OnInit, OnDestroy {
    private api = inject(Api);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private sub?: Subscription;
    private interval?: ReturnType<typeof setInterval>;
    private generation = 0;
    private start = 0;
    private elapsed = 0;
    private swipe = 0;
    private recorded = new Set<string>();
    private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    year = signal(new Date().getUTCFullYear());
    login = signal('');
    stats = signal<Stats | null>(null);
    loading = signal(true);
    error = signal('');
    step = signal(0);
    progress = signal(0);
    paused = signal(this.reduced);
    config = signal<Config | null>(null);
    fmt = fmt;
    chapters = computed(() => ['Intro', 'Contributions', 'Streak', 'Best month', 'Best day', 'Stars', 'Languages', 'Power', ...(this.config()?.sponsor ? ['Sponsor'] : []), 'Cards']);
    last = computed(() => this.chapters().length - 1);
    streakDots = computed(() => Array.from({ length: Math.min(this.stats()?.longestStreak ?? 0, 90) }));
    ngOnInit() { this.sub = combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([p, q]) => { this.year.set(parseYear(p.get('year'))); this.login.set(p.get('username') ?? q.get('u') ?? ''); void this.load(q.get('mock') === '1', q.get('new') === '1', q.get('feed') === '1'); }); void this.api.config().then(c => {
        const onCards = !!this.stats() && this.step() === this.last();
        this.config.set(c);
        if (onCards) this.go(this.last());
    }).catch(() => { }); this.interval = setInterval(() => this.tick(), 80); }
    ngOnDestroy() { this.generation++; this.sub?.unsubscribe(); clearInterval(this.interval); }
    retry() { const q = this.route.snapshot.queryParamMap; void this.load(q.get('mock') === '1', q.get('new') === '1', q.get('feed') === '1'); }
    async load(mock: boolean, record: boolean, feed: boolean) { const id = ++this.generation; this.loading.set(true); this.error.set(''); this.stats.set(null); this.go(0); try {
        if (!mock && !validLogin(this.login()))
            throw new Error('Invalid GitHub username.');
        const s = mock ? demoStats(this.year(), this.route.snapshot.queryParamMap.get('variant') === '1' ? 1 : 0) : await this.api.stats(this.login(), this.year());
        if (id !== this.generation)
            return;
        this.stats.set(s);
        this.loading.set(false);
        this.go(0);
        const key = s.profile.login + ':' + s.year;
        if (record && !s.demo && !this.recorded.has(key) && (await this.api.config().catch(() => null))?.activityAvailable && id === this.generation) {
            this.recorded.add(key);
            void this.api.record(s.profile.login, s.year, feed, this.route.snapshot.queryParamMap.get('source') === 'Featured' ? 'Featured' : 'Direct').catch(() => { });
        }
    }
    catch (e) {
        if (id === this.generation) {
            this.error.set(errorText(e));
            this.loading.set(false);
        }
    } }
    go(n: number) { this.step.set(Math.max(0, Math.min(this.last(), n))); this.progress.set(this.step() === this.last() ? 100 : 0); this.start = performance.now(); this.elapsed = 0; }
    toggle() { if (this.paused()) {
        this.start = performance.now();
        this.paused.set(false);
    }
    else {
        this.elapsed += performance.now() - this.start;
        this.paused.set(true);
    } }
    tick() { if (!this.stats() || this.loading() || this.paused() || this.step() === this.last() || document.hidden)
        return; const total = this.elapsed + performance.now() - this.start; this.progress.set(Math.min(100, total / 9000 * 100)); if (total >= 9000)
        this.go(this.step() + 1); }
    @HostListener('document:visibilitychange')
    visibility() { if (document.hidden && !this.paused())
        this.toggle(); }
    @HostListener('window:keydown', ['$event'])
    key(e: KeyboardEvent) { if (!this.stats() || ['INPUT', 'TEXTAREA', 'BUTTON', 'A'].includes((e.target as HTMLElement)?.tagName))
        return; if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.go(this.step() + 1);
    }
    else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.go(this.step() - 1);
    }
    else if (e.code === 'Space' && this.step() !== this.last()) {
        e.preventDefault();
        this.toggle();
    }
    else if (e.key === 'Escape')
        void this.router.navigate(['/', this.year()]); }
    touchStart(e: TouchEvent) { this.swipe = e.changedTouches[0]?.clientX ?? 0; }
    touchEnd(e: TouchEvent) { const delta = (e.changedTouches[0]?.clientX ?? 0) - this.swipe; if (Math.abs(delta) > 55)
        this.go(this.step() + (delta < 0 ? 1 : -1)); }
}
