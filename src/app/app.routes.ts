import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home').then(m => m.HomePage) },
  { path: 'profiles/:username', loadComponent: () => import('./pages/profile').then(m => m.ProfilePage) },
  { path: ':year', loadComponent: () => import('./pages/home').then(m => m.HomePage) },
  { path: '**', redirectTo: '' }
];
