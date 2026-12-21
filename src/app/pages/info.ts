import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HeaderComponent, FooterComponent } from '../shared/header';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { parseYear } from '../core/navigation';
import { Api, Config } from '../core/api';
@Component({ selector: 'gw-info', standalone: true, imports: [RouterLink, HeaderComponent, FooterComponent], templateUrl: './info.html' })
export class InfoPage {
    private route = inject(ActivatedRoute);
    year = toSignal(this.route.queryParamMap.pipe(map(q => parseYear(q.get('year')))), { requireSync: true });
    kind = this.route.snapshot.data['kind'];
    config = signal<Config | null>(null);
    constructor() { void inject(Api).config().then(c => this.config.set(c)).catch(() => { }); }
}
