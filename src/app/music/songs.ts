import { Key } from './keys';
import { Accidental, Note, POSITIONS, noteByPitch, positionIndex } from './notes';

/**
 * Ein Kinderlied. Die Melodie steht in Tonleiterstufen (1 = Grundton, 5 = Quinte, -2 = Quinte
 * darunter), damit sich das Lied in jede Tonart setzen lässt. Notenwerte als Endung:
 * ohne = Viertel, e = Achtel, s = Sechzehntel, h = Halbe, w = Ganze, „.“ = punktiert. „r“ statt
 * der Stufe ist eine Pause (z. B. „re“ = Achtelpause). Vorangestelltes „^“ erhöht, „_“ erniedrigt
 * die Stufe um einen Halbton. „|“ trennt nur zur Lesbarkeit.
 */
export interface Song {
  id: string;
  title: string;
  emoji: string;
  beatsPerMeasure: number;
  /** Auftakt in Viertelschlägen; der letzte Takt ist dann entsprechend kürzer. */
  pickup?: number;
  melody: string;
}

export interface SongNote {
  /** null bei einer Pause. */
  note: Note | null;
  /** Dauer in Viertelschlägen, z. B. 0,5 für eine Achtel oder 3 für eine punktierte Halbe. */
  beats: number;
  dotted: boolean;
}

export const SONGS: Song[] = [
  {
    id: 'entchen',
    title: 'Alle meine Entchen',
    emoji: '🦆',
    beatsPerMeasure: 4,
    melody: '1 2 3 4 | 5h 5h | 6 6 6 6 | 5w | 6 6 6 6 | 5w | 4 4 4 4 | 3h 3h | 2 2 2 2 | 1w',
  },
  {
    id: 'haenschen',
    title: 'Hänschen klein',
    emoji: '🎒',
    beatsPerMeasure: 4,
    melody:
      '5 3 3h | 4 2 2h | 1 2 3 4 | 5 5 5h | 5 3 3h | 4 2 2h | 1 3 5 5 | 1w | ' +
      '2 2 2 2 | 2 3 4h | 3 3 3 3 | 3 4 5h | 5 3 3h | 4 2 2h | 1 3 5 5 | 1w',
  },
  {
    id: 'kuckuck',
    title: 'Kuckuck, Kuckuck',
    emoji: '🐦',
    beatsPerMeasure: 3,
    melody: '5h 3 | 5h 3 | 2 1 2 | 1h. | 2 2 3 | 4h 2 | 3 3 4 | 5h 3 | 5h 3 | 5h 3 | 4 3 2 | 1h.',
  },
  {
    id: 'jakob',
    title: 'Bruder Jakob',
    emoji: '🔔',
    beatsPerMeasure: 4,
    melody:
      '1 2 3 1 | 1 2 3 1 | 3 4 5h | 3 4 5h | 5e 6e 5e 4e 3 1 | 5e 6e 5e 4e 3 1 | 1 -2 1h | 1 -2 1h',
  },
  {
    id: 'weihnachtsmann',
    title: 'Morgen kommt der Weihnachtsmann',
    emoji: '🎅',
    beatsPerMeasure: 4,
    melody:
      '1 1 5 5 | 6 6 5h | 4 4 3 3 | 2 2 1h | 5 5 4 4 | 3 3 2h | 5 5 4 4 | 3 3 2h | ' +
      '1 1 5 5 | 6 6 5h | 4 4 3 3 | 2 2 1h',
  },
  {
    id: 'freude',
    title: 'Freude, schöner Götterfunken',
    emoji: '✨',
    beatsPerMeasure: 4,
    melody: '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2e 2h | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1e 1h',
  },
  {
    // Melodie nach Martin Luther (1529), isometrische Fassung wie in der Mutopia-Ausgabe.
    id: 'burg',
    title: 'Ein feste Burg ist unser Gott',
    emoji: '🏰',
    beatsPerMeasure: 4,
    pickup: 1,
    melody:
      '8 | 8 8 5e 6e 7 | 8e 7e 6 5 8 | 7 6 5 6 | 4e 3e 2 1 8 | ' +
      '8 8 5e 6e 7 | 8e 7e 6 5 8 | 7 6 5 6 | 4e 3e 2 1 1 | ' +
      '5 6 5 ^4 | 5h. 1 | 5 5 6 7 | 8h. 7 | 8 7 6 6 | 5h. 6 | 6 5 6 4 | 3h. 8 | 7 6 5 6 | 4e 3e 2 1',
  },
  {
    // Nach der Vorlage in G-Dur abgeschrieben; 1 = tiefes g. Die Wiederholung (Takte 10–16)
    // ist mit 1. und 2. Ende ausgeschrieben.
    id: 'badnerlied',
    title: 'Badner Lied',
    emoji: '🌲',
    beatsPerMeasure: 4,
    pickup: 1,
    melody:
      '5 | 8 8 5 5 | 3 5e 3e 1 8 | 9. 9e 9 9 | 10h r 10 | 6. 6e 9. 8e | 7 8 9 10 | 9. 7e 9e 8e 7e 6e | 5h r 5 | ' +
      '9. 8e 7e 8e 9e 10e | 11h r 12 | 10. 9e 8e 7e 8e 9e | 9 12e. 12s 12e 11e 10e 9e | 8h re 7e 8e. 10s | 12h re 7e 8e. 10s | 12 10e 8e 9 10e 9e | 8h r 5 | ' +
      '9. 8e 7e 8e 9e 10e | 11h r 12 | 10. 9e 8e 7e 8e 9e | 9 12e. 12s 12e 11e 10e 9e | 8h re 7e 8e. 10s | 12h re 7e 8e. 10s | 12 10e 8e 9 10e 9e | 8 8e. 8s 8 r',
  },
];

/** Grundton je Tonart: so gewählt, dass alle Lieder zwischen F und f' bleiben. */
const TONIC: Record<string, string> = { Bb: 'B2', F: 'F3', Eb: 'E3', C: 'C3', G: 'G3', D: 'D3' };

export const SONG_KEY_IDS = Object.keys(TONIC);

const BEATS: Record<string, number> = { s: 0.25, e: 0.5, '': 1, h: 2, w: 4 };
const TOKEN = /^([\^_]?)(-?\d+|r)([sehw]?)(\.?)$/;

export function songById(id: string): Song | undefined {
  return SONGS.find((s) => s.id === id);
}

/**
 * Die Melodie als Noten in der gewählten Tonart. Passt das Lied mit dem üblichen Grundton nicht in
 * den Umfang, wird es eine Oktave tiefer oder höher versucht.
 * @throws Error, wenn das Lied in dieser Tonart in keiner Lage spielbar ist.
 */
export function songNotes(song: Song, key: Key): SongNote[] {
  const tonic = positionIndex(TONIC[key.id] ?? TONIC['Bb']);
  let lastError: unknown;
  for (const shift of [0, -7, 7]) {
    try {
      return notesFromTonic(song, key, tonic + shift);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

function notesFromTonic(song: Song, key: Key, tonic: number): SongNote[] {
  return song.melody
    .split(/\s+/)
    .filter((t) => t && t !== '|')
    .map((token) => {
      const [, shift, degree, value, dot] = TOKEN.exec(token) ?? [];
      if (degree === undefined) throw new Error(`Unbekannte Note „${token}“ in ${song.title}`);
      const dotted = dot === '.';
      const beats = BEATS[value] * (dotted ? 1.5 : 1);
      if (degree === 'r') return { note: null, beats, dotted };
      const position = POSITIONS[tonic + Number(degree) - 1];
      const inKey = position && key.apply(position.pitch);
      const accidental = inKey && inKey.accidental + (shift === '^' ? 1 : shift === '_' ? -1 : 0);
      const note =
        inKey && Math.abs(accidental) <= 1
          ? noteByPitch({ ...inKey, accidental: accidental as Accidental })
          : undefined;
      if (!note) throw new Error(`Note „${token}“ in ${song.title} liegt außerhalb des Umfangs`);
      return { note, beats, dotted };
    });
}

/** Tonarten, in denen alle Töne des Lieds auf dem Instrument vorkommen. */
export function songKeys(song: Song, keys: Key[]): Key[] {
  return keys.filter((key) => {
    try {
      songNotes(song, key);
      return true;
    } catch {
      return false;
    }
  });
}

/** Teilt die Noten in Takte auf; gibt je Takt die Indizes der Noten zurück. */
export function measures(notes: SongNote[], beatsPerMeasure: number, pickup = 0): number[][] {
  const result: number[][] = [];
  let current: number[] = [];
  let beats = 0;
  notes.forEach((n, i) => {
    current.push(i);
    beats += n.beats;
    const length = result.length === 0 && pickup > 0 ? pickup : beatsPerMeasure;
    if (beats >= length - 1e-6) {
      result.push(current);
      current = [];
      beats = 0;
    }
  });
  if (current.length) result.push(current);
  return result;
}
