import { Component, computed, input, output } from '@angular/core';
import { Fingering, normalizeFingering } from '../music/fingerings';

/** Drei Ventile zum Anzeigen oder Drücken. Gedrückte Ventile sind unten und leuchten. */
@Component({
  selector: 'app-valves',
  template: `
    <div class="valves" [class.small]="size() === 'small'" [class.readonly]="!interactive()">
      @for (v of numbers; track v) {
        <button
          type="button"
          class="valve"
          [class.down]="pressed().has(v)"
          [class.hint]="hint().includes('' + v)"
          [disabled]="!interactive()"
          [attr.aria-pressed]="pressed().has(v)"
          [attr.aria-label]="'Ventil ' + v"
          (click)="toggle(v)"
        >
          <span class="cap">{{ v }}</span>
          <span class="stem"></span>
          <span class="casing"></span>
        </button>
      }
    </div>
  `,
  styles: `
    :host { display: inline-block; }
    .valves { display: flex; gap: 18px; justify-content: center; align-items: flex-end;
      padding: 14px 22px 0; border-radius: 22px 22px 10px 10px;
      background: linear-gradient(180deg, #fff6d6, #ffe7a3); box-shadow: inset 0 -6px 0 #f3c95a; }
    .valve { all: unset; position: relative; width: 74px; height: 150px; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; -webkit-tap-highlight-color: transparent; }
    .readonly .valve { cursor: default; }
    .cap { z-index: 2; width: 70px; height: 70px; border-radius: 50%; display: grid; place-items: center;
      font: 700 34px var(--font); color: #6b4a00;
      background: radial-gradient(circle at 35% 30%, #fffbe8, #ffd34d 55%, #d79b00);
      box-shadow: 0 6px 0 #a87400, 0 10px 14px rgba(0,0,0,0.25);
      transition: transform 0.12s, box-shadow 0.12s, background 0.12s; }
    .stem { z-index: 1; width: 18px; height: 34px; margin-top: -4px;
      background: linear-gradient(90deg, #c9a24a, #fff1b8, #c9a24a); transition: height 0.12s; }
    .casing { width: 54px; height: 40px; border-radius: 10px 10px 6px 6px;
      background: linear-gradient(90deg, #c88f00, #ffe27a 45%, #c88f00); }
    .down .cap { transform: translateY(28px); box-shadow: 0 2px 0 #a87400, 0 3px 6px rgba(0,0,0,0.3);
      background: radial-gradient(circle at 35% 30%, #fff, #7dd3fc 55%, #0284c7); color: #fff; }
    .down .stem { height: 6px; }
    .hint:not(.down) .cap { animation: pulse 0.9s infinite; }
    .valve:focus-visible .cap { outline: 4px solid #2563eb; outline-offset: 3px; }
    .small .valve { width: 46px; height: 96px; }
    .small .cap { width: 42px; height: 42px; font-size: 22px; }
    .small .stem { height: 22px; width: 12px; }
    .small .casing { width: 34px; height: 26px; }
    .small.valves { gap: 10px; padding: 10px 14px 0; }
    .small .down .cap { transform: translateY(18px); }
    @media (max-width: 600px) {
      .valves:not(.small) { gap: 14px; padding: 10px 18px 0; }
      .valves:not(.small) .valve { width: 60px; height: 112px; }
      .valves:not(.small) .cap { width: 56px; height: 56px; font-size: 28px; }
      .valves:not(.small) .stem { height: 24px; }
      .valves:not(.small) .casing { width: 44px; height: 30px; }
      .valves:not(.small) .down .cap { transform: translateY(20px); }
    }
    @keyframes pulse { 50% { box-shadow: 0 6px 0 #a87400, 0 0 0 10px rgba(56, 189, 248, 0.45); } }
  `,
})
export class Valves {
  readonly value = input<Fingering>('');
  readonly interactive = input(false);
  readonly size = input<'normal' | 'small'>('normal');
  /** Ventile, die zur Hilfe pulsieren. */
  readonly hint = input<Fingering>('');
  readonly valueChange = output<Fingering>();

  protected readonly numbers = [1, 2, 3];
  protected readonly pressed = computed(() => new Set(this.value().split('').map(Number)));

  protected toggle(v: number): void {
    if (!this.interactive()) return;
    const next = new Set(this.pressed());
    if (next.has(v)) next.delete(v);
    else next.add(v);
    this.valueChange.emit(normalizeFingering(next));
  }
}
