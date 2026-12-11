import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';
import { Api, Config } from '../core/api';
import { goStory, parseYear } from '../core/navigation';
import { HeaderComponent, FooterComponent } from '../shared/header';
import { UserFormComponent } from '../shared/user-form';
import { currentYear, validLogin } from '../../../shared/stats.mjs';

@Component({ selector: 'gw-home', standalone: true, imports: [RouterLink, HeaderComponent, FooterComponent, UserFormComponent], templateUrl: './home.html' })
export class HomePage implements OnInit, OnDestroy {
    private api = inject(Api);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private sub?: Subscription;
    year = signal(currentYear());
    config = signal<Config | null>(null);
    artCells = Array.from({ length: 154 }, (_, index) => .12 + ((index * 73 + 19) % 97) / 112);

    ngOnInit() {
        this.sub = combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
            this.year.set(parseYear(params.get('year')));
            const username = query.get('u');
            if (username && validLogin(username)) goStory(this.router, this.year(), username, { mock: query.get('mock') === '1' ? 1 : 0 });
        });
        void this.api.config().then(value => this.config.set(value)).catch(() => {});
    }
    ngOnDestroy() { this.sub?.unsubscribe(); }
    unwrap(event: { login: string; publicFeed: boolean }) {
        goStory(this.router, this.year(), event.login, { new: 1, feed: event.publicFeed ? 1 : 0 });
    }
}
