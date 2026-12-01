import { Routes } from '@angular/router';
import { Explore } from './pages/explore';
import { Game } from './pages/game';
import { Home } from './pages/home';
import { Parents } from './pages/parents';
import { Stickers } from './pages/stickers';

export const routes: Routes = [
  { path: '', component: Home, title: 'Notenfreunde' },
  { path: 'entdecken', component: Explore, title: 'Entdecken – Notenfreunde' },
  { path: 'spiel/name', component: Game, data: { mode: 'name' }, title: 'Notennamen – Notenfreunde' },
  { path: 'spiel/griff', component: Game, data: { mode: 'griff' }, title: 'Griffe – Notenfreunde' },
  { path: 'spiel/profi', component: Game, data: { mode: 'profi' }, title: 'Profi – Notenfreunde' },
  { path: 'sticker', component: Stickers, title: 'Stickeralbum – Notenfreunde' },
  { path: 'eltern', component: Parents, title: 'Für Eltern – Notenfreunde' },
  { path: '**', redirectTo: '' },
];
