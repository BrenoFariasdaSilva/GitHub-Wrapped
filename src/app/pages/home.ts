import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription, combineLatest } from 'rxjs';
import { Api, Activity, Config } from '../core/api';
import { goStory, parseYear } from '../core/navigation';
import { HeaderComponent, FooterComponent } from '../shared/header';
import { UserFormComponent } from '../shared/user-form';
import { GlobeComponent } from '../shared/globe';
import { currentYear, validLogin, fmt } from '../../../shared/stats.mjs';

@Component({ selector: 'gw-home', standalone: true, imports: [RouterLink, FormsModule, HeaderComponent, FooterComponent, UserFormComponent, GlobeComponent], templateUrl: './home.html' })
export class HomePage implements OnInit, OnDestroy {
    private api = inject(Api);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private sub?: Subscription;
    private timer?: ReturnType<typeof setInterval>;
    private previewTimer?: ReturnType<typeof setTimeout>;
    showPreviews = signal(false);
    private request = 0;
    year = signal(currentYear());
    config = signal<Config | null>(null);
    activity = signal<Activity | null>(null);
    liveError = signal(false);
    period = signal('7d');
    tab = signal('Countries');
    periods = [{ id: '1d', name: 'Today' }, { id: '7d', name: '7 days' }, { id: '30d', name: '30 days' }];
    tabs = ['Countries', 'Sources', 'Devices', 'Feed'];
    fmt = fmt;
    rows = computed(() => {
        const activity = this.activity();
        return !activity ? [] : this.tab() === 'Countries' ? activity.countries : this.tab() === 'Sources' ? activity.sources : activity.devices;
    });
    artCells = Array.from({ length: 154 }, (_, index) => .12 + ((index * 73 + 19) % 97) / 112);
    // Each completed image (including errors) admits one more lazy preview.
    previews = signal(new Map<string, boolean>());
    featured = [{ login: 'torvalds', description: 'Creator of Linux and git', style: 'Bento', theme: 'festival' }, { login: 'yyx990803', description: 'Creator of Vue.js', style: 'Headline', theme: 'lime' }, { login: 'BrenoFariasdaSilva', description: 'GitHub Wrapped maintainer', style: 'Poster', theme: 'green' }, { login: 'octocat', description: 'GitHub’s Octocat', style: 'Headline', theme: 'sunset' }, { login: 'taylorotwell', description: 'Creator of Laravel', style: 'OG', theme: 'graphite' }, { login: 'levelsio', description: 'Indie maker', style: 'Poster', theme: 'festival' }];
    left = '';
    right = '';
    compareError = signal('');

    ngOnInit() {
        this.sub = combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
            const year = parseYear(params.get('year') ?? query.get('year'));
            if (year !== this.year()) {
                this.year.set(year);
                this.previews.set(new Map());
                this.schedulePreviews();
            }
            const username = query.get('u');
            if (username && validLogin(username)) goStory(this.router, this.year(), username, { mock: query.get('mock') === '1' ? 1 : 0 });
        });
        void this.api.config().then(value => {
            if (this.sub?.closed) return;
            this.config.set(value);
            this.schedulePreviews();
            if (value.activityAvailable) {
                void this.refresh();
                this.timer = setInterval(() => void this.refresh(), 15000);
            }
        }).catch(() => {});
    }
    private schedulePreviews() {
        clearTimeout(this.previewTimer);
        if (!this.config()?.dataAvailable) return;
        const delay = this.api.previewDelay(this.year());
        this.showPreviews.set(!delay);
        if (delay) this.previewTimer = setTimeout(() => this.schedulePreviews(), delay);
    }
    ngOnDestroy() { clearTimeout(this.previewTimer); this.sub?.unsubscribe(); clearInterval(this.timer); this.request++; }
    async refresh() {
        const id = ++this.request;
        try {
            const activity = await this.api.activity(this.period());
            if (id === this.request) { this.activity.set(activity); this.liveError.set(false); }
        } catch {
            if (id === this.request) this.liveError.set(true);
        }
    }
    setPeriod(period: string) { this.period.set(period); void this.refresh(); }
    previewUrl(feature: { login: string; style: string; theme: string }) {
        return '/api/card?' + new URLSearchParams({ username: feature.login, year: String(this.year()), style: feature.style.toLowerCase(), theme: feature.theme, size: 'wide' });
    }
    previewDone(login: string, loaded: boolean) {
        this.previews.update(previous => new Map(previous).set(login, loaded));
    }
    compare() {
        const left = this.left.trim().replace(/^@/, ''), right = this.right.trim().replace(/^@/, '');
        if (!validLogin(left) || !validLogin(right)) {
            this.compareError.set('Enter two valid GitHub usernames.');
            return;
        }
        this.compareError.set('');
        void this.router.navigate(['/compare'], { queryParams: { a: left, b: right, year: this.year() } });
    }
    unwrap(event: { login: string; publicFeed: boolean }) {
        goStory(this.router, this.year(), event.login, { new: 1, feed: event.publicFeed ? 1 : 0 });
    }
}
