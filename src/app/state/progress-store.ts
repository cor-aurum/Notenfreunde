import { Injectable, computed, effect, signal } from '@angular/core';
import { CLEFS, DEFAULT_CLEFS } from '../music/clefs';
import { Fingering, presetById } from '../music/fingerings';
import { keyById } from '../music/keys';
import {
  Clef,
  DEFAULT_LIMITS,
  LEVELS,
  Note,
  PRO_STARS_PER_ANSWER,
  RangeLimits,
  midi,
  positionIndex,
  proStarsToUnlock,
  starsToUnlock,
  stepBounds,
} from '../music/notes';
import { STICKERS, StickerGoal, stickersFor } from './stickers';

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
  /** Schlüssel, die das Kind auswählen kann; mindestens einer. */
  enabledClefs: Clef[];
  /** false, bis der Willkommensbildschirm einmal durchlaufen wurde. */
  onboarded: boolean;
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

/** Ein Kind mit eigenen Einstellungen, Sternen und Fortschritt. */
export interface Profile {
  id: string;
  avatar: string;
  clef: Clef;
  settings: Settings;
  totalStars: number;
  /** Der Teil von totalStars, der aus dem Profi-Spiel stammt. */
  totalProStars: number;
  /** Verdiente Sticker; einmal verdient, bleiben sie, auch wenn sich die Regeln ändern. */
  earnedStickers: number;
  progress: Record<Clef, ClefProgress>;
}

interface RootState {
  activeId: string;
  profiles: Profile[];
}

/** Inhalt einer exportierten Spielstand-Datei. */
interface ExportFile {
  app: 'notenfreunde';
  version: 2;
  exportedAt: string;
  profiles: Profile[];
}

/** Was ein Import ändern würde; erst apply() übernimmt es. */
export class ImportPlan {
  constructor(
    readonly added: Profile[],
    /** Bisheriges Kind und das, was es ersetzt. */
    readonly replaced: { before: Profile; after: Profile }[],
    private readonly apply_: () => void,
  ) {}

  apply(): void {
    this.apply_();
  }
}

export const AVATARS = ['🦊', '🐻', '🐸', '🐧', '🦁', '🐼', '🦄', '🐯', '🐨', '🐙', '🦉', '🐢'];

const STORAGE_KEY = 'notenfreunde.v2';
const LEGACY_STORAGE_KEY = 'notenfreunde.v1';

function emptyProgress(): ClefProgress {
  return { level: 1, levelStars: {}, levelProStars: {}, stats: {} };
}

function defaultSettings(): Settings {
  return {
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
    enabledClefs: [...DEFAULT_CLEFS],
    onboarded: false,
  };
}

function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function newProfile(avatar: string, settings: Partial<Settings> = {}): Profile {
  return {
    id: newId(),
    avatar,
    clef: 'bass',
    settings: { ...defaultSettings(), ...settings },
    totalStars: 0,
    totalProStars: 0,
    earnedStickers: 0,
    progress: { bass: emptyProgress(), treble: emptyProgress(), tenor: emptyProgress(), alto: emptyProgress() },
  };
}

/**
 * Ergänzt fehlende Felder eines gespeicherten oder importierten Profils. Wer schon gespielt hat,
 * bekommt den Willkommensbildschirm nicht nachträglich.
 */
function completeProfile(stored: Partial<Profile>, fallbackAvatar: string): Profile {
  const base = newProfile(fallbackAvatar);
  const progress = Object.fromEntries(
    CLEFS.map((c) => [c.id, { ...emptyProgress(), ...stored.progress?.[c.id] }]),
  ) as Record<Clef, ClefProgress>;
  const totalStars = stored.totalStars ?? 0;
  // Ältere Spielstände kannten die Profi-Sterne nur je Stufe.
  const totalProStars =
    stored.totalProStars ??
    Object.values(progress)
      .flatMap((p) => Object.values(p.levelProStars))
      .reduce((a, b) => a + b, 0);
  return {
    ...base,
    ...stored,
    id: stored.id ?? base.id,
    avatar: stored.avatar ?? fallbackAvatar,
    settings: { ...base.settings, onboarded: true, ...stored.settings },
    totalStars,
    totalProStars,
    // Ältere Spielstände: ein Sticker je 10 Sterne, damals gab es 32.
    earnedStickers: stored.earnedStickers ?? Math.min(32, Math.floor(totalStars / 10)),
    progress,
  };
}

function initialRoot(): RootState {
  const profile = newProfile(AVATARS[0]);
  return { activeId: profile.id, profiles: [profile] };
}

function load(): RootState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as RootState;
      const profiles = stored.profiles.map((p, i) => completeProfile(p, AVATARS[i % AVATARS.length]));
      if (profiles.length > 0) {
        const activeId = profiles.some((p) => p.id === stored.activeId) ? stored.activeId : profiles[0].id;
        return { activeId, profiles };
      }
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const profile = completeProfile(JSON.parse(legacy) as Partial<Profile>, AVATARS[0]);
      return { activeId: profile.id, profiles: [profile] };
    }
  } catch {
    // Kaputter Speicher: neu anfangen.
  }
  return initialRoot();
}

/** Hält die Spielstände aller Kinder und speichert sie bei jeder Änderung im localStorage. */
@Injectable({ providedIn: 'root' })
export class ProgressStore {
  private readonly root = signal<RootState>(load());
  /**
   * Warum der Willkommensbildschirm gerade offen ist, falls man ihn abbrechen kann: für ein neu
   * angelegtes Kind oder weil die Eltern die Einrichtung erneut gestartet haben. Wird nicht gespeichert.
   */
  private readonly welcomeReason = signal<'new' | 'rerun' | null>(null);
  readonly welcomeForNewProfile = computed(() => this.welcomeReason() === 'new');
  readonly welcomeCancelable = computed(() => this.welcomeReason() !== null && !this.settings().onboarded);

  readonly profiles = computed(() => this.root().profiles);
  readonly activeProfile = computed(
    () => this.profiles().find((p) => p.id === this.root().activeId) ?? this.profiles()[0],
  );
  readonly settings = computed(() => this.activeProfile().settings);
  /** Eingeschaltete Schlüssel in fester Reihenfolge. */
  readonly enabledClefs = computed(() => {
    const enabled = CLEFS.filter((c) => this.settings().enabledClefs.includes(c.id));
    return enabled.length > 0 ? enabled : CLEFS.filter((c) => DEFAULT_CLEFS.includes(c.id));
  });
  /** Gewählter Schlüssel; ist er ausgeschaltet, der erste eingeschaltete. */
  readonly clef = computed<Clef>(() => {
    const chosen = this.activeProfile().clef;
    const enabled = this.enabledClefs();
    return enabled.some((c) => c.id === chosen) ? chosen : enabled[0].id;
  });
  readonly instrument = computed(() => presetById(this.settings().instrumentId));
  readonly totalStars = computed(() => this.activeProfile().totalStars);
  readonly totalProStars = computed(() => this.activeProfile().totalProStars);
  readonly stickers = computed(() => this.activeProfile().earnedStickers);
  /** Ziel für den nächsten Sticker; undefined, wenn das Album voll ist. */
  readonly nextStickerGoal = computed(() =>
    this.stickers() < STICKERS.length ? StickerGoal.forSticker(this.stickers() + 1) : undefined,
  );
  readonly clefProgress = computed(() => this.activeProfile().progress[this.clef()]);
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
    ...this.instrument().fingerings,
    ...this.settings().customFingerings,
  }));

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.root()));
      } catch {
        // Ohne Speicher (z. B. privater Modus) läuft das Spiel trotzdem.
      }
    });
  }

  /** MIDI-Ton, wie ihn das gewählte Instrument klingen lässt (Trompete eine Oktave höher). */
  soundingMidi(n: Note): number {
    return midi(n.pitch) + 12 * this.instrument().soundOctave;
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
      proStarsToUnlock(level),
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
    this.update((p) => ({ ...p, clef }));
  }

  setLevel(level: number): void {
    if (this.isUnlocked(level)) {
      this.updateClefProgress((p) => ({ ...p, level }));
    }
  }

  setClefEnabled(clef: Clef, enabled: boolean): void {
    const current = this.settings().enabledClefs;
    const next = enabled ? [...new Set([...current, clef])] : current.filter((c) => c !== clef);
    if (next.length > 0) {
      this.updateSettings({ enabledClefs: next });
    }
  }

  updateSettings(patch: Partial<Settings>): void {
    if (patch.onboarded) this.welcomeReason.set(null);
    this.update((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  }

  setAvatar(avatar: string): void {
    this.update((p) => ({ ...p, avatar }));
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
    this.addStars(stars, proStars);
    return level < LEVELS.length && !wasUnlocked && this.isUnlocked(level + 1);
  }

  /** Sterne außerhalb der Stufen (z. B. für ein gelöstes Lied); sie zählen nur fürs Stickeralbum. */
  addBonusStars(count: number): void {
    this.addStars(count, 0);
  }

  /** Löscht Sterne und Fortschritt des aktiven Kinds; Name und Einstellungen bleiben. */
  resetProgress(): void {
    this.update((p) => ({ ...newProfile(p.avatar, p.settings), id: p.id }));
  }

  switchProfile(id: string): void {
    if (this.profiles().some((p) => p.id === id)) {
      this.root.update((r) => ({ ...r, activeId: id }));
    }
  }

  /**
   * Legt ein neues Kind an und macht es aktiv. Instrument und Schlüssel des bisherigen Kinds dienen
   * als Vorschlag für den Willkommensbildschirm.
   */
  addProfile(): void {
    const { instrumentId, enabledClefs, soundOn, speechOn } = this.settings();
    const used = new Set(this.profiles().map((p) => p.avatar));
    const avatar = AVATARS.find((a) => !used.has(a)) ?? AVATARS[this.profiles().length % AVATARS.length];
    const profile = newProfile(avatar, { instrumentId, enabledClefs, soundOn, speechOn });
    this.root.update((r) => ({ activeId: profile.id, profiles: [...r.profiles, profile] }));
    this.welcomeReason.set('new');
  }

  /** Öffnet die Einrichtung des aktiven Kinds erneut. */
  restartWelcome(): void {
    this.updateSettings({ onboarded: false });
    this.welcomeReason.set('rerun');
  }

  /** Entfernt ein Kind samt Spielstand. Das letzte Kind bleibt immer erhalten. */
  removeProfile(id: string): void {
    this.root.update((r) => {
      const profiles = r.profiles.filter((p) => p.id !== id);
      if (profiles.length === 0) return r;
      const activeId = profiles.some((p) => p.id === r.activeId) ? r.activeId : profiles[0].id;
      return { activeId, profiles };
    });
  }

  /**
   * Bricht den Willkommensbildschirm ab: Ein neu angelegtes Kind wird wieder entfernt, bei erneuter
   * Einrichtung bleibt alles wie vorher.
   */
  cancelWelcome(): void {
    if (!this.welcomeCancelable()) return;
    if (this.welcomeReason() === 'new') {
      const id = this.activeProfile().id;
      const others = this.profiles().filter((p) => p.id !== id);
      this.root.set({ activeId: others.find((p) => p.settings.onboarded)?.id ?? others[0].id, profiles: others });
    } else {
      this.updateSettings({ onboarded: true });
    }
    this.welcomeReason.set(null);
  }

  /** Alle Kinder als JSON zum Speichern in einer Datei. */
  exportJson(): string {
    const file: ExportFile = {
      app: 'notenfreunde',
      version: 2,
      exportedAt: new Date().toISOString(),
      profiles: this.profiles(),
    };
    return JSON.stringify(file, null, 2);
  }

  /**
   * Liest eine Spielstand-Datei. Kinder mit gleicher ID oder gleichem Namen werden ersetzt, die
   * übrigen hinzugefügt. Ein noch nicht eingerichtetes Kind ohne Sterne entfällt dabei.
   * @throws Error, wenn die Datei kein Spielstand von Notenfreunde ist.
   */
  planImport(json: string): ImportPlan {
    const imported = this.parseExport(json);
    const added: Profile[] = [];
    const replaced: { before: Profile; after: Profile }[] = [];
    let profiles = this.profiles().filter((p) => p.settings.onboarded || p.totalStars > 0);
    for (const profile of imported) {
      const existing = profiles.find((p) => p.id === profile.id || sameName(p, profile));
      if (existing) {
        replaced.push({ before: existing, after: profile });
        profiles = profiles.map((p) => (p === existing ? profile : p));
      } else {
        added.push(profile);
        profiles = [...profiles, profile];
      }
    }
    const activeId = profiles.some((p) => p.id === this.root().activeId)
      ? this.root().activeId
      : imported[0].id;
    return new ImportPlan(added, replaced, () => this.root.set({ activeId, profiles }));
  }

  private parseExport(json: string): Profile[] {
    let file: Partial<ExportFile>;
    try {
      file = JSON.parse(json) as Partial<ExportFile>;
    } catch {
      throw new Error('Die Datei ist kein gültiger Spielstand.');
    }
    if (file.app !== 'notenfreunde' || !Array.isArray(file.profiles) || file.profiles.length === 0) {
      throw new Error('Die Datei ist kein Spielstand von Notenfreunde.');
    }
    return file.profiles.map((p, i) => completeProfile(p, AVATARS[i % AVATARS.length]));
  }

  private addStars(stars: number, proStars: number): void {
    if (stars === 0) return;
    this.update((p) => {
      const totalStars = p.totalStars + stars;
      const totalProStars = p.totalProStars + proStars;
      const earnedStickers = Math.max(p.earnedStickers, stickersFor(totalStars, totalProStars));
      return { ...p, totalStars, totalProStars, earnedStickers };
    });
  }

  private highestPlayedLevel(): number {
    const played = Object.keys(this.clefProgress().levelStars).map(Number);
    return Math.max(1, this.level(), ...played);
  }

  private update(fn: (p: Profile) => Profile): void {
    const id = this.activeProfile().id;
    this.root.update((r) => ({ ...r, profiles: r.profiles.map((p) => (p.id === id ? fn(p) : p)) }));
  }

  private updateClefProgress(fn: (p: ClefProgress) => ClefProgress): void {
    const clef = this.clef();
    this.update((p) => ({ ...p, progress: { ...p.progress, [clef]: fn(p.progress[clef]) } }));
  }
}

function sameName(a: Profile, b: Profile): boolean {
  const name = (p: Profile) => p.settings.playerName.trim().toLowerCase();
  return name(a) !== '' && name(a) === name(b);
}
