import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';
import { Api, errorText } from '../core/api';
import { goStory, parseYear } from '../core/navigation';
import { HeaderComponent, FooterComponent } from '../shared/header';
import { CardsComponent } from '../shared/cards';
import { HeatmapComponent, BarsComponent } from '../shared/heatmap';
import { UserFormComponent } from '../shared/user-form';
import { fmt, compact, demoStats, validLogin } from '../../../shared/stats.mjs';
import type { Stats } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-profile', standalone: true, imports: [RouterLink, HeaderComponent, FooterComponent, CardsComponent, HeatmapComponent, BarsComponent, UserFormComponent], templateUrl: './profile.html' })
export class ProfilePage implements OnInit, OnDestroy {
    private api = inject(Api);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private sub?: Subscription;
    private generation = 0;
    year = signal(new Date().getUTCFullYear());
    stats = signal<Stats | null>(null);
    loading = signal(true);
    error = signal('');
    fmt = fmt;
    compact = compact;
    ngOnInit() { this.sub = combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(() => void this.load()); }
    ngOnDestroy() { this.generation++; this.sub?.unsubscribe(); }
    async load() { const id = ++this.generation; const login = this.route.snapshot.paramMap.get('username') ?? '', q = this.route.snapshot.queryParamMap; this.year.set(parseYear(q.get('year'))); this.loading.set(true); this.error.set(''); this.stats.set(null); try {
        if (!validLogin(login))
            throw new Error('Invalid GitHub username.');
        const s = q.get('mock') === '1' ? demoStats(this.year()) : await this.api.stats(login, this.year());
        if (id === this.generation) {
            this.stats.set(s);
            this.loading.set(false);
        }
    }
    catch (e) {
        if (id === this.generation) {
            this.error.set(errorText(e));
            this.loading.set(false);
        }
    } }
    unwrap(e: {
        login: string;
        publicFeed: boolean;
    }) { goStory(this.router, this.year(), e.login, { new: 1, feed: e.publicFeed ? 1 : 0 }); }
}
