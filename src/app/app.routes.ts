import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Explore } from './pages/explore';
import { Game } from './pages/game';
import { Home } from './pages/home';
import { Parents } from './pages/parents';
import { Players } from './pages/players';
import { SongPage } from './pages/song';
import { Songs } from './pages/songs';
import { Stickers } from './pages/stickers';
import { Welcome } from './pages/welcome';
import { ProgressStore } from './state/progress-store';

/** Beim allerersten Aufruf geht es zuerst zum Willkommensbildschirm. */
const welcomeFirst: CanActivateFn = () =>
  inject(ProgressStore).settings().onboarded || inject(Router).parseUrl('/willkommen');

export const routes: Routes = [
  { path: 'willkommen', component: Welcome, title: 'Willkommen – Notenfreunde' },
  {
    path: '',
    canActivateChild: [welcomeFirst],
    children: [
      { path: '', component: Home, title: 'Notenfreunde' },
      { path: 'entdecken', component: Explore, title: 'Entdecken – Notenfreunde' },
      { path: 'spiel/name', component: Game, data: { mode: 'name' }, title: 'Notennamen – Notenfreunde' },
      { path: 'spiel/griff', component: Game, data: { mode: 'griff' }, title: 'Griffe – Notenfreunde' },
      { path: 'spiel/profi', component: Game, data: { mode: 'profi' }, title: 'Profi – Notenfreunde' },
      { path: 'lieder', component: Songs, title: 'Lieder – Notenfreunde' },
      { path: 'lieder/:id', component: SongPage, title: 'Lied – Notenfreunde' },
      { path: 'sticker', component: Stickers, title: 'Stickeralbum – Notenfreunde' },
      { path: 'spieler', component: Players, title: 'Wer spielt? – Notenfreunde' },
      { path: 'eltern', component: Parents, title: 'Für Eltern – Notenfreunde' },
    ],
  },
  { path: '**', redirectTo: '' },
];
