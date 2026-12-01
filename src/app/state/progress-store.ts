import { Injectable, computed, effect, signal } from '@angular/core';
import { Fingering, presetById } from '../music/fingerings';
import { keyById } from '../music/keys';
import {
  Clef,
  DEFAULT_LIMITS,
  LEVELS,
  Note,
  PRO_STARS_PER_ANSWER,
  PRO_STARS_TO_UNLOCK,
  RangeLimits,
  positionIndex,
  starsToUnlock,
  stepBounds,
} from '../music/notes';

export interface NoteStats {
  right: number;
  wrong: number;
}

export interface Settings {
  playerName: string;
  instrumentId: string;
  customFingerings: Record<string, Fingering>;
  soundOn: boolean;
  speechOn: boolean;
  showNameInGripGame: boolean;
  unlockAll: boolean;
  roundLength: number;
  /** Tiefste und höchste Stelle im Spiel (Position-IDs, bezogen auf den Bassschlüssel). */
  rangeLow: string;
  rangeHigh: string;
}

export class LevelProgress {
  constructor(
    readonly stars: number,
    readonly proStars: number,
    readonly starsNeeded: number,
    readonly proStarsNeeded: number,
  ) {}

  get complete(): boolean {
    return this.stars >= this.starsNeeded && this.proStars >= this.proStarsNeeded;
  }

  get starsMissing(): number {
    return Math.max(0, this.starsNeeded - this.stars);
  }

  get proStarsMissing(): number {
    return Math.max(0, this.proStarsNeeded - this.proStars);
  }
}

interface ClefProgress {
  level: number;
  levelStars: Record<number, number>;
  /** Der Teil der Sterne einer Stufe, der aus dem Profi-Spiel stammt. */
  levelProStars: Record<number, number>;
  stats: Record<string, NoteStats>;
}

interface AppState {
  version: 1;
  clef: Clef;
  settings: Settings;
  totalStars: number;
  progress: Record<Clef, ClefProgress>;
}

const STORAGE_KEY = 'notenfreunde.v1';

function emptyProgress(): ClefProgress {
  return { level: 1, levelStars: {}, levelProStars: {}, stats: {} };
}

function initialState(): AppState {
  return {
    version: 1,
    clef: 'bass',
    settings: {
      playerName: '',
      instrumentId: 'bariton-b',
      customFingerings: {},
      soundOn: true,
      speechOn: true,
      showNameInGripGame: true,
      unlockAll: false,
      roundLength: 10,
      rangeLow: DEFAULT_LIMITS.low,
      rangeHigh: DEFAULT_LIMITS.high,
    },
    totalStars: 0,
    progress: { bass: emptyProgress(), treble: emptyProgress() },
  };
}

function load(): AppState {
  const fallback = initialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const stored = JSON.parse(raw) as Partial<AppState>;
    return {
      ...fallback,
      ...stored,
      settings: { ...fallback.settings, ...stored.settings },
      progress: {
        bass: { ...emptyProgress(), ...stored.progress?.bass },
        treble: { ...emptyProgress(), ...stored.progress?.treble },
      },
    };
  } catch {
    return fallback;
  }
}

/** Hält den gesamten Spielstand und speichert ihn bei jeder Änderung im localStorage. */
@Injectable({ providedIn: 'root' })
export class ProgressStore {
  private readonly state = signal<AppState>(load());

  readonly clef = computed(() => this.state().clef);
  readonly settings = computed(() => this.state().settings);
  readonly totalStars = computed(() => this.state().totalStars);
  readonly clefProgress = computed(() => this.state().progress[this.clef()]);
  readonly level = computed(() => this.clefProgress().level);
  readonly currentLevel = computed(() => LEVELS[Math.min(this.level(), LEVELS.length) - 1]);
  readonly levelKeys = computed(() => this.currentLevel().keyIds.map(keyById));
  readonly limits = computed<RangeLimits>(() => {
    const { rangeLow, rangeHigh } = this.settings();
    const valid = positionIndex(rangeLow) >= 0 && positionIndex(rangeLow) < positionIndex(rangeHigh);
    return valid ? { low: rangeLow, high: rangeHigh } : DEFAULT_LIMITS;
  });
  /** Höhe des Notensystems: tiefster und höchster Schritt im gewählten Schlüssel. */
  readonly stepBounds = computed(() => stepBounds(this.limits(), this.clef()));
  readonly fingerings = computed(() => ({
    ...presetById(this.settings().instrumentId).fingerings,
    ...this.settings().customFingerings,
  }));

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state()));
      } catch {
        // Ohne Speicher (z. B. privater Modus) läuft das Spiel trotzdem.
      }
    });
  }

  fingeringOf(n: Note): Fingering {
    return this.fingerings()[n.id] ?? '';
  }

  /** Wie weit das Kind in einer Stufe ist und was es für die nächste braucht. */
  levelProgress(level: number): LevelProgress {
    const p = this.clefProgress();
    return new LevelProgress(
      p.levelStars[level] ?? 0,
      p.levelProStars[level] ?? 0,
      starsToUnlock(level),
      PRO_STARS_TO_UNLOCK,
    );
  }

  isUnlocked(level: number): boolean {
    if (level === 1 || this.settings().unlockAll) {
      return true;
    }
    return this.levelProgress(level - 1).complete || this.highestPlayedLevel() >= level;
  }

  statsOf(n: Note): NoteStats {
    return this.clefProgress().stats[n.id] ?? { right: 0, wrong: 0 };
  }

  setClef(clef: Clef): void {
    this.state.update((s) => ({ ...s, clef }));
  }

  setLevel(level: number): void {
    if (this.isUnlocked(level)) {
      this.updateClefProgress((p) => ({ ...p, level }));
    }
  }

  updateSettings(patch: Partial<Settings>): void {
    this.state.update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }

  setCustomFingering(noteId: string, fingering: Fingering): void {
    const custom = { ...this.settings().customFingerings, [noteId]: fingering };
    this.updateSettings({ customFingerings: custom });
  }

  /**
   * Merkt sich das Ergebnis einer Aufgabe. Beim ersten Versuch gelöst gibt es einen Stern,
   * im Profi-Spiel zwei, die zusätzlich als Profi-Sterne zählen.
   * Liefert true, wenn dadurch eine neue Stufe frei wird.
   */
  recordAnswer(n: Note, correctFirstTry: boolean, pro: boolean): boolean {
    const level = this.level();
    const wasUnlocked = this.isUnlocked(level + 1);
    const before = this.statsOf(n);
    const stats: NoteStats = correctFirstTry
      ? { ...before, right: before.right + 1 }
      : { ...before, wrong: before.wrong + 1 };
    const stars = correctFirstTry ? (pro ? PRO_STARS_PER_ANSWER : 1) : 0;
    const proStars = pro ? stars : 0;
    this.updateClefProgress((p) => ({
      ...p,
      stats: { ...p.stats, [n.id]: stats },
      levelStars: { ...p.levelStars, [level]: (p.levelStars[level] ?? 0) + stars },
      levelProStars: { ...p.levelProStars, [level]: (p.levelProStars[level] ?? 0) + proStars },
    }));
    if (correctFirstTry) {
      this.state.update((s) => ({ ...s, totalStars: s.totalStars + stars }));
    }
    return level < LEVELS.length && !wasUnlocked && this.isUnlocked(level + 1);
  }

  resetProgress(): void {
    const settings = this.settings();
    this.state.set({ ...initialState(), settings });
  }

  private highestPlayedLevel(): number {
    const played = Object.keys(this.clefProgress().levelStars).map(Number);
    return Math.max(1, this.level(), ...played);
  }

  private updateClefProgress(fn: (p: ClefProgress) => ClefProgress): void {
    this.state.update((s) => ({
      ...s,
      progress: { ...s.progress, [s.clef]: fn(s.progress[s.clef]) },
    }));
  }
}
