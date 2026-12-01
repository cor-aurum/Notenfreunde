import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressStore } from '../state/progress-store';

export const STARS_PER_STICKER = 10;

export const STICKERS: { emoji: string; name: string }[] = [
  { emoji: '🐻', name: 'Bruno Bär' },
  { emoji: '🦊', name: 'Fine Fuchs' },
  { emoji: '🐸', name: 'Quaki' },
  { emoji: '🐧', name: 'Pinguin Paul' },
  { emoji: '🦁', name: 'Leo Löwe' },
  { emoji: '🐘', name: 'Elli Elefant' },
  { emoji: '🐙', name: 'Okti' },
  { emoji: '🦄', name: 'Einhorn Lumi' },
  { emoji: '🐢', name: 'Turbo' },
  { emoji: '🐝', name: 'Summsi' },
  { emoji: '🦉', name: 'Eule Ella' },
  { emoji: '🐳', name: 'Wal Walter' },
  { emoji: '🐼', name: 'Panda Pia' },
  { emoji: '🐨', name: 'Koko' },
  { emoji: '🐯', name: 'Tiger Tim' },
  { emoji: '🦒', name: 'Giraffe Gina' },
  { emoji: '🦖', name: 'Rex' },
  { emoji: '🐬', name: 'Delfin Dori' },
  { emoji: '🦜', name: 'Papagei Pepe' },
  { emoji: '🐞', name: 'Marie Käfer' },
  { emoji: '🦔', name: 'Igel Ingo' },
  { emoji: '🐿️', name: 'Hörnchen Hanni' },
  { emoji: '🦩', name: 'Flamingo Flo' },
  { emoji: '🐌', name: 'Schnecke Schorsch' },
  { emoji: '🦋', name: 'Falter Fanny' },
  { emoji: '🐠', name: 'Fisch Fritz' },
  { emoji: '🦘', name: 'Känguru Kalle' },
  { emoji: '🐉', name: 'Drache Dodo' },
  { emoji: '🚀', name: 'Rakete' },
  { emoji: '🌈', name: 'Regenbogen' },
  { emoji: '🎺', name: 'Goldene Trompete' },
  { emoji: '🏆', name: 'Notenpokal' },
];

export function stickersFor(stars: number): number {
  return Math.min(STICKERS.length, Math.floor(stars / STARS_PER_STICKER));
}

@Component({
  selector: 'app-stickers',
  imports: [RouterLink],
  template: `
    <h1>Mein Stickeralbum</h1>
    <p class="lead">
      Für je {{ perSticker }} Sterne gibt es einen neuen Sticker.
      @if (unlocked() < stickers.length) {
        Noch <strong>{{ missing() }} ⭐</strong> bis zum nächsten!
      } @else {
        Du hast alle gesammelt! 🎉
      }
    </p>
    <div class="album">
      @for (s of stickers; track s.name; let i = $index) {
        <div class="slot" [class.got]="i < unlocked()">
          @if (i < unlocked()) {
            <span class="emoji" [style.animation-delay.s]="i * 0.03">{{ s.emoji }}</span>
            <span class="name">{{ s.name }}</span>
          } @else {
            <span class="emoji locked">?</span>
          }
        </div>
      }
    </div>
    <a routerLink="/" class="btn back">⬅ Zurück</a>
  `,
  styles: `
    h1 { text-align: center; }
    .lead { text-align: center; font-size: 1.2rem; }
    .album { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 14px; margin: 20px 0; }
    .slot { aspect-ratio: 1; border-radius: 22px; background: #fff8; border: 3px dashed #c9b98a;
      display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .slot.got { background: #fff; border: 3px solid #ffd34d; box-shadow: 0 5px 0 #f3c95a; }
    .emoji { font-size: 3.2rem; line-height: 1.1; }
    .got .emoji { animation: pop 0.5s ease backwards; }
    .locked { color: #c9b98a; font-weight: 700; font-size: 2.4rem; }
    .name { font-size: 0.85rem; text-align: center; padding: 0 4px; }
    .back { display: block; width: fit-content; margin: 0 auto; }
    @media (max-width: 600px) {
      .lead { font-size: 1rem; }
      .album { grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0; }
      .slot { border-radius: 14px; border-width: 2px; }
      .emoji { font-size: 2rem; }
      .locked { font-size: 1.6rem; }
      .name { display: none; }
    }
    @keyframes pop { from { transform: scale(0); } 70% { transform: scale(1.2); } }
  `,
})
export class Stickers {
  private readonly store = inject(ProgressStore);
  protected readonly stickers = STICKERS;
  protected readonly perSticker = STARS_PER_STICKER;
  protected readonly unlocked = computed(() => stickersFor(this.store.totalStars()));
  protected readonly missing = computed(
    () => STARS_PER_STICKER - (this.store.totalStars() % STARS_PER_STICKER),
  );
}
