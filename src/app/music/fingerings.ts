/**
 * Griffe als Ventil-Ziffern: '' = keins gedrückt, '13' = Ventil 1 und 3.
 * Schlüssel ist die Noten-ID im Bassschlüssel (siehe notes.ts).
 */
export type Fingering = string;

export interface InstrumentPreset {
  id: string;
  name: string;
  fingerings: Record<string, Fingering>;
}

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
    name: 'Bariton / Euphonium / Tenorhorn in B',
    fingerings: table([
      '123', '13', '23', '12', '1', '2', '', '123',
      '13', '23', '12', '1', '2', '', '23', '12', '1', '2', '', '12',
      '1', '2', '', '1', '2', '', '23', '12', '1', '2', '',
    ]),
  },
  {
    id: 'tuba-b',
    name: 'Tuba in B',
    fingerings: table([
      '2', '', '23', '12', '1', '2', '', '12',
      '1', '2', '', '1', '2', '', '23', '12', '1', '2', '', '12',
      '1', '2', '', '1', '2', '', '23', '12', '1', '2', '',
    ]),
  },
  {
    id: 'tuba-es',
    name: 'Tuba in Es',
    fingerings: table([
      '123', '13', '23', '12', '1', '2', '', '23',
      '12', '1', '2', '', '12', '1', '2', '', '1', '2', '', '23',
      '12', '1', '2', '', '2', '', '2', '', '1', '2', '',
    ]),
  },
  {
    id: 'tuba-c',
    name: 'Tuba in C',
    fingerings: table([
      '12', '1', '2', '', '23', '12', '1', '2',
      '', '12', '1', '2', '', '1', '2', '', '23', '12', '1', '2',
      '', '12', '1', '2', '', '1', '2', '', '23', '12', '1',
    ]),
  },
];

export function presetById(id: string): InstrumentPreset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}

export function normalizeFingering(valves: Iterable<number>): Fingering {
  return [...new Set(valves)].sort().join('');
}

export function describeFingering(f: Fingering): string {
  if (f === '') {
    return 'Kein Ventil – einfach blasen!';
  }
  const parts = f.split('');
  return parts.length === 1 ? `Ventil ${parts[0]}` : `Ventile ${parts.join(' + ')}`;
}
