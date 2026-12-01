import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sound } from '../audio/sound';
import { Speech } from '../audio/speech';
import { describeFingering } from '../music/fingerings';
import { KEYS, Key } from '../music/keys';
import { FULL_RANGE, Note, fullName, notesInKey, octaveHint, staffStep, writtenPitch } from '../music/notes';
import { ProgressStore } from '../state/progress-store';
import { Mascot } from '../ui/mascot';
import { Staff } from '../ui/staff';
import { Grip } from '../ui/grip';

@Component({
  selector: 'app-explore',
  imports: [RouterLink, Mascot, Staff, Grip],
  template: `
    <app-mascot text="Tippe auf eine Linie oder einen Zwischenraum!" />

    <div class="layout">
      <div class="card staff-card">
        <app-staff
          [clef]="store.clef()"
          [pitch]="written()"
          [keySignature]="key()"
          [stepBounds]="store.stepBounds()"
          [interactive]="true"
          (stepClick)="jumpToStep($event)"
        />
        <div class="arrows">
          <button type="button" class="btn round" (click)="move(-1)" [disabled]="index() === 0" aria-label="Tiefer">⬇</button>
          <button type="button" class="btn play" (click)="play()">🔊 Anhören</button>
          <button type="button" class="btn round" (click)="move(1)" [disabled]="index() === notes().length - 1" aria-label="Höher">⬆</button>
        </div>
      </div>

      <div class="card info">
        <div class="label">
          <div class="name">{{ name() }}</div>
          <div class="octave">{{ octave() }}</div>
        </div>
        <app-grip [value]="fingering()" />
        <div class="describe">{{ describe() }}</div>
      </div>
    </div>

    <div class="keys" role="group" aria-label="Tonart">
      @for (k of keys; track k.id) {
        <button type="button" class="key" [class.active]="k === key()" (click)="chooseKey(k)">
          {{ k.name }} <small>{{ k.signatureText }}</small>
        </button>
      }
    </div>

    <div class="chips">
      @for (n of notes(); track n.id; let i = $index) {
        <button type="button" class="chip" [class.active]="i === index()" (click)="select(i)">{{ nameOf(n) }}</button>
      }
    </div>

    <a routerLink="/" class="btn back">⬅ Zurück</a>
  `,
  styles: `
    app-mascot { display: block; margin-bottom: 12px; }
    .layout { display: grid; grid-template-columns: 3fr 2fr; gap: 16px; }
    .info { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; }
    .name { font-size: 5rem; font-weight: 700; line-height: 1; color: #2563eb; }
    .octave { color: #6b6253; margin-bottom: 8px; }
    .describe { font-size: 1.2rem; font-weight: 600; }
    .arrows { display: flex; justify-content: center; gap: 14px; margin-top: 8px; }
    .round { font-size: 1.8rem; width: 64px; height: 64px; padding: 0; border-radius: 50%; }
    .keys { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 10px; }
    .key { border: none; border-radius: 14px; padding: 6px 12px; font: 600 1.05rem var(--font); background: #eef6ff;
      color: #1d4ed8; cursor: pointer; display: flex; flex-direction: column; align-items: center; line-height: 1.15; }
    .key small { font-weight: 400; font-size: 0.8rem; font-family: 'Noto Music', var(--font); }
    .key.active { background: #1d4ed8; color: #fff; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
    .chip { border: none; border-radius: 999px; padding: 8px 14px; font: 600 1.1rem var(--font); background: #fff;
      box-shadow: 0 3px 0 #e5dcc5; cursor: pointer; min-width: 52px; }
    .chip.active { background: #2563eb; color: #fff; box-shadow: 0 3px 0 #1e3a8a; }
    .back { display: block; width: fit-content; margin: 0 auto; }
    @media (max-width: 720px) { .layout { grid-template-columns: 1fr; } }
    @media (max-width: 600px) {
      app-mascot { margin-bottom: 6px; }
      .layout { gap: 10px; }
      .info { flex-direction: row; flex-wrap: wrap; gap: 4px 14px; }
      .info { gap: 4px 10px; }
      .info .label { display: flex; flex-direction: column; align-items: center; max-width: 70px; text-align: center; }
      .name { font-size: 3rem; }
      .octave { margin-bottom: 0; font-size: 0.9rem; hyphens: auto; }
      .describe { width: 100%; font-size: 1.05rem; }
      .arrows { margin-top: 4px; }
      .round { width: 52px; height: 52px; font-size: 1.5rem; }
      .keys { margin: 10px 0 8px; gap: 6px; flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px; }
      .key { flex: none; font-size: 0.95rem; padding: 4px 10px; }
      .chips { gap: 6px; margin-bottom: 4px; flex-wrap: nowrap; overflow-x: auto; padding: 2px 2px 8px; }
      .chip { flex: none; }
      .back { display: none; }
      .chip { padding: 5px 10px; font-size: 1rem; min-width: 40px; }
    }
  `,
})
export class Explore {
  protected readonly store = inject(ProgressStore);
  private readonly sound = inject(Sound);
  private readonly speech = inject(Speech);

  protected readonly keys = KEYS;
  /** Startet in der Tonart der aktuellen Stufe. */
  protected readonly key = signal<Key>(this.store.levelKeys()[0]);
  protected readonly notes = computed(() => notesInKey(FULL_RANGE, this.key(), this.store.limits()));
  /** Startet beim c (bzw. c' im Violinschlüssel). */
  protected readonly index = signal(
    Math.max(0, this.notes().findIndex((n) => n.pitch.letter === 'C' && n.pitch.octave === 3)),
  );

  protected readonly current = computed(() => this.notes()[this.index()]);
  protected readonly written = computed(() => writtenPitch(this.current(), this.store.clef()));
  protected readonly name = computed(() => fullName(this.written()));
  protected readonly octave = computed(() => octaveHint(this.written()));
  protected readonly fingering = computed(() => this.store.fingeringOf(this.current()));
  protected readonly describe = computed(() => describeFingering(this.fingering(), this.store.instrument().kind));

  protected nameOf(n: Note): string {
    return fullName(writtenPitch(n, this.store.clef()));
  }

  protected select(i: number): void {
    this.index.set(i);
    this.play();
  }

  protected move(delta: number): void {
    const next = this.index() + delta;
    if (next >= 0 && next < this.notes().length) {
      this.select(next);
    }
  }

  protected jumpToStep(step: number): void {
    const i = this.notes().findIndex(
      (n) => staffStep(writtenPitch(n, this.store.clef()), this.store.clef()) === step,
    );
    if (i >= 0) {
      this.select(i);
    } else {
      this.speech.say('Diese Note spielen wir noch nicht.');
    }
  }

  /** Wechselt die Tonart und bleibt dabei auf derselben Linie bzw. demselben Zwischenraum. */
  protected chooseKey(key: Key): void {
    const { letter, octave } = this.current().pitch;
    this.key.set(key);
    const i = this.notes().findIndex((n) => n.pitch.letter === letter && n.pitch.octave === octave);
    this.index.set(i >= 0 ? i : Math.min(this.index(), this.notes().length - 1));
    this.speech.say(key.name);
  }

  protected play(): void {
    this.sound.playNote(this.store.soundingMidi(this.current()));
    this.speech.say(this.speech.spoken(this.name()));
  }
}
