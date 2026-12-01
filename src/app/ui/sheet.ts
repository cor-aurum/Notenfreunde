import { Component, computed, input, output } from '@angular/core';
import { Clef, clefInfo } from '../music/clefs';
import { Fingering, GripKind } from '../music/fingerings';
import { Key } from '../music/keys';
import { fullName, staffStep, writtenPitch } from '../music/notes';
import { SongNote, measures } from '../music/songs';

const STEP = 9; // halber Linienabstand, wie im einzelnen Notensystem
const BOTTOM_Y = 200;
/** Breite eines Takts in SVG-Einheiten; die Zeile wird so breit wie ihre Takte. */
const MEASURE_WIDTH = 190;
const STEM = 60;

interface DrawnNote {
  index: number;
  x: number;
  y: number;
  step: number;
  open: boolean;
  stem: 'up' | 'down' | null;
  /** Fähnchen: 1 bei Achteln, 2 bei Sechzehnteln. */
  flags: number;
  dotted: boolean;
  /** Pausenzeichen; leer bei Noten. */
  rest: string;
  /** Versetzungszeichen, wenn die Note von der Tonart abweicht. */
  accidental: string;
  ledgers: number[];
  name: string;
  grip: string;
}

interface Line {
  first: boolean;
  timeX: number;
  barXs: number[];
  notes: DrawnNote[];
}

/**
 * Platz, den eine Note bekommt. Wie im Notensatz üblich nicht proportional zur Dauer: Eine Halbe
 * braucht mehr Platz als eine Viertel, aber nicht doppelt so viel, und Achtel bleiben gut lesbar.
 */
function noteWeight(beats: number): number {
  return Math.sqrt(beats);
}

/** Pausenzeichen nach Dauer in Viertelschlägen (ohne Punkt). */
const REST_GLYPHS: Record<number, string> = { 4: '𝄻', 2: '𝄼', 1: '𝄽', 0.5: '𝄾', 0.25: '𝄿' };

function yOf(step: number): number {
  return BOTTOM_Y - step * STEP;
}

/** Ein ganzes Lied als Notenblatt: mehrere Zeilen mit Schlüssel, Vorzeichen, Takt und Noten. */
@Component({
  selector: 'app-sheet',
  template: `
    @for (line of lines(); track $index) {
      <svg [attr.viewBox]="viewBox()" class="line" role="img" [attr.aria-label]="'Notenzeile ' + ($index + 1)">
        @for (s of [0, 2, 4, 6, 8]; track s) {
          <line x1="4" [attr.x2]="lastBar(line)" [attr.y1]="y(s)" [attr.y2]="y(s)" class="staff" />
        }
        <line x1="4" x2="4" [attr.y1]="y(8)" [attr.y2]="y(0)" class="bar" />
        <text class="glyph" x="10" [attr.y]="y(info().glyphStep) + info().glyphOffset" [attr.font-size]="info().glyphSize">
          {{ info().glyph }}
        </text>
        @for (step of signature(); track $index) {
          <text class="glyph" [attr.x]="78 + $index * 13" [attr.y]="y(step) + (keySignature().accidental === -1 ? 5 : 10)" font-size="46">
            {{ keySignature().accidental === -1 ? '♭' : '♯' }}
          </text>
        }
        @if (line.first) {
          <text class="time" [attr.x]="line.timeX" [attr.y]="y(6) + 11">{{ beatsPerMeasure() }}</text>
          <text class="time" [attr.x]="line.timeX" [attr.y]="y(2) + 11">4</text>
        }
        @for (x of line.barXs; track $index; let last = $last) {
          <line [attr.x1]="x" [attr.x2]="x" [attr.y1]="y(8)" [attr.y2]="y(0)" class="bar" [class.final]="last && line === lines()[lines().length - 1]" />
        }

        @for (n of line.notes; track n.index) {
          <g class="note" [class.current]="n.index === highlight()" (pointerdown)="noteClick.emit(n.index)">
            <rect class="hit" [attr.x]="n.x - 13" [attr.y]="y(10)" width="26" [attr.height]="y(-2) - y(10)" rx="8" />
            @if (n.rest) {
              <text class="glyph rest" [attr.x]="n.x" [attr.y]="y(4) + 2" font-size="72">{{ n.rest }}</text>
              @if (n.dotted) {
                <circle [attr.cx]="n.x + 16" [attr.cy]="y(5)" r="2.8" class="dot" />
              }
            } @else {
            @for (l of n.ledgers; track l) {
              <line [attr.x1]="n.x - 18" [attr.x2]="n.x + 18" [attr.y1]="y(l)" [attr.y2]="y(l)" class="staff" />
            }
            @if (n.accidental) {
              <text class="glyph" [attr.x]="n.x - 30" [attr.y]="n.y + (n.accidental === '♭' ? 6 : 12)" font-size="44">
                {{ n.accidental }}
              </text>
            }
            <ellipse
              [attr.cx]="n.x"
              [attr.cy]="n.y"
              rx="11"
              ry="7.8"
              [attr.transform]="'rotate(-22 ' + n.x + ' ' + n.y + ')'"
              class="head"
              [class.open]="n.open"
            />
            @if (n.stem === 'up') {
              <line [attr.x1]="n.x + 10" [attr.x2]="n.x + 10" [attr.y1]="n.y - 2" [attr.y2]="n.y - stem" class="stem" />
              @for (f of flagList(n); track f) {
                <path [attr.d]="'M' + (n.x + 10) + ' ' + (n.y - stem + f * 10) + ' q 4 14 14 20 q 4 6 0 16'" class="flag" />
              }
            } @else if (n.stem === 'down') {
              <line [attr.x1]="n.x - 10" [attr.x2]="n.x - 10" [attr.y1]="n.y + 2" [attr.y2]="n.y + stem" class="stem" />
              @for (f of flagList(n); track f) {
                <path [attr.d]="'M' + (n.x - 10) + ' ' + (n.y + stem - f * 10) + ' q 4 -14 14 -20 q 4 -6 0 -16'" class="flag" />
              }
            }
            @if (n.dotted) {
              <circle [attr.cx]="n.x + 18" [attr.cy]="n.step % 2 === 0 ? n.y - STEP_HALF : n.y" r="2.8" class="dot" />
            }
            @if (showNames()) {
              <text class="label name" [attr.x]="n.x" [attr.y]="labelY()">{{ n.name }}</text>
            }
            @if (showGrips()) {
              <text class="label grip" [attr.x]="n.x" [attr.y]="labelY() + (showNames() ? 20 : 0)">{{ n.grip }}</text>
            }
            }
          </g>
        }
      </svg>
    }
  `,
  styles: `
    :host { display: block; }
    .line { width: 100%; height: auto; display: block; margin-bottom: 6px; touch-action: manipulation; }
    .staff { stroke: var(--ink); stroke-width: 1.8; }
    .bar { stroke: var(--ink); stroke-width: 2; }
    .bar.final { stroke-width: 5; }
    .glyph { font-family: 'Noto Music', serif; fill: var(--ink); }
    .time { font: 700 34px var(--font); fill: var(--ink); text-anchor: middle; }
    .head { fill: var(--ink); stroke: var(--ink); stroke-width: 2; }
    .head.open { fill: #fff; stroke-width: 3; }
    .stem, .flag { stroke: var(--ink); stroke-width: 2.4; fill: none; }
    .dot { fill: var(--ink); }
    .rest { text-anchor: middle; }
    .hit { fill: transparent; cursor: pointer; }
    .note.current .hit { fill: rgba(58, 134, 255, 0.16); }
    .note.current .head, .note.current .dot { fill: #2563eb; stroke: #2563eb; }
    .note.current .head.open { fill: #dbeafe; }
    .note.current .stem, .note.current .flag { stroke: #2563eb; }
    .label { font: 600 15px var(--font); text-anchor: middle; }
    .name { fill: #2563eb; }
    .grip { fill: #a16207; font-size: 13px; }
    .note.current .label { font-weight: 700; }
  `,
})
export class Sheet {
  readonly notes = input.required<SongNote[]>();
  readonly beatsPerMeasure = input.required<number>();
  /** Auftakt in Viertelschlägen (0 = keiner). */
  readonly pickup = input(0);
  readonly clef = input.required<Clef>();
  readonly keySignature = input.required<Key>();
  readonly measuresPerLine = input(4);
  readonly highlight = input(-1);
  readonly showNames = input(false);
  readonly showGrips = input(false);
  readonly gripKind = input<GripKind>('valves');
  /** Griff je Note in derselben Reihenfolge wie `notes`. */
  readonly grips = input<Fingering[]>([]);
  readonly noteClick = output<number>();

  protected readonly stem = STEM;
  protected readonly STEP_HALF = STEP / 2;
  protected readonly info = computed(() => clefInfo(this.clef()));
  protected readonly signature = computed(() => this.keySignature().signatureSteps(this.clef()));

  /** Notensystem-Schritt je Note; Pausen stehen auf der Mittellinie. */
  private readonly steps = computed(() =>
    this.notes().map((n) => (n.note ? staffStep(writtenPitch(n.note, this.clef()), this.clef()) : 4)),
  );

  /** Platz oben für hohe Noten, unten für tiefe Noten und die Beschriftung. */
  private readonly bounds = computed(() => {
    const steps = this.steps();
    const top = Math.min(yOf(8) - 34, yOf(Math.max(...steps)) - 16);
    const staffBottom = Math.max(yOf(0) + 26, yOf(Math.min(...steps)) + 14, yOf(4) + STEM + 4);
    return { top, staffBottom };
  });

  protected readonly labelY = computed(() => this.bounds().staffBottom + 16);

  protected readonly viewBox = computed(() => {
    const { top, staffBottom } = this.bounds();
    const labels = (this.showNames() ? 20 : 0) + (this.showGrips() ? 20 : 0);
    return `0 ${top} ${this.width()} ${staffBottom - top + labels + 4}`;
  });

  private readonly headerEnd = computed(() => 78 + this.signature().length * 13 + 8);
  private readonly width = computed(() => this.headerEnd() + 34 + this.measuresPerLine() * MEASURE_WIDTH + 6);

  protected readonly lines = computed<Line[]>(() => {
    const notes = this.notes();
    const all = measures(notes, this.beatsPerMeasure(), this.pickup());
    // Platz pro Zeile: so viel, wie die gewünschte Zahl Takte mit Vierteln braucht.
    const budget = this.measuresPerLine() * this.beatsPerMeasure();
    const headerEnd = this.headerEnd();
    const width = this.width();
    const result: Line[] = [];
    const lineBreaks = this.breakLines(all, budget);
    lineBreaks.forEach((lineMeasures, lineIndex) => {
      const first = lineIndex === 0;
      const last = lineIndex === lineBreaks.length - 1;
      const timeX = headerEnd + 14;
      const contentStart = first ? headerEnd + 34 : headerEnd + 6;
      // Takte mit vielen kurzen Noten bekommen mehr Platz. Die letzte Zeile wird nicht
      // auseinandergezogen, wenn sie nur halb gefüllt ist.
      const weights = lineMeasures.map((indices) => this.measureWeight(indices));
      const sum = weights.reduce((a, b) => a + b, 0);
      const totalWeight = last ? Math.max(sum, budget) : sum;
      const available = width - 6 - contentStart;
      const barXs: number[] = [];
      let mStart = contentStart;
      const drawn = lineMeasures.flatMap((indices, m) => {
        const measureWidth = (weights[m] / totalWeight) * available;
        const begin = mStart;
        mStart += measureWidth;
        barXs.push(mStart);
        let used = 0;
        return indices.map((i) => {
          const x = begin + 16 + (used / weights[m]) * (measureWidth - 24);
          used += noteWeight(notes[i].beats);
          return this.drawNote(i, x);
        });
      });
      result.push({ first, timeX, barXs, notes: drawn });
    });
    return result;
  });

  /** Packt Takte in Zeilen, bis der Platz einer Zeile verbraucht ist (mindestens ein Takt). */
  private breakLines(all: number[][], budget: number): number[][][] {
    const lines: number[][][] = [];
    let current: number[][] = [];
    let used = 0;
    for (const measure of all) {
      const weight = this.measureWeight(measure);
      if (current.length > 0 && used + weight > budget + 1e-6) {
        lines.push(current);
        current = [];
        used = 0;
      }
      current.push(measure);
      used += weight;
    }
    if (current.length > 0) lines.push(current);
    return lines;
  }

  protected y(step: number): number {
    return yOf(step);
  }

  private measureWeight(indices: number[]): number {
    return indices.reduce((sum, i) => sum + noteWeight(this.notes()[i].beats), 0);
  }

  protected lastBar(line: Line): number {
    return line.barXs[line.barXs.length - 1] ?? this.width() - 6;
  }

  protected flagList(n: DrawnNote): number[] {
    return Array.from({ length: n.flags }, (_, i) => i);
  }

  private drawNote(index: number, x: number): DrawnNote {
    const n = this.notes()[index];
    const step = this.steps()[index];
    const base = n.dotted ? n.beats / 1.5 : n.beats;
    const flags = base <= 0.25 ? 2 : base <= 0.5 ? 1 : 0;
    if (!n.note) {
      return {
        index, x, y: yOf(4), step: 4, open: false, stem: null, flags: 0, dotted: n.dotted,
        rest: REST_GLYPHS[base] ?? REST_GLYPHS[1], accidental: '', ledgers: [], name: '', grip: '',
      };
    }
    const ledgers: number[] = [];
    for (let l = -2; l >= step; l -= 2) ledgers.push(l);
    for (let l = 10; l <= step; l += 2) ledgers.push(l);
    return {
      index,
      x,
      y: yOf(step),
      step,
      open: base >= 2,
      stem: base >= 4 ? null : step < 4 ? 'up' : 'down',
      flags,
      dotted: n.dotted,
      rest: '',
      accidental: this.accidentalSign(n),
      ledgers,
      name: fullName(writtenPitch(n.note, this.clef())),
      grip: this.gripLabel(this.grips()[index] ?? ''),
    };
  }

  private accidentalSign(n: SongNote): string {
    if (!n.note) return '';
    const p = n.note.pitch;
    if (p.accidental === this.keySignature().accidentalOf(p.letter)) return '';
    return p.accidental === -1 ? '♭' : p.accidental === 1 ? '♯' : '♮';
  }

  private gripLabel(f: Fingering): string {
    if (this.gripKind() === 'slide') return f;
    return f === '' ? '0' : f.split('').join('·');
  }
}
