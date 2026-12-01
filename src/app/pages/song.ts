import { Component, ElementRef, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sound } from '../audio/sound';
import { Speech } from '../audio/speech';
import { describeFingering } from '../music/fingerings';
import { Key, keyById } from '../music/keys';
import { baseName, fullName, writtenPitch } from '../music/notes';
import { SONG_KEY_IDS, songById, songKeys, songNotes } from '../music/songs';
import { ProgressStore } from '../state/progress-store';
import { ConfettiService } from '../ui/confetti';
import { Grip } from '../ui/grip';
import { Mascot, MascotMood } from '../ui/mascot';
import { Sheet } from '../ui/sheet';

/** Dauer eines Viertelschlags beim Vorspielen in Sekunden. */
const BEAT_SECONDS = 0.55;
const NARROW = '(max-width: 600px)';
/** Handy oder Tablet: Bildschirm soll beim Üben mit offener Notenseite nicht ausgehen. */
const MOBILE = '(max-width: 600px), (pointer: coarse)';

type Mode = 'look' | 'play' | 'riddle' | 'done';

@Component({
  selector: 'app-song',
  imports: [RouterLink, Mascot, Sheet, Grip],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    @if (song(); as s) {
      <div class="top">
        <app-mascot [text]="text()" [mood]="mood()" />
      </div>

      <h1><span>{{ s.emoji }}</span> {{ s.title }}</h1>

      <div class="tools">
        @if (mode() === 'play') {
          <button type="button" class="btn" (click)="stop()">⏹ Stopp</button>
        } @else {
          <button type="button" class="btn" (click)="play()">▶ Anhören</button>
        }
        <button type="button" class="btn toggle" [class.on]="showNames()" (click)="showNames.set(!showNames())">🔤 Namen</button>
        <button type="button" class="btn toggle" [class.on]="showGrips()" (click)="showGrips.set(!showGrips())">
          {{ isSlide() ? '↔ Zug' : '🎺 Griffe' }}
        </button>
        @if (mode() === 'riddle') {
          <button type="button" class="btn" (click)="look()">✖ Rätsel beenden</button>
        } @else {
          <button type="button" class="btn primary" (click)="startRiddle()">❓ Rätseln</button>
        }
      </div>

      <div class="keys" role="group" aria-label="Tonart">
        @for (k of keys(); track k.id) {
          <button type="button" class="key" [class.active]="k === key()" (click)="chooseKey(k)">{{ k.name }}</button>
        }
      </div>

      <div class="card sheet-card">
        <app-sheet
          [notes]="notes()"
          [beatsPerMeasure]="s.beatsPerMeasure"
          [pickup]="s.pickup ?? 0"
          [clef]="store.clef()"
          [keySignature]="key()"
          [measuresPerLine]="measuresPerLine()"
          [highlight]="current()"
          [showNames]="showNames() && mode() !== 'riddle'"
          [showGrips]="showGrips()"
          [gripKind]="store.instrument().kind"
          [grips]="grips()"
          (noteClick)="tapNote($event)"
        />
      </div>

      @if (mode() === 'riddle') {
        <div class="answers">
          @for (a of answers(); track a) {
            <button type="button" class="answer" [class.wrong]="wrongPicks().includes(a)" [disabled]="wrongPicks().includes(a)" (click)="answer(a)">
              {{ a }}
            </button>
          }
        </div>
      } @else if (selected(); as sel) {
        <div class="card info">
          <div class="name">{{ sel.name }}</div>
          <app-grip [value]="sel.grip" size="small" />
          <div class="describe">{{ sel.describe }}</div>
        </div>
      }

      <a routerLink="/lieder" class="btn back">⬅ Alle Lieder</a>
    } @else {
      <p>Dieses Lied gibt es nicht.</p>
      <a routerLink="/lieder" class="btn">⬅ Alle Lieder</a>
    }
  `,
  styles: `
    .top { margin-bottom: 6px; }
    h1 { display: flex; align-items: center; gap: 10px; }
    .tools { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
    .toggle.on { background: #dbeafe; box-shadow: 0 5px 0 #93c5fd; }
    .keys { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
    .key { border: none; border-radius: 12px; padding: 5px 11px; font: 600 0.95rem var(--font); background: #eef6ff;
      color: #1d4ed8; cursor: pointer; }
    .key.active { background: #1d4ed8; color: #fff; }
    .sheet-card { padding: 10px 8px; }
    .answers { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; margin-bottom: 14px;
      position: sticky; bottom: 0; z-index: 5; padding: 10px; border-radius: 20px 20px 0 0;
      background: rgba(255, 247, 224, 0.95); box-shadow: 0 -6px 16px rgba(122, 90, 30, 0.12); }
    .answer { border: none; border-radius: 16px; padding: 12px 0; font: 700 1.6rem var(--font); color: #fff; cursor: pointer;
      background: #3a86ff; box-shadow: 0 5px 0 #1d4ed8; }
    .answer:nth-child(odd) { background: #8338ec; box-shadow: 0 5px 0 #5b21b6; }
    .answer.wrong { opacity: 0.3; }
    .info { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
    .info .name { font-size: 2.4rem; font-weight: 700; color: #2563eb; min-width: 3rem; text-align: center; }
    .info app-grip { flex: 0 1 260px; }
    .describe { font-weight: 600; }
    .back { display: block; width: fit-content; margin: 10px auto 0; }
    @media (max-width: 600px) {
      h1 { font-size: 1.3rem; margin: 4px 0 8px; }
      .tools { gap: 6px; }
      .tools .btn { padding: 7px 10px; font-size: 0.95rem; }
      .keys { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px; }
      .key { flex: none; font-size: 0.85rem; }
      .answers { grid-template-columns: repeat(4, 1fr); gap: 6px; }
      .answer { font-size: 1.4rem; padding: 8px 0; }
      .info .name { font-size: 1.8rem; }
    }
  `,
})
export class SongPage implements OnDestroy {
  readonly id = input.required<string>();

  protected readonly store = inject(ProgressStore);
  private readonly sound = inject(Sound);
  private readonly speech = inject(Speech);
  private readonly confetti = inject(ConfettiService);

  protected readonly song = computed(() => songById(this.id()));
  /** Nur Tonarten, in denen alle Töne des Lieds spielbar sind. */
  protected readonly keys = computed(() => {
    const s = this.song();
    return s ? songKeys(s, SONG_KEY_IDS.map(keyById)) : [];
  });
  private readonly chosenKey = signal<Key>(keyById('Bb'));
  protected readonly key = computed(() => {
    const available = this.keys();
    return available.includes(this.chosenKey()) ? this.chosenKey() : (available[0] ?? this.chosenKey());
  });
  protected readonly notes = computed(() => {
    const s = this.song();
    return s ? songNotes(s, this.key()) : [];
  });
  protected readonly grips = computed(() => this.notes().map((n) => (n.note ? this.store.fingeringOf(n.note) : '')));
  protected readonly isSlide = computed(() => this.store.instrument().kind === 'slide');

  protected readonly mode = signal<Mode>('look');
  protected readonly current = signal(-1);
  protected readonly showNames = signal(false);
  protected readonly showGrips = signal(false);
  protected readonly wrongPicks = signal<string[]>([]);
  protected readonly mood = signal<MascotMood>('happy');
  protected readonly text = signal('Tippe auf eine Note, hör dir das Lied an oder rätsle mit!');
  /** Tonnamen der Tonart, ergänzt um Töne mit Versetzungszeichen aus dem Lied (z. B. Fis). */
  protected readonly answers = computed(() => {
    const names = this.key().scaleNames();
    const sung = this.notes().flatMap((n) => (n.note ? [baseName(n.note.pitch)] : []));
    const extras = [...new Set(sung)].filter((n) => !names.includes(n));
    for (const extra of extras) {
      const sameLetter = names.findIndex((a) => a.charAt(0) === extra.charAt(0));
      names.splice(sameLetter + 1, 0, extra);
    }
    return names;
  });
  protected readonly measuresPerLine = signal(this.narrow() ? 2 : 4);

  /** Infos zur angetippten Note (außerhalb des Rätsels). */
  protected readonly selected = computed(() => {
    const n = this.notes()[this.current()];
    if (!n?.note || this.mode() !== 'look') return null;
    const grip = this.store.fingeringOf(n.note);
    return {
      name: fullName(writtenPitch(n.note, this.store.clef())),
      grip,
      describe: describeFingering(grip, this.store.instrument().kind),
    };
  });

  private timer?: ReturnType<typeof setTimeout>;
  private mistakes = 0;
  private wakeLock?: WakeLockSentinel;
  private destroyed = false;
  /** Der Browser gibt den Wake Lock frei, wenn die Seite in den Hintergrund geht; danach neu holen. */
  private readonly onVisibility = () => {
    if (document.visibilityState === 'visible') void this.keepScreenOn();
  };
  private readonly media = typeof matchMedia === 'undefined' ? null : matchMedia(NARROW);
  private readonly onMedia = () => this.measuresPerLine.set(this.narrow() ? 2 : 4);

  constructor() {
    this.media?.addEventListener('change', this.onMedia);
    void this.keepScreenOn();
    document.addEventListener('visibilitychange', this.onVisibility);
    // Beim Rätseln und Vorspielen die aktuelle Note im Blick behalten.
    const host = inject(ElementRef<HTMLElement>);
    effect(() => {
      if (this.current() < 0 || this.mode() === 'look') return;
      queueMicrotask(() =>
        host.nativeElement.querySelector('.note.current')?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
      );
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.media?.removeEventListener('change', this.onMedia);
    this.destroyed = true;
    document.removeEventListener('visibilitychange', this.onVisibility);
    void this.wakeLock?.release();
    this.wakeLock = undefined;
  }

  /** Hält am Handy den Bildschirm an, solange die Notenseite offen ist (wo der Browser es kann). */
  private async keepScreenOn(): Promise<void> {
    const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
    if (!supported || !matchMedia(MOBILE).matches || document.visibilityState !== 'visible') return;
    if (this.wakeLock && !this.wakeLock.released) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (this.destroyed) {
        void lock.release();
      } else {
        this.wakeLock = lock;
      }
    } catch {
      // Abgelehnt (z. B. Energiesparmodus): Die Seite funktioniert trotzdem.
    }
  }

  protected chooseKey(key: Key): void {
    this.stop();
    this.chosenKey.set(key);
    if (this.mode() === 'riddle') this.startRiddle();
  }

  protected tapNote(index: number): void {
    const n = this.notes()[index];
    if (this.mode() === 'riddle' || !n.note) return;
    this.stop();
    this.current.set(index);
    this.sound.playNote(this.store.soundingMidi(n.note), 0.8);
    this.speech.say(this.speech.spoken(baseName(n.note.pitch)));
  }

  protected play(): void {
    this.stop();
    this.mode.set('play');
    this.say('Hör gut zu und lies mit!', 'happy', false);
    this.playFrom(0);
  }

  protected stop(): void {
    clearTimeout(this.timer);
    if (this.mode() === 'play') {
      this.mode.set('look');
      this.current.set(-1);
    }
  }

  protected look(): void {
    this.stop();
    this.mode.set('look');
    this.current.set(-1);
    this.say('Tippe auf eine Note, hör dir das Lied an oder rätsle mit!', 'happy', false);
  }

  protected startRiddle(): void {
    clearTimeout(this.timer);
    this.mode.set('riddle');
    this.mistakes = 0;
    this.wrongPicks.set([]);
    this.current.set(this.nextNoteIndex(0));
    this.say('Wie heißt die blaue Note? Wir lesen das ganze Lied!', 'thinking');
  }

  protected answer(a: string): void {
    if (this.mode() !== 'riddle') return;
    const n = this.notes()[this.current()];
    if (n.note && a.toLowerCase() === baseName(n.note.pitch).toLowerCase()) {
      this.sound.playNote(this.store.soundingMidi(n.note), Math.min(1.2, n.beats * BEAT_SECONDS));
      this.wrongPicks.set([]);
      this.say('Richtig! Und die nächste blaue Note?', 'happy', false);
      const next = this.nextNoteIndex(this.current() + 1);
      if (next < 0) {
        this.finishRiddle();
      } else {
        this.current.set(next);
      }
    } else {
      this.mistakes++;
      this.wrongPicks.update((w) => [...w, a]);
      this.sound.oops();
      this.say(`Fast! Probier es nochmal.`, 'oops');
    }
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.mode() !== 'riddle') return;
    const answer = this.answers().find((a) => a.charAt(0).toUpperCase() === event.key.toUpperCase());
    if (answer) this.answer(answer);
  }

  private finishRiddle(): void {
    const stars = this.mistakes <= 2 ? 3 : 1;
    this.store.addBonusStars(stars);
    this.mode.set('done');
    this.current.set(-1);
    this.confetti.burst(50);
    this.sound.fanfare();
    this.say(`Super! Du hast das ganze Lied gelesen! ${stars} Sterne für dich!`, 'cheer');
  }

  private playFrom(index: number): void {
    const n = this.notes()[index];
    if (!n || this.mode() !== 'play') {
      this.mode.set('look');
      this.current.set(-1);
      return;
    }
    this.current.set(index);
    const seconds = n.beats * BEAT_SECONDS;
    if (n.note) this.sound.playNote(this.store.soundingMidi(n.note), seconds * 0.92);
    this.timer = setTimeout(() => this.playFrom(index + 1), seconds * 1000);
  }

  /** Nächste Note ab `from`; Pausen werden im Rätsel übersprungen. -1, wenn keine mehr kommt. */
  private nextNoteIndex(from: number): number {
    return this.notes().findIndex((n, i) => i >= from && n.note !== null);
  }

  private say(text: string, mood: MascotMood, speak = true): void {
    this.text.set(text);
    this.mood.set(mood);
    if (speak) this.speech.say(text);
  }

  private narrow(): boolean {
    return typeof matchMedia !== 'undefined' && matchMedia(NARROW).matches;
  }
}
