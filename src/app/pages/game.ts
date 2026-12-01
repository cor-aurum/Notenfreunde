import { Component, OnDestroy, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sound } from '../audio/sound';
import { Speech } from '../audio/speech';
import { Fingering, describeFingering } from '../music/fingerings';
import { KEYS, Key } from '../music/keys';
import { Note, PRO_STARS_PER_ANSWER, baseName, fullName, notesInKey, writtenPitch } from '../music/notes';
import { ProgressStore } from '../state/progress-store';
import { ConfettiService } from '../ui/confetti';
import { Mascot, MascotMood } from '../ui/mascot';
import { Staff, StaffMood } from '../ui/staff';
import { Grip } from '../ui/grip';
import { STICKERS, stickersFor } from './stickers';

export type GameMode = 'name' | 'griff' | 'profi';
type Phase = 'name' | 'grip' | 'solved' | 'finished';

const PRAISE = ['Super!', 'Toll gemacht!', 'Klasse!', 'Spitze!', 'Wunderbar!', 'Juhu!', 'Richtig!', 'Prima!'];
const RETRY = ['Fast! Probier es nochmal.', 'Hoppla! Noch ein Versuch.', 'Knapp daneben!'];

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

@Component({
  selector: 'app-game',
  imports: [RouterLink, Mascot, Staff, Grip],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    @if (phase() !== 'finished') {
      <div class="top">
        <app-mascot [mood]="mood()" [text]="text()" (click)="speech.say(text())" />
        <div class="progress" [attr.aria-label]="'Aufgabe ' + (index() + 1) + ' von ' + roundLength()">
          @for (r of results(); track $index) {
            <span class="dot" [class.star]="r === true" [class.miss]="r === false">{{ r === true ? '⭐' : '' }}@if (r === true && starsPerAnswer() > 1) {<sup>×2</sup>}</span>
          }
        </div>
      </div>

      <div class="board">
        <div class="card staff-card">
          <div class="key-badge">{{ key().name }} · {{ key().signatureText }}</div>
          <app-staff
            [clef]="store.clef()"
            [pitch]="written()"
            [keySignature]="key()"
            [stepBounds]="store.stepBounds()"
            [mood]="staffMood()"
          />
          @if (showName()) {
            <div class="shown-name">{{ fullName() }}</div>
          }
        </div>

        <div class="card answer">
          @if (phase() === 'name' || (phase() === 'solved' && mode() === 'name')) {
            <div class="letters" [class.many]="answers().length > 4">
              @for (a of answers(); track a) {
                <button
                  type="button"
                  class="letter"
                  [class.wrong]="wrongPicks().includes(a)"
                  [class.right]="phase() === 'solved' && isRightName(a)"
                  [class.reveal]="revealName() && isRightName(a)"
                  [disabled]="phase() === 'solved' || wrongPicks().includes(a)"
                  (click)="answerName(a)"
                >
                  {{ a }}
                </button>
              }
            </div>
          } @else {
            <app-grip
              [value]="valves()"
              [interactive]="phase() === 'grip'"
              [hint]="revealGrip() ? fingering() : ''"
              (valueChange)="valves.set($event)"
            />
            @if (phase() === 'grip') {
              <button type="button" class="btn go" [disabled]="isSlide() && valves() === ''" (click)="submitGrip()">
                {{ goLabel() }}
              </button>
            } @else {
              <div class="describe">{{ describe() }}</div>
            }
          }
        </div>
      </div>
    } @else {
      <div class="card finish">
        <app-mascot mood="cheer" [text]="finishText()" style="--mascot-size: 130px" />
        <div class="big-stars">
          @for (s of roundStarList(); track $index) {
            <span [style.animation-delay.s]="$index * 0.12">⭐</span>
          }
        </div>
        @if (newSticker(); as sticker) {
          <div class="new-sticker">
            <span class="emoji">{{ sticker.emoji }}</span>
            <span>Neuer Sticker: <strong>{{ sticker.name }}</strong>!</span>
          </div>
        }
        @if (levelUnlocked()) {
          <div class="unlocked">🔓 Du hast eine neue Stufe freigeschaltet!</div>
        }
        <div class="actions">
          <button type="button" class="btn primary" (click)="startRound()">🔁 Nochmal spielen</button>
          <a routerLink="/" class="btn">🏠 Startseite</a>
        </div>
      </div>
    }
  `,
  styles: `
    .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
    app-mascot { cursor: pointer; }
    .progress { display: flex; gap: 6px; flex-wrap: wrap; }
    .dot { width: 30px; height: 30px; border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 3px #e5dcc5;
      display: grid; place-items: center; font-size: 1.1rem; }
    .dot.star { background: #fff4cc; box-shadow: inset 0 0 0 3px #ffd34d; animation: pop 0.4s ease; }
    .dot.miss { background: #f1ece0; }
    .dot { position: relative; }
    .dot sup { position: absolute; right: -8px; top: -8px; font-size: 0.7rem; font-weight: 700;
      background: #9333ea; color: #fff; border-radius: 999px; padding: 1px 4px; }
    .board { display: grid; grid-template-columns: 3fr 2fr; gap: 16px; align-items: stretch; }
    .staff-card { position: relative; }
    .key-badge { position: absolute; top: 10px; right: 14px; font-weight: 600; font-size: 0.95rem;
      background: #eef6ff; color: #1d4ed8; border-radius: 999px; padding: 3px 12px; }
    .shown-name { text-align: center; font-size: 2.2rem; font-weight: 700; color: #2563eb; }
    .answer { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; }
    .letters { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; width: 100%; }
    .letters.many { grid-template-columns: repeat(4, 1fr); }
    .letter { border: none; border-radius: 20px; padding: 16px 0; font: 700 2.4rem var(--font); cursor: pointer;
      color: #fff; background: #3a86ff; box-shadow: 0 6px 0 #1d4ed8; transition: transform 0.1s; }
    .letter:nth-child(7n+2) { background: #ff006e; box-shadow: 0 6px 0 #a3004a; }
    .letter:nth-child(7n+3) { background: #fb8500; box-shadow: 0 6px 0 #b35c00; }
    .letter:nth-child(7n+4) { background: #8338ec; box-shadow: 0 6px 0 #5b21b6; }
    .letter:nth-child(7n+5) { background: #06a77d; box-shadow: 0 6px 0 #047857; }
    .letter:nth-child(7n+6) { background: #e63946; box-shadow: 0 6px 0 #9f1d28; }
    .letter:nth-child(7n+7) { background: #0096c7; box-shadow: 0 6px 0 #0369a1; }
    .letter:active:not(:disabled) { transform: translateY(5px); box-shadow: 0 1px 0 rgba(0,0,0,0.3); }
    .letter.wrong { opacity: 0.3; animation: wobble 0.4s ease; }
    .letter.right { background: #16a34a !important; box-shadow: 0 6px 0 #166534 !important; animation: pop 0.4s ease; }
    .letter.reveal:not(.right) { animation: glow 0.9s infinite; }
    .letter:disabled { cursor: default; }
    .go { font-size: 1.4rem; padding: 14px 26px; background: #16a34a; color: #fff; box-shadow: 0 6px 0 #166534; }
    .describe { font-size: 1.2rem; font-weight: 600; }
    .finish { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 30px; }
    .big-stars { font-size: 2.6rem; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; min-height: 3rem; }
    .big-stars span { animation: pop 0.5s ease backwards; }
    .new-sticker { display: flex; align-items: center; gap: 14px; font-size: 1.3rem; background: #fff4cc;
      border-radius: 20px; padding: 12px 22px; }
    .new-sticker .emoji { font-size: 4rem; animation: spin 1s ease; }
    .unlocked { font-size: 1.3rem; font-weight: 700; color: #7c3aed; }
    .actions { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; }
    @keyframes pop { from { transform: scale(0.3); } 70% { transform: scale(1.25); } }
    @keyframes wobble { 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
    @keyframes glow { 50% { box-shadow: 0 6px 0 #1d4ed8, 0 0 0 10px rgba(255, 211, 77, 0.8); } }
    @keyframes spin { from { transform: rotate(-360deg) scale(0); } }
    @media (max-width: 720px) { .board { grid-template-columns: 1fr; } .letters.many { grid-template-columns: repeat(4, 1fr); } }
    @media (max-width: 600px) {
      .top { margin-bottom: 8px; gap: 8px; }
      .progress { gap: 4px; width: 100%; justify-content: center; }
      .dot { width: 22px; height: 22px; font-size: 0.8rem; box-shadow: inset 0 0 0 2px #e5dcc5; }
      .board { gap: 10px; }
      .shown-name { font-size: 1.6rem; line-height: 1.1; }
      .key-badge { top: 6px; right: 8px; font-size: 0.8rem; padding: 2px 9px; }
      .answer { gap: 10px; }
      .letters { gap: 8px; }
      .letter { padding: 10px 0; font-size: 1.9rem; border-radius: 16px; }
      .go { font-size: 1.15rem; padding: 10px 20px; }
      .finish { padding: 16px; gap: 10px; }
      .big-stars { font-size: 1.8rem; }
      .new-sticker .emoji { font-size: 2.8rem; }
    }
  `,
})
export class Game implements OnInit, OnDestroy {
  readonly mode = input.required<GameMode>();

  protected readonly store = inject(ProgressStore);
  protected readonly speech = inject(Speech);
  private readonly sound = inject(Sound);
  private readonly confetti = inject(ConfettiService);

  protected readonly index = signal(0);
  protected readonly current = signal<Note | null>(null);
  protected readonly phase = signal<Phase>('name');
  protected readonly results = signal<(boolean | null)[]>([]);
  protected readonly wrongPicks = signal<string[]>([]);
  protected readonly mistakes = signal(0);
  protected readonly valves = signal<Fingering>('');
  protected readonly mood = signal<MascotMood>('thinking');
  protected readonly text = signal('');
  protected readonly staffMood = signal<StaffMood>('neutral');
  protected readonly answers = signal<string[]>([]);
  protected readonly key = signal<Key>(KEYS[0]);
  protected readonly newSticker = signal<(typeof STICKERS)[number] | null>(null);
  protected readonly levelUnlocked = signal(false);

  protected readonly roundLength = computed(() => this.store.settings().roundLength);
  protected readonly written = computed(() => {
    const n = this.current();
    return n ? writtenPitch(n, this.store.clef()) : null;
  });
  protected readonly fullName = computed(() => (this.written() ? fullName(this.written()!) : ''));
  protected readonly rightName = computed(() => (this.written() ? baseName(this.written()!) : ''));
  protected readonly fingering = computed(() => {
    const n = this.current();
    return n ? this.store.fingeringOf(n) : '';
  });
  protected readonly describe = computed(() => describeFingering(this.fingering(), this.store.instrument().kind));
  protected readonly isSlide = computed(() => this.store.instrument().kind === 'slide');
  protected readonly goLabel = computed(() => {
    if (this.isSlide()) return this.valves() === '' ? 'Position wählen' : "Los geht's! 🎺";
    return this.valves() === '' ? 'Ohne Ventil blasen 🎺' : "Los geht's! 🎺";
  });
  protected readonly revealName = computed(() => this.mistakes() >= 2);
  protected readonly revealGrip = computed(() => this.phase() === 'grip' && this.mistakes() >= 2);
  protected readonly showName = computed(() => {
    const phase = this.phase();
    if (phase === 'solved') return true;
    return this.mode() === 'griff' && this.store.settings().showNameInGripGame;
  });
  /** Im Profi-Spiel zählt jede Aufgabe doppelt, so steigt man dort schneller auf. */
  protected readonly starsPerAnswer = computed(() => (this.mode() === 'profi' ? PRO_STARS_PER_ANSWER : 1));
  private readonly solvedFirstTry = computed(() => this.results().filter((r) => r === true).length);
  protected readonly roundStars = computed(() => this.solvedFirstTry() * this.starsPerAnswer());
  protected readonly roundStarList = computed(() => Array.from({ length: this.roundStars() }));
  protected readonly finishText = computed(() => {
    const solved = this.solvedFirstTry();
    const stars = this.roundStars();
    const all = this.roundLength();
    if (solved === all) return `Wahnsinn! Alles richtig: ${stars} Sterne!`;
    if (solved >= all * 0.7) return `Super! ${stars} Sterne!`;
    if (solved > 0) return `Gut gemacht! ${stars} Sterne. Weiter üben!`;
    return 'Üben macht den Meister! Nochmal?';
  });

  private lastNoteId = '';
  private timer?: ReturnType<typeof setTimeout>;
  private starsAtStart = 0;
  private questionStartedInPhase: Phase = 'name';

  ngOnInit(): void {
    this.startRound();
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  protected startRound(): void {
    clearTimeout(this.timer);
    this.starsAtStart = this.store.totalStars();
    this.results.set(Array.from({ length: this.roundLength() }, () => null));
    this.newSticker.set(null);
    this.levelUnlocked.set(false);
    this.index.set(0);
    this.nextQuestion(true);
  }

  protected isRightName(answer: string): boolean {
    return answer.toLowerCase() === this.rightName().toLowerCase();
  }

  protected answerName(answer: string): void {
    if (this.phase() !== 'name' || this.wrongPicks().includes(answer)) return;
    if (this.isRightName(answer)) {
      if (this.mode() === 'profi') {
        this.sound.success();
        this.phase.set('grip');
        this.say(this.isSlide() ? 'Richtig! Und welche Zugposition?' : 'Richtig! Und wie greifst du sie?', 'happy');
      } else {
        this.solve();
      }
    } else {
      this.wrongPicks.update((w) => [...w, answer]);
      this.miss(`Das ist ein ${this.speech.spoken(this.rightName())}. Tippe darauf!`);
    }
  }

  protected submitGrip(): void {
    if (this.phase() !== 'grip') return;
    if (this.valves() === this.fingering()) {
      this.solve();
    } else {
      this.miss(
        this.isSlide()
          ? 'Schau, die leuchtende Position! Zieh den Zug genau dorthin.'
          : 'Schau, die leuchtenden Ventile! Drück genau die.',
      );
    }
  }

  protected onKey(event: KeyboardEvent): void {
    const key = event.key.toUpperCase();
    if (this.phase() === 'name') {
      const answer = this.answers().find((a) => a.charAt(0).toUpperCase() === key);
      if (answer) this.answerName(answer);
    } else if (this.phase() === 'grip') {
      if (this.isSlide() && /^[1-7]$/.test(key)) {
        this.valves.set(key);
      } else if (!this.isSlide() && ['1', '2', '3'].includes(key)) {
        const set = new Set(this.valves().split(''));
        if (set.has(key)) set.delete(key);
        else set.add(key);
        this.valves.set([...set].sort().join(''));
      } else if (key === 'ENTER' || key === ' ') {
        event.preventDefault();
        this.submitGrip();
      }
    }
  }

  private nextQuestion(first = false): void {
    const keys = this.store.levelKeys();
    const key = pick(keys);
    const note = this.pickNote(notesInKey(this.store.currentLevel().range, key, this.store.limits()));
    this.lastNoteId = note.id;
    this.key.set(key);
    this.current.set(note);
    this.mistakes.set(0);
    this.wrongPicks.set([]);
    this.valves.set('');
    this.staffMood.set('neutral');
    // Die sieben Tonnamen der Tonart, z. B. C D Es F G A B in B-Dur.
    this.answers.set(key.scaleNames());
    this.questionStartedInPhase = this.mode() === 'griff' ? 'grip' : 'name';
    this.phase.set(this.questionStartedInPhase);
    const gripQuestion = this.isSlide() ? 'Welche Zugposition hat diese Note?' : 'Welchen Griff hat diese Note?';
    const question = this.questionStartedInPhase === 'grip' ? gripQuestion : 'Wie heißt diese Note?';
    const prompt = keys.length > 1 ? `${key.name}! ${question}` : question;
    this.text.set(prompt);
    this.mood.set('thinking');
    if (first) this.speech.say(`Wir spielen in ${key.name}. ${question}`);
  }

  private solve(): void {
    const note = this.current()!;
    const firstTry = this.mistakes() === 0;
    this.phase.set('solved');
    this.staffMood.set('right');
    if (this.store.recordAnswer(note, firstTry, this.mode() === 'profi')) {
      this.levelUnlocked.set(true);
    }
    this.results.update((r) => r.map((v, i) => (i === this.index() ? firstTry : v)));
    this.sound.playNote(this.store.soundingMidi(note));
    if (firstTry) {
      this.confetti.burst(14);
    }
    const praise = firstTry ? pick(PRAISE) : 'Geschafft!';
    this.say(`${praise} Das ist ${this.speech.spoken(this.rightName())}.`, 'cheer');
    this.timer = setTimeout(() => this.advance(), 1900);
  }

  private miss(revealText: string): void {
    this.mistakes.update((m) => m + 1);
    this.sound.oops();
    this.staffMood.set('wrong');
    setTimeout(() => this.staffMood() === 'wrong' && this.staffMood.set('neutral'), 450);
    this.say(this.mistakes() >= 2 ? revealText : pick(RETRY), 'oops');
  }

  private advance(): void {
    if (this.index() + 1 >= this.roundLength()) {
      this.finish();
    } else {
      this.index.update((i) => i + 1);
      this.nextQuestion();
    }
  }

  private finish(): void {
    this.phase.set('finished');
    const before = stickersFor(this.starsAtStart);
    const after = stickersFor(this.store.totalStars());
    this.newSticker.set(after > before ? STICKERS[after - 1] : null);
    this.sound.fanfare();
    this.confetti.burst(50);
    this.speech.say(this.finishText());
  }

  private say(text: string, mood: MascotMood): void {
    this.text.set(text);
    this.mood.set(mood);
    this.speech.say(text);
  }

  /** Noten mit vielen Fehlern kommen öfter dran, gut gekonnte seltener. */
  private pickNote(pool: Note[]): Note {
    const candidates = pool.length > 1 ? pool.filter((n) => n.id !== this.lastNoteId) : pool;
    const weights = candidates.map((n) => {
      const s = this.store.statsOf(n);
      return (1 + s.wrong * 1.5) / (1 + Math.min(s.right, 8) * 0.25);
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }
}
