import { Clef } from './clefs';

/**
 * Griff einer Note. Bei Ventilinstrumenten die gedrückten Ventile ('' = keins, '13' = Ventil 1
 * und 3), bei Posaunen die Zugposition '1' bis '7'. Schlüssel ist die Noten-ID im Bassschlüssel
 * (siehe notes.ts).
 */
export type Fingering = string;

export type GripKind = 'valves' | 'slide';

export interface InstrumentPreset {
  id: string;
  name: string;
  kind: GripKind;
  fingerings: Record<string, Fingering>;
  /**
   * Um wie viele Oktaven das Instrument höher klingt als die Note im Bassschlüssel. Die Trompete
   * spielt die Noten des Violinschlüssels in der geschriebenen Lage, greift sie aber wie ein
   * Bariton eine Oktave tiefer.
   */
  soundOctave: number;
  /** Schlüssel, die für dieses Instrument üblich sind; Vorschlag im Willkommensbildschirm. */
  usualClefs: Clef[];
}

/** B-Bariton und B-Trompete teilen sich die Griffe, die Trompete klingt eine Oktave höher. */
const B_FLAT_VALVES = [
  '123', '13', '23', '12', '1', '2', '', '123',
  '13', '23', '12', '1', '2', '', '23', '12', '1', '2', '', '12',
  '1', '2', '', '1', '2', '', '23', '12', '1', '2', '',
];

const ORDER = [
  'E2', 'F2', 'Fs2', 'G2', 'Ab2', 'A2', 'Bb2', 'B2',
  'C3', 'Cs3', 'D3', 'Eb3', 'E3', 'F3', 'Fs3', 'G3', 'Ab3', 'A3', 'Bb3', 'B3',
  'C4', 'Cs4', 'D4', 'Eb4', 'E4', 'F4', 'Fs4', 'G4', 'Ab4', 'A4', 'Bb4',
];

function table(values: string[]): Record<string, Fingering> {
  return Object.fromEntries(ORDER.map((id, i) => [id, values[i]]));
}

export const PRESETS: InstrumentPreset[] = [
  {
    id: 'bariton-b',
    usualClefs: ['bass', 'treble'],
    name: 'B-Bariton / B-Euphonium / B-Tenorhorn / B-Waldhorn',
    kind: 'valves',
    soundOctave: 0,
    fingerings: table(B_FLAT_VALVES),
  },
  {
    id: 'trompete-b',
    usualClefs: ['treble'],
    name: 'B-Trompete (untransponiert)',
    kind: 'valves',
    soundOctave: 1,
    fingerings: table(B_FLAT_VALVES),
  },
  {
    id: 'tuba-b',
    usualClefs: ['bass'],
    name: 'B-Tuba',
    kind: 'valves',
    soundOctave: 0,
    fingerings: table([
      '2', '', '23', '12', '1', '2', '', '12',
      '1', '2', '', '1', '2', '', '23', '12', '1', '2', '', '12',
      '1', '2', '', '1', '2', '', '23', '12', '1', '2', '',
    ]),
  },
  {
    id: 'tuba-es',
    usualClefs: ['bass'],
    name: 'Es-Tuba',
    kind: 'valves',
    soundOctave: 0,
    fingerings: table([
      '123', '13', '23', '12', '1', '2', '', '23',
      '12', '1', '2', '', '12', '1', '2', '', '1', '2', '', '23',
      '12', '1', '2', '', '2', '', '2', '', '1', '2', '',
    ]),
  },
  {
    id: 'tuba-c',
    usualClefs: ['bass'],
    name: 'C-Tuba',
    kind: 'valves',
    soundOctave: 0,
    fingerings: table([
      '12', '1', '2', '', '23', '12', '1', '2',
      '', '12', '1', '2', '', '1', '2', '', '23', '12', '1', '2',
      '', '12', '1', '2', '', '1', '2', '', '23', '12', '1',
    ]),
  },
  {
    id: 'tuba-waldhorn-f',
    usualClefs: ['bass', 'treble'],
    name: 'F-Tuba / F-Waldhorn',
    kind: 'valves',
    soundOctave: 0,
    // Gleiche Naturtonreihe (Grundton F); oben wie in üblichen Horn-Grifftabellen.
    fingerings: table([
      '2', '', '123', '13', '23', '12', '1', '2',
      '', '23', '12', '1', '2', '', '12', '1', '2', '', '1', '2',
      '', '23', '12', '1', '2', '', '12', '1', '2', '', '1',
    ]),
  },
  {
    id: 'posaune-b',
    usualClefs: ['bass', 'tenor'],
    name: 'B-Posaune',
    kind: 'slide',
    soundOctave: 0,
    fingerings: table([
      '7', '6', '5', '4', '3', '2', '1', '7',
      '6', '5', '4', '3', '2', '1', '5', '4', '3', '2', '1', '4',
      '3', '2', '1', '3', '2', '1', '3', '2', '3', '2', '1',
    ]),
  },
  {
    id: 'posaune-es',
    usualClefs: ['alto', 'bass'],
    name: 'Es-Posaune (Altposaune)',
    kind: 'slide',
    soundOctave: 0,
    fingerings: table([
      '7', '6', '5', '4', '3', '2', '1', '5',
      '4', '3', '2', '1', '4', '3', '2', '1', '3', '2', '1', '5',
      '4', '3', '2', '1', '2', '1', '2', '1', '3', '2', '1',
    ]),
  },
  {
    id: 'posaune-f',
    usualClefs: ['bass'],
    name: 'F-Posaune',
    kind: 'slide',
    soundOctave: 0,
    fingerings: table([
      '2', '1', '7', '6', '5', '4', '3', '2',
      '1', '5', '4', '3', '2', '1', '4', '3', '2', '1', '3', '2',
      '1', '5', '4', '3', '2', '1', '2', '1', '2', '1', '3',
    ]),
  },
];

export function presetById(id: string): InstrumentPreset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}

export function normalizeFingering(valves: Iterable<number>): Fingering {
  return [...new Set(valves)].sort().join('');
}

export function describeFingering(f: Fingering, kind: GripKind): string {
  if (kind === 'slide') {
    return f === '' ? 'Wähle eine Zugposition' : `Zug: ${f}. Position`;
  }
  if (f === '') {
    return 'Kein Ventil – einfach blasen!';
  }
  const parts = f.split('');
  return parts.length === 1 ? `Ventil ${parts[0]}` : `Ventile ${parts.join(' + ')}`;
}
