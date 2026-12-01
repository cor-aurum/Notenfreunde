import { Component, computed, input, output } from '@angular/core';
import { Key } from '../music/keys';
import { Clef, Pitch, staffStep } from '../music/notes';

const STEP = 9; // halber Linienabstand in SVG-Einheiten
const BOTTOM_Y = 200; // y der untersten Notenlinie
const NOTE_X = 210;

export type StaffMood = 'neutral' | 'right' | 'wrong';

/** Fünf Notenlinien mit Schlüssel und (optional) einer Note. Klicks auf Linien/Zwischenräume werden gemeldet. */
@Component({
  selector: 'app-staff',
  template: `
    <svg [attr.viewBox]="viewBox()" role="img" [attr.aria-label]="ariaLabel()">
      @for (line of lines; track line) {
        <line x1="8" x2="332" [attr.y1]="line" [attr.y2]="line" class="line" />
      }
      <line x1="8" x2="8" [attr.y1]="yOf(8)" [attr.y2]="yOf(0)" class="bar" />
      <line x1="332" x2="332" [attr.y1]="yOf(8)" [attr.y2]="yOf(0)" class="bar" />

      @if (clef() === 'treble') {
        <text class="clef" x="16" [attr.y]="yOf(2) + 14" font-size="72">𝄞</text>
      } @else {
        <text class="clef" x="16" [attr.y]="yOf(6) + 42" font-size="72">𝄢</text>
      }

      @if (keySignature(); as key) {
        @for (step of key.signatureSteps(clef()); track $index) {
          <text
            class="accidental signature"
            [attr.x]="84 + $index * 15"
            [attr.y]="yOf(step) + (key.accidental === -1 ? 5 : 10)"
            font-size="46"
          >{{ key.accidental === -1 ? '♭' : '♯' }}</text>
        }
      }

      @if (interactive()) {
        @for (s of clickSteps(); track s) {
          <rect
            class="hit"
            x="90"
            [attr.y]="yOf(s) - step / 2"
            width="240"
            [attr.height]="step"
            (pointerdown)="stepClick.emit(s)"
          />
        }
      }

      @if (noteStep(); as s) {
        <g class="note" [class.right]="mood() === 'right'" [class.wrong]="mood() === 'wrong'">
          @for (l of ledgerLines(); track l) {
            <line [attr.x1]="noteX - 22" [attr.x2]="noteX + 22" [attr.y1]="yOf(l)" [attr.y2]="yOf(l)" class="ledger" />
          }
          @if (accidentalSign(); as sign) {
            <text class="accidental" [attr.x]="noteX - 40" [attr.y]="yOf(s.value) + sign.offset" font-size="52">
              {{ sign.glyph }}
            </text>
          }
          <ellipse
            [attr.cx]="noteX"
            [attr.cy]="yOf(s.value)"
            rx="11.5"
            ry="8.2"
            [attr.transform]="'rotate(-22 ' + noteX + ' ' + yOf(s.value) + ')'"
            class="head"
          />
          @if (s.value < 4) {
            <line [attr.x1]="noteX + 10.5" [attr.x2]="noteX + 10.5" [attr.y1]="yOf(s.value) - 3" [attr.y2]="yOf(s.value) - 64" class="stem" />
          } @else {
            <line [attr.x1]="noteX - 10.5" [attr.x2]="noteX - 10.5" [attr.y1]="yOf(s.value) + 3" [attr.y2]="yOf(s.value) + 64" class="stem" />
          }
        </g>
      }
    </svg>
  `,
  styles: `
    :host { display: block; }
    svg { width: 100%; height: auto; display: block; touch-action: manipulation; }
    .line, .ledger { stroke: var(--ink); stroke-width: 2; }
    .bar { stroke: var(--ink); stroke-width: 2.5; }
    .clef, .accidental { font-family: 'Noto Music', serif; fill: var(--ink); }
    .head { fill: var(--note-color, var(--ink)); }
    .stem { stroke: var(--note-color, var(--ink)); stroke-width: 2.4; }
    .note { transition: transform 0.2s; transform-origin: 210px 160px; }
    .note.right { --note-color: var(--good); animation: hop 0.5s ease; }
    .note.wrong { --note-color: var(--bad); animation: wobble 0.4s ease; }
    .hit { fill: transparent; cursor: pointer; }
    .hit:hover { fill: rgba(255, 200, 0, 0.18); }
    @keyframes hop { 40% { transform: translateY(-10px); } }
    @keyframes wobble { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  `,
})
export class Staff {
  readonly clef = input.required<Clef>();
  readonly pitch = input<Pitch | null>(null);
  readonly mood = input<StaffMood>('neutral');
  readonly interactive = input(false);
  /** Tiefster und höchster Schritt, der vorkommen kann; danach richtet sich die Höhe. */
  readonly stepBounds = input<[number, number]>([-1, 13]);
  /** Tonart, deren Vorzeichen nach dem Schlüssel stehen. */
  readonly keySignature = input<Key | null>(null);
  readonly stepClick = output<number>();

  protected readonly step = STEP;
  protected readonly noteX = NOTE_X;
  protected readonly lines = [0, 2, 4, 6, 8].map((s) => this.yOf(s));
  protected readonly clickSteps = computed(() => {
    const [low, high] = this.stepBounds();
    return Array.from({ length: high - low + 1 }, (_, i) => low + i);
  });

  /** Als Objekt verpackt, damit auch Schritt 0 im @if als „vorhanden“ gilt. */
  protected readonly noteStep = computed(() => {
    const p = this.pitch();
    return p ? { value: staffStep(p, this.clef()) } : null;
  });

  /** Versetzungszeichen nur, wenn die Note von der Tonart abweicht. */
  protected readonly accidentalSign = computed(() => {
    const p = this.pitch();
    if (!p) return null;
    const fromKey = this.keySignature()?.accidentalOf(p.letter) ?? 0;
    if (p.accidental === fromKey) return null;
    if (p.accidental === -1) return { glyph: '♭', offset: 6 };
    if (p.accidental === 1) return { glyph: '♯', offset: 12 };
    return { glyph: '♮', offset: 12 };
  });

  protected readonly ledgerLines = computed(() => {
    const s = this.noteStep()?.value;
    if (s === undefined) return [];
    const result: number[] = [];
    for (let l = -2; l >= s; l -= 2) result.push(l);
    for (let l = 10; l <= s; l += 2) result.push(l);
    return result;
  });

  /**
   * Nur so hoch wie nötig: Platz für Schlüssel und Notenlinien sowie für die höchste und
   * tiefste Note des Tonumfangs samt Hilfslinien.
   */
  protected readonly viewBox = computed(() => {
    const [low, high] = this.stepBounds();
    const top = Math.min(this.yOf(8) - 32, this.yOf(high) - 19);
    const bottom = Math.max(this.yOf(0) + 30, this.yOf(low) + 20);
    return `0 ${top} 340 ${bottom - top}`;
  });

  protected readonly ariaLabel = computed(() =>
    this.clef() === 'treble' ? 'Notensystem im Violinschlüssel' : 'Notensystem im Bassschlüssel',
  );

  protected yOf(step: number): number {
    return BOTTOM_Y - step * STEP;
  }
}
