import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home').then(m => m.HomePage) },
  { path: 'profiles/:username', loadComponent: () => import('./pages/profile').then(m => m.ProfilePage) },
  { path: 'story/:year/:username', loadComponent: () => import('./pages/story').then(m => m.StoryPage) },
  { path: ':year/:username', loadComponent: () => import('./pages/story').then(m => m.StoryPage) },
  { path: ':year', loadComponent: () => import('./pages/home').then(m => m.HomePage) },
  { path: '**', redirectTo: '' }
];
