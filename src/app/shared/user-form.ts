import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { currentYear, validLogin } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-user-form', standalone: true, imports: [FormsModule], templateUrl: './user-form.html' })
export class UserFormComponent {
    year = input(currentYear());
    submitted = output<{
        login: string;
        publicFeed: boolean;
    }>();
    username = '';
    publicFeed = false;
    error = signal('');
    submit() { const login = this.username.trim().replace(/^@/, ''); if (!validLogin(login)) {
        this.error.set('Enter a valid GitHub username (1–39 letters, numbers or hyphens).');
        return;
    } this.submitted.emit({ login, publicFeed: this.publicFeed }); }
}
