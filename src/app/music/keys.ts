import { Clef, clefInfo } from './clefs';
import { Accidental, LETTERS, Letter, Pitch, baseName } from './notes';

const FLAT_ORDER: Letter[] = ['B', 'E', 'A', 'D'];
const SHARP_ORDER: Letter[] = ['F', 'C', 'G', 'D'];

/** Eine Dur-Tonart, beschrieben durch ihre Vorzeichen. */
export class Key {
  constructor(
    readonly id: string,
    readonly name: string,
    /** -1 = b-Tonart, 1 = Kreuz-Tonart, 0 = ohne Vorzeichen */
    readonly accidental: Accidental,
    readonly count: number,
  ) {}

  /** Die Stammtöne, die in dieser Tonart erniedrigt oder erhöht sind, in Vorzeichen-Reihenfolge. */
  get signatureLetters(): Letter[] {
    const order = this.accidental === -1 ? FLAT_ORDER : SHARP_ORDER;
    return order.slice(0, this.count);
  }

  accidentalOf(letter: Letter): Accidental {
    return this.signatureLetters.includes(letter) ? this.accidental : 0;
  }

  /** Macht aus einer Linie/einem Zwischenraum den Ton dieser Tonart. */
  apply(position: Pitch): Pitch {
    return { ...position, accidental: this.accidentalOf(position.letter) };
  }

  /** Die sieben Tonnamen der Tonart in Buchstabenreihenfolge, z. B. C D Es F G A B. */
  scaleNames(): string[] {
    return LETTERS.map((letter) => baseName({ letter, octave: 3, accidental: this.accidentalOf(letter) }));
  }

  signatureSteps(clef: Clef): number[] {
    const info = clefInfo(clef);
    return (this.accidental === -1 ? info.flatSteps : info.sharpSteps).slice(0, this.count);
  }

  /** Beschreibung für Kinder, z. B. „zwei ♭“. */
  get signatureText(): string {
    if (this.count === 0) return 'keine Vorzeichen';
    const words = ['', 'ein', 'zwei', 'drei', 'vier'];
    return `${words[this.count]} ${this.accidental === -1 ? '♭' : '♯'}`;
  }
}

export const KEYS: Key[] = [
  new Key('Bb', 'B-Dur', -1, 2),
  new Key('F', 'F-Dur', -1, 1),
  new Key('Eb', 'Es-Dur', -1, 3),
  new Key('C', 'C-Dur', 0, 0),
  new Key('G', 'G-Dur', 1, 1),
  new Key('D', 'D-Dur', 1, 2),
];

export function keyById(id: string): Key {
  return KEYS.find((k) => k.id === id) ?? KEYS[0];
}
