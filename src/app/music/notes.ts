import type { Key } from './keys';

export type Clef = 'bass' | 'treble';
export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Accidental = -1 | 0 | 1;

export const LETTERS: Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMITONES: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Unterste Notenlinie: G im Bassschlüssel, e' im Violinschlüssel. */
const BOTTOM_LINE: Record<Clef, number> = { bass: 2 * 7 + 4, treble: 4 * 7 + 2 };

export interface Pitch {
  letter: Letter;
  octave: number;
  accidental: Accidental;
}

/**
 * Eine Note im Lernumfang. `id` und `pitch` beziehen sich auf den Bassschlüssel (F bis f'),
 * also auf den Ton, den das Instrument spielt. Im Violinschlüssel steht dieselbe Note
 * eine Oktave höher (f bis f''), gegriffen und geklungen wird sie wie im Bassschlüssel.
 */
export interface Note {
  id: string;
  pitch: Pitch;
}

function note(id: string, letter: Letter, octave: number, accidental: Accidental): Note {
  return { id, pitch: { letter, octave, accidental } };
}

/** Chromatisch von E bis b', so geschrieben, wie die Töne in den Tonarten des Spiels vorkommen. */
export const NOTES: Note[] = [
  note('E2', 'E', 2, 0),
  note('F2', 'F', 2, 0),
  note('Fs2', 'F', 2, 1),
  note('G2', 'G', 2, 0),
  note('Ab2', 'A', 2, -1),
  note('A2', 'A', 2, 0),
  note('Bb2', 'B', 2, -1),
  note('B2', 'B', 2, 0),
  note('C3', 'C', 3, 0),
  note('Cs3', 'C', 3, 1),
  note('D3', 'D', 3, 0),
  note('Eb3', 'E', 3, -1),
  note('E3', 'E', 3, 0),
  note('F3', 'F', 3, 0),
  note('Fs3', 'F', 3, 1),
  note('G3', 'G', 3, 0),
  note('Ab3', 'A', 3, -1),
  note('A3', 'A', 3, 0),
  note('Bb3', 'B', 3, -1),
  note('B3', 'B', 3, 0),
  note('C4', 'C', 4, 0),
  note('Cs4', 'C', 4, 1),
  note('D4', 'D', 4, 0),
  note('Eb4', 'E', 4, -1),
  note('E4', 'E', 4, 0),
  note('F4', 'F', 4, 0),
  note('Fs4', 'F', 4, 1),
  note('G4', 'G', 4, 0),
  note('Ab4', 'A', 4, -1),
  note('A4', 'A', 4, 0),
  note('Bb4', 'B', 4, -1),
];

/**
 * Eine Linie bzw. ein Zwischenraum, beschrieben durch den Stammton im Bassschlüssel. Welcher Ton
 * dort klingt, legt erst die Tonart fest (z. B. h oder b). `range` sagt, ab welchem Notenumfang
 * der Stufen (1–4) die Stelle vorkommt.
 */
export interface Position {
  id: string;
  pitch: Pitch;
  range: number;
}

function position(letter: Letter, octave: number, range: number): Position {
  return { id: `${letter}${octave}`, pitch: { letter, octave, accidental: 0 }, range };
}

/** Alle Stellen, die man im Elternbereich als Tonumfang wählen kann, von tief nach hoch. */
export const POSITIONS: Position[] = [
  position('E', 2, 3),
  position('F', 2, 3),
  position('G', 2, 3),
  position('A', 2, 3),
  position('B', 2, 3),
  position('C', 3, 1),
  position('D', 3, 1),
  position('E', 3, 1),
  position('F', 3, 1),
  position('G', 3, 1),
  position('A', 3, 2),
  position('B', 3, 2),
  position('C', 4, 2),
  position('D', 4, 4),
  position('E', 4, 4),
  position('F', 4, 4),
  position('G', 4, 4),
  position('A', 4, 4),
  position('B', 4, 4),
];

/** Tiefste und höchste Stelle, die im Spiel vorkommt (IDs aus POSITIONS). */
export interface RangeLimits {
  low: string;
  high: string;
}

export const DEFAULT_LIMITS: RangeLimits = { low: 'F2', high: 'F4' };

/** Mindestens so viele Noten bleiben in einer Stufe, auch wenn der Tonumfang sie stark einschränkt. */
const MIN_NOTES_PER_LEVEL = 3;

export function positionIndex(id: string): number {
  return POSITIONS.findIndex((p) => p.id === id);
}

export function positionsWithin(limits: RangeLimits): Position[] {
  return POSITIONS.slice(positionIndex(limits.low), positionIndex(limits.high) + 1);
}

/** Name der Stelle im gewählten Schlüssel und in der Tonart, z. B. „F“ oder „b′“ (B-Dur). */
export function positionName(id: string, clef: Clef, key: Key): string {
  const p = key.apply(POSITIONS[positionIndex(id)].pitch);
  return fullName(clef === 'treble' ? { ...p, octave: p.octave + 1 } : p);
}

/** Schritte im Notensystem für die tiefste und höchste Stelle (für die Höhe des Notensystems). */
export function stepBounds(limits: RangeLimits, clef: Clef): [number, number] {
  const shift = clef === 'treble' ? 1 : 0;
  const step = (id: string) => {
    const p = POSITIONS[positionIndex(id)].pitch;
    return staffStep({ ...p, octave: p.octave + shift }, clef);
  };
  return [step(limits.low), step(limits.high)];
}

export const FULL_RANGE = 4;

export interface Level {
  number: number;
  title: string;
  emoji: string;
  /** Notenumfang 1–4, siehe Position.range. */
  range: number;
  /** Tonarten der Stufe; bei mehreren wird pro Aufgabe eine gewählt. */
  keyIds: string[];
}

export const LEVELS: Level[] = [
  { number: 1, title: 'Die Mitte', emoji: '🌱', range: 1, keyIds: ['Bb'] },
  { number: 2, title: 'Hinauf', emoji: '🪜', range: 2, keyIds: ['Bb'] },
  { number: 3, title: 'Tief unten', emoji: '🐋', range: 3, keyIds: ['Bb'] },
  { number: 4, title: 'Ganz oben', emoji: '🦅', range: 4, keyIds: ['Bb'] },
  { number: 5, title: 'Ein ♭', emoji: '🌻', range: 4, keyIds: ['F'] },
  { number: 6, title: 'Drei ♭', emoji: '🌊', range: 4, keyIds: ['Eb'] },
  { number: 7, title: 'Ohne Vorzeichen', emoji: '☀️', range: 4, keyIds: ['C'] },
  { number: 8, title: 'Ein ♯', emoji: '🌲', range: 4, keyIds: ['G'] },
  { number: 9, title: 'Alle Tonarten', emoji: '🌈', range: 4, keyIds: ['Bb', 'F', 'Eb', 'C', 'G', 'D'] },
];

/** Sterne für eine beim ersten Versuch gelöste Aufgabe im Profi-Spiel (sonst 1). */
export const PRO_STARS_PER_ANSWER = 2;

/** Profi-Sterne, die in jeder Stufe mindestens dabei sein müssen, damit die nächste frei wird. */
export const PRO_STARS_TO_UNLOCK = 10;

/** Sterne, die man in einer Stufe sammeln muss, damit die nächste frei wird: 30, 40, 50, … */
export function starsToUnlock(level: number): number {
  return 30 + (level - 1) * 10;
}

/**
 * Die Noten einer Tonart innerhalb des Tonumfangs und des Stufen-Umfangs, von tief nach hoch.
 * Stellen, deren Ton in der Tonart nicht spielbar ist (z. B. h' in C-Dur), fallen weg. Lässt der
 * Tonumfang für die Stufe zu wenige Noten übrig, gilt der ganze Tonumfang.
 */
export function notesInKey(range: number, key: Key, limits: RangeLimits): Note[] {
  const allowed = positionsWithin(limits);
  const forLevel = allowed.filter((p) => p.range <= range);
  const positions = forLevel.length >= MIN_NOTES_PER_LEVEL ? forLevel : allowed;
  return positions
    .map((p) => noteByPitch(key.apply(p.pitch)))
    .filter((n): n is Note => n !== undefined);
}

function noteByPitch(p: Pitch): Note | undefined {
  return NOTES.find(
    (n) => n.pitch.letter === p.letter && n.pitch.octave === p.octave && n.pitch.accidental === p.accidental,
  );
}

/** Die Note, wie sie im gewählten Schlüssel geschrieben wird. */
export function writtenPitch(n: Note, clef: Clef): Pitch {
  return clef === 'treble' ? { ...n.pitch, octave: n.pitch.octave + 1 } : n.pitch;
}

export function midi(p: Pitch): number {
  return 12 * (p.octave + 1) + SEMITONES[p.letter] + p.accidental;
}

function diatonic(p: Pitch): number {
  return p.octave * 7 + LETTERS.indexOf(p.letter);
}

/** 0 = unterste Linie, 1 = erster Zwischenraum, 8 = oberste Linie, negativ = unterhalb. */
export function staffStep(p: Pitch, clef: Clef): number {
  return diatonic(p) - BOTTOM_LINE[clef];
}

/** Deutscher Tonname ohne Oktavlage: C, D, E, F, G, A, H, Fis, Es, B, … */
export function baseName(p: Pitch): string {
  if (p.accidental === 1) {
    return `${p.letter}is`;
  }
  if (p.accidental === -1) {
    if (p.letter === 'B') return 'B';
    if (p.letter === 'E') return 'Es';
    if (p.letter === 'A') return 'As';
    return `${p.letter}es`;
  }
  return p.letter === 'B' ? 'H' : p.letter;
}

/** Deutscher Tonname mit Oktavlage: F (große Oktave), c (kleine), c' (eingestrichen), … */
export function fullName(p: Pitch): string {
  const name = baseName(p);
  if (p.octave <= 2) {
    return name;
  }
  const ticks = "'".repeat(p.octave - 3);
  return name.toLowerCase() + ticks;
}

export function octaveHint(p: Pitch): string {
  switch (p.octave) {
    case 2:
      return 'große Oktave';
    case 3:
      return 'kleine Oktave';
    case 4:
      return 'eingestrichen';
    case 5:
      return 'zweigestrichen';
    default:
      return '';
  }
}
