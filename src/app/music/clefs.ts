export type Clef = 'bass' | 'treble' | 'tenor' | 'alto';

/** Alles, was das Spiel über einen Notenschlüssel wissen muss. */
export interface ClefInfo {
  id: Clef;
  name: string;
  glyph: string;
  /** Diatonische Nummer (Oktave * 7 + Stammton) der untersten Notenlinie. */
  bottomLine: number;
  /**
   * Um wie viele Oktaven die Note höher geschrieben wird als im Bassschlüssel.
   * Gegriffen wird sie trotzdem wie im Bassschlüssel.
   */
  octaveShift: number;
  /** Linie, an der das Schlüsselzeichen ausgerichtet ist, und Feinkorrektur für die Schrift. */
  glyphStep: number;
  glyphOffset: number;
  glyphSize: number;
  /** Lage der Vorzeichen in Reihenfolge B Es As Des bzw. Fis Cis Gis Dis. */
  flatSteps: number[];
  sharpSteps: number[];
}

export const CLEFS: ClefInfo[] = [
  {
    id: 'bass',
    name: 'Bassschlüssel',
    glyph: '𝄢',
    bottomLine: 2 * 7 + 4, // G
    octaveShift: 0,
    glyphStep: 6,
    glyphOffset: 42,
    glyphSize: 72,
    flatSteps: [2, 5, 1, 4],
    sharpSteps: [6, 3, 7, 4],
  },
  {
    id: 'treble',
    name: 'Violinschlüssel',
    glyph: '𝄞',
    bottomLine: 4 * 7 + 2, // e'
    octaveShift: 1,
    glyphStep: 2,
    glyphOffset: 14,
    glyphSize: 72,
    flatSteps: [4, 7, 3, 6],
    sharpSteps: [8, 5, 9, 6],
  },
  {
    id: 'tenor',
    name: 'Tenorschlüssel',
    glyph: '𝄡',
    bottomLine: 3 * 7 + 1, // d
    octaveShift: 0,
    glyphStep: 6,
    glyphOffset: 33,
    glyphSize: 96,
    flatSteps: [5, 8, 4, 7],
    sharpSteps: [2, 6, 3, 7],
  },
  {
    id: 'alto',
    name: 'Altschlüssel',
    glyph: '𝄡',
    bottomLine: 3 * 7 + 3, // f
    octaveShift: 0,
    glyphStep: 4,
    glyphOffset: 33,
    glyphSize: 96,
    flatSteps: [3, 6, 2, 5],
    sharpSteps: [7, 4, 8, 5],
  },
];

export const DEFAULT_CLEFS: Clef[] = ['bass', 'treble'];

export function clefInfo(id: Clef): ClefInfo {
  return CLEFS.find((c) => c.id === id) ?? CLEFS[0];
}
