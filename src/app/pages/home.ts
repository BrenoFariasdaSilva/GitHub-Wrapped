import { Component } from '@angular/core';

@Component({
  selector: 'gw-home',
  standalone: true,
  templateUrl: './home.html'
})
export class HomePage {
  readonly year = new Date().getUTCFullYear();
}
