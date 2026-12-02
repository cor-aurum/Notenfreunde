import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressStore } from '../state/progress-store';
import { STICKERS, STICKER_PAGES } from '../state/stickers';

const PAGE_SIZE = STICKER_PAGES[0].stickers.length;

@Component({
  selector: 'app-stickers',
  imports: [RouterLink],
  template: `
    <h1>Mein Stickeralbum <small>{{ store.stickers() }} / {{ total }}</small></h1>
    <p class="lead">
      @if (missing(); as m) {
        Nächster Sticker: noch
        @if (m.stars > 0) {
          <strong>{{ m.stars }} ⭐</strong>
        }
        @if (m.stars > 0 && m.proStars > 0) {
          und
        }
        @if (m.proStars > 0) {
          <strong>{{ m.proStars }} Profi-Sterne 🏆</strong>
        }
      } @else {
        Du hast alle gesammelt! 🎉
      }
    </p>

    <nav class="tabs">
      @for (p of pages; track p.title; let i = $index) {
        <button type="button" class="tab" [class.on]="i === page()" (click)="page.set(i)">
          <span>{{ p.emoji }}</span> {{ p.title }}
          <small>{{ countOnPage(i) }}/{{ p.stickers.length }}</small>
        </button>
      }
    </nav>

    <div class="album">
      @for (s of pages[page()].stickers; track s.name; let j = $index) {
        @let i = page() * pageSize + j;
        <div class="slot" [class.got]="i < store.stickers()" [class.next]="i === store.stickers()">
          @if (i < store.stickers()) {
            <span class="emoji" [style.animation-delay.s]="j * 0.03">{{ s.emoji }}</span>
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
    h1 { text-align: center; margin-bottom: 4px; }
    h1 small { font-size: 0.6em; color: #8a7d62; }
    .lead { text-align: center; font-size: 1.15rem; margin: 0 0 10px; }
    .tabs { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
    .tab { all: unset; box-sizing: border-box; cursor: pointer; padding: 6px 14px; border-radius: 999px; background: #fff8;
      font-weight: 600; display: flex; align-items: center; gap: 6px; border: 3px solid transparent; }
    .tab small { color: #8a7d62; font-weight: 400; }
    .tab.on { background: #fff; border-color: #ffd34d; box-shadow: 0 3px 0 #f3c95a; }
    .tab:focus-visible { outline: 3px solid #3a86ff; }
    .album { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin: 16px 0; }
    .slot { aspect-ratio: 1; border-radius: 22px; background: #fff8; border: 3px dashed #c9b98a;
      display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .slot.got { background: #fff; border: 3px solid #ffd34d; box-shadow: 0 5px 0 #f3c95a; }
    .slot.next { border-color: #3a86ff; animation: wiggle 2.4s ease-in-out infinite; }
    .emoji { font-size: 3rem; line-height: 1.1; }
    .got .emoji { animation: pop 0.5s ease backwards; }
    .locked { color: #c9b98a; font-weight: 700; font-size: 2.2rem; }
    .next .locked { color: #3a86ff; }
    .name { font-size: 0.85rem; text-align: center; padding: 0 4px; }
    .back { display: block; width: fit-content; margin: 0 auto; }
    @media (max-width: 600px) {
      h1 { font-size: 1.3rem; }
      .lead { font-size: 0.95rem; margin-bottom: 6px; }
      .tabs { gap: 4px; flex-wrap: nowrap; }
      .tab { padding: 4px 8px; font-size: 0.8rem; flex-direction: column; gap: 0; border-width: 2px; flex: 1; text-align: center; }
      .tab span { font-size: 1.2rem; }
      .tab small { display: none; }
      .album { grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 10px 0; }
      .slot { border-radius: 14px; border-width: 2px; }
      .slot.got { border-width: 2px; }
      .emoji { font-size: 1.9rem; }
      .locked { font-size: 1.5rem; }
      .name { display: none; }
    }
    @keyframes pop { from { transform: scale(0); } 70% { transform: scale(1.2); } }
    @keyframes wiggle { 0%, 85%, 100% { transform: rotate(0); } 90% { transform: rotate(-4deg); } 95% { transform: rotate(4deg); } }
  `,
})
export class Stickers {
  protected readonly store = inject(ProgressStore);
  protected readonly pages = STICKER_PAGES;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly total = STICKERS.length;
  /** Es öffnet die Seite mit dem nächsten Sticker. */
  protected readonly page = signal(Math.min(Math.floor(this.store.stickers() / PAGE_SIZE), STICKER_PAGES.length - 1));

  protected readonly missing = computed(() => {
    const goal = this.store.nextStickerGoal();
    if (!goal) return undefined;
    return {
      stars: Math.max(0, goal.stars - this.store.totalStars()),
      proStars: Math.max(0, goal.proStars - this.store.totalProStars()),
    };
  });

  protected countOnPage(page: number): number {
    return Math.min(PAGE_SIZE, Math.max(0, this.store.stickers() - page * PAGE_SIZE));
  }
}
