import { Routes } from '@angular/router';
import { Backlog } from './components/backlog/backlog';
import { MainLayoutComponent } from './components/main-layout-component/main-layout-component';
import { Test } from './components/test/test';

export const routes: Routes = [
  { path: '', title: 'Endgame', component: MainLayoutComponent },
  { path: 'backlog', title: 'Endgame - Backlog', component: Backlog },
  { path: 'anime', title: 'Endgame - Anime', component: MainLayoutComponent },
  {
    path: 'anime/backlog',
    title: 'Endgame - Anime backlog',
    component: Backlog,
  },
  { path: 'series', title: 'Endgame - Series', component: MainLayoutComponent },
  {
    path: 'series/backlog',
    title: 'Endgame - Series backlog',
    component: Backlog,
  },
  { path: 'test', title: 'Test', component: Test },
  { path: '**', redirectTo: '' },
];
