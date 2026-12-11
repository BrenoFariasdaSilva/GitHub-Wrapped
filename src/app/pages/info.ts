import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HeaderComponent, FooterComponent } from '../shared/header';
import { Api, Config } from '../core/api';
@Component({ selector: 'gw-info', standalone: true, imports: [RouterLink, HeaderComponent, FooterComponent], templateUrl: './info.html' })
export class InfoPage {
    kind = inject(ActivatedRoute).snapshot.data['kind'];
    config = signal<Config | null>(null);
    constructor() { void inject(Api).config().then(c => this.config.set(c)).catch(() => { }); }
}
