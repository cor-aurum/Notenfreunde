export type Clef = 'bass' | 'treble';
export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Accidental = -1 | 0 | 1;

const LETTERS: Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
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
  level: number;
}

function note(id: string, letter: Letter, octave: number, accidental: Accidental, level: number): Note {
  return { id, pitch: { letter, octave, accidental }, level };
}

/** Chromatisch von F bis f', die Stufe gibt an, ab wann die Note im Spiel vorkommt. */
export const NOTES: Note[] = [
  note('F2', 'F', 2, 0, 3),
  note('Fs2', 'F', 2, 1, 5),
  note('G2', 'G', 2, 0, 3),
  note('Ab2', 'A', 2, -1, 5),
  note('A2', 'A', 2, 0, 3),
  note('Bb2', 'B', 2, -1, 5),
  note('B2', 'B', 2, 0, 3),
  note('C3', 'C', 3, 0, 1),
  note('Cs3', 'C', 3, 1, 5),
  note('D3', 'D', 3, 0, 1),
  note('Eb3', 'E', 3, -1, 5),
  note('E3', 'E', 3, 0, 1),
  note('F3', 'F', 3, 0, 1),
  note('Fs3', 'F', 3, 1, 5),
  note('G3', 'G', 3, 0, 1),
  note('Ab3', 'A', 3, -1, 5),
  note('A3', 'A', 3, 0, 2),
  note('Bb3', 'B', 3, -1, 5),
  note('B3', 'B', 3, 0, 2),
  note('C4', 'C', 4, 0, 2),
  note('Cs4', 'C', 4, 1, 5),
  note('D4', 'D', 4, 0, 4),
  note('Eb4', 'E', 4, -1, 5),
  note('E4', 'E', 4, 0, 4),
  note('F4', 'F', 4, 0, 4),
];

export interface Level {
  number: number;
  title: string;
  emoji: string;
}

export const LEVELS: Level[] = [
  { number: 1, title: 'Die Mitte', emoji: '🌱' },
  { number: 2, title: 'Hinauf', emoji: '🪜' },
  { number: 3, title: 'Tief unten', emoji: '🐋' },
  { number: 4, title: 'Ganz oben', emoji: '🦅' },
  { number: 5, title: 'Vorzeichen', emoji: '✨' },
];

/** Sterne für eine beim ersten Versuch gelöste Aufgabe im Profi-Spiel (sonst 1). */
export const PRO_STARS_PER_ANSWER = 2;

/** Profi-Sterne, die in jeder Stufe mindestens dabei sein müssen, damit die nächste frei wird. */
export const PRO_STARS_TO_UNLOCK = 10;

/** Sterne, die man in einer Stufe sammeln muss, damit die nächste frei wird: 30, 40, 50, 60. */
export function starsToUnlock(level: number): number {
  return 30 + (level - 1) * 10;
}

export function notesUpToLevel(level: number): Note[] {
  return NOTES.filter((n) => n.level <= level);
}

export function naturalNotes(): Note[] {
  return NOTES.filter((n) => n.pitch.accidental === 0);
}

export function noteById(id: string): Note {
  const found = NOTES.find((n) => n.id === id);
  if (!found) {
    throw new Error(`Unbekannte Note ${id}`);
  }
  return found;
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

/** Antwortmöglichkeiten, wenn die Stufe nur Stammtöne enthält. */
export const LETTER_ANSWERS = ['C', 'D', 'E', 'F', 'G', 'A', 'H'];
