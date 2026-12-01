import { Component, computed, input, output } from '@angular/core';
import { Fingering } from '../music/fingerings';

const POSITIONS = [1, 2, 3, 4, 5, 6, 7];
/** Wie weit der Außenzug pro Position ausfährt (SVG-Einheiten). */
const SHIFT_PER_POSITION = 21;

/** Posaunenzug mit sieben Positionen zum Anzeigen oder Antippen. */
@Component({
  selector: 'app-slide',
  template: `
    <div class="slide" [class.small]="size() === 'small'">
      @if (size() !== 'small') {
        <svg viewBox="0 0 330 64" aria-hidden="true">
          <defs>
            <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#fff1b8" />
              <stop offset="0.5" stop-color="#ffcc33" />
              <stop offset="1" stop-color="#c88f00" />
            </linearGradient>
          </defs>
          <!-- Innenzug, fest am Instrument -->
          <rect x="4" y="19" width="150" height="7" rx="3.5" class="inner" />
          <rect x="4" y="39" width="150" height="7" rx="3.5" class="inner" />
          <rect x="2" y="12" width="14" height="40" rx="5" fill="url(#brass)" stroke="#a87400" />
          <!-- Außenzug, fährt mit der Position aus -->
          <g class="outer" [style.transform]="'translateX(' + shift() + 'px)'">
            <rect x="30" y="16" width="140" height="13" rx="6.5" fill="url(#brass)" stroke="#a87400" />
            <rect x="30" y="36" width="140" height="13" rx="6.5" fill="url(#brass)" stroke="#a87400" />
            <path d="M170 22.5 h8 a16 16 0 0 1 0 20 h-8" fill="none" stroke="#c88f00" stroke-width="13" />
            <path d="M170 22.5 h8 a16 16 0 0 1 0 20 h-8" fill="none" stroke="#ffd34d" stroke-width="7" />
            <rect x="88" y="10" width="10" height="44" rx="5" fill="#c88f00" />
          </g>
        </svg>
      }
      <div class="positions">
        @for (p of positions; track p) {
          <button
            type="button"
            class="pos"
            [class.on]="value() === '' + p"
            [class.hint]="hint() === '' + p"
            [disabled]="!interactive()"
            [attr.aria-pressed]="value() === '' + p"
            [attr.aria-label]="p + '. Position'"
            (click)="valueChange.emit('' + p)"
          >
            {{ p }}
          </button>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; width: 100%; max-width: 360px; }
    .slide { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: 22px;
      background: linear-gradient(180deg, #fff6d6, #ffe7a3); box-shadow: inset 0 -6px 0 #f3c95a; }
    svg { width: 100%; height: auto; display: block; }
    .inner { fill: #d9c27a; }
    .outer { transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1); }
    .positions { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
    .pos { aspect-ratio: 1; border: none; border-radius: 50%; padding: 0; cursor: pointer;
      font: 700 1.25rem var(--font); color: #6b4a00;
      background: radial-gradient(circle at 35% 30%, #fffbe8, #ffd34d 60%, #d79b00);
      box-shadow: 0 4px 0 #a87400; transition: transform 0.12s; }
    .pos:disabled { cursor: default; }
    .pos.on { color: #fff; background: radial-gradient(circle at 35% 30%, #fff, #7dd3fc 55%, #0284c7);
      transform: translateY(3px); box-shadow: 0 1px 0 #0369a1; }
    .pos.hint:not(.on) { animation: pulse 0.9s infinite; }
    .small.slide { padding: 6px; gap: 0; }
    .small .positions { gap: 3px; }
    .small .pos { font-size: 0.85rem; box-shadow: 0 2px 0 #a87400; }
    @keyframes pulse { 50% { box-shadow: 0 4px 0 #a87400, 0 0 0 7px rgba(56, 189, 248, 0.5); } }
    @media (max-width: 600px) {
      .slide:not(.small) { padding: 8px 10px; }
      .pos { font-size: 1.05rem; }
    }
  `,
})
export class Slide {
  readonly value = input<Fingering>('');
  readonly interactive = input(false);
  readonly size = input<'normal' | 'small'>('normal');
  readonly hint = input<Fingering>('');
  readonly valueChange = output<Fingering>();

  protected readonly positions = POSITIONS;
  protected readonly shift = computed(() => {
    const p = Number(this.value());
    return p >= 1 ? (p - 1) * SHIFT_PER_POSITION : 0;
  });
}
