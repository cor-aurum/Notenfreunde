import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { clefInfo } from './music/clefs';
import { ProgressStore } from './state/progress-store';
import { Confetti } from './ui/confetti';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Confetti],
  template: `
    <header>
      <a routerLink="/" class="logo"><span class="horn">🎺</span> Notenfreunde</a>
      <div class="badges">
        <span class="badge clef" [title]="clef().name">
          {{ clef().glyph }}
        </span>
        <span class="badge">⭐ {{ store.totalStars() }}</span>
        <a routerLink="/sticker" class="badge">📒 {{ store.stickers() }}</a>
        <a routerLink="/spieler" class="badge player" [title]="playerTitle()">{{ store.activeProfile().avatar }}</a>
      </div>
    </header>
    <main>
      <router-outlet />
    </main>
    <app-confetti />
  `,
  styles: `
    header { display: flex; justify-content: space-between; align-items: center; gap: 10px;
      max-width: 1000px; margin: 0 auto; padding: 12px 16px; }
    .logo { font-size: 1.7rem; font-weight: 700; color: #7c2d12; text-decoration: none; display: flex; align-items: center; gap: 6px; }
    .horn { display: inline-block; animation: toot 3s ease-in-out infinite; }
    .badges { display: flex; gap: 8px; }
    .badge { background: #fff; border-radius: 999px; padding: 6px 14px; font-weight: 700; font-size: 1.15rem;
      box-shadow: 0 3px 0 #e5dcc5; color: inherit; text-decoration: none; white-space: nowrap; }
    .player { padding: 4px 10px; font-size: 1.35rem; line-height: 1.3; }
    .clef { font-family: 'Noto Music', serif; padding: 0 12px; font-size: 1.5rem; line-height: 1.5; }
    main { max-width: 1000px; margin: 0 auto; padding: 0 16px 40px; }
    @keyframes toot { 0%, 80%, 100% { transform: rotate(0); } 85% { transform: rotate(-15deg) scale(1.2); } 92% { transform: rotate(10deg); } }
    @media (max-width: 600px) {
      header { padding: 6px 10px; }
      main { padding: 0 10px 12px; }
      .logo { font-size: 1.05rem; gap: 3px; white-space: nowrap; }
      .badges { gap: 4px; }
      .badge { padding: 3px 7px; font-size: 0.9rem; }
      .clef { font-size: 1.2rem; padding: 0 9px; }
      .player { padding: 2px 7px; font-size: 1.1rem; }
    }
  `,
})
export class App {
  protected readonly store = inject(ProgressStore);
  protected readonly clef = computed(() => clefInfo(this.store.clef()));
  protected readonly playerTitle = computed(
    () => `${this.store.settings().playerName || 'Spieler'} – Kind wechseln`,
  );
}
