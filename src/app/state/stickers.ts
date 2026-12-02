export interface Sticker {
  emoji: string;
  name: string;
}

export interface StickerPage {
  title: string;
  emoji: string;
  stickers: Sticker[];
}

/** Das Album in Seiten zu je 20 Stickern; die Reihenfolge ist die, in der man sie bekommt. */
export const STICKER_PAGES: StickerPage[] = [
  {
    title: 'Tierfreunde',
    emoji: '🐾',
    stickers: [
      { emoji: '🐻', name: 'Bruno Bär' },
      { emoji: '🦊', name: 'Fine Fuchs' },
      { emoji: '🐸', name: 'Quaki' },
      { emoji: '🐧', name: 'Pinguin Paul' },
      { emoji: '🦁', name: 'Leo Löwe' },
      { emoji: '🐘', name: 'Elli Elefant' },
      { emoji: '🐙', name: 'Okti' },
      { emoji: '🦄', name: 'Einhorn Lumi' },
      { emoji: '🐢', name: 'Turbo' },
      { emoji: '🐝', name: 'Summsi' },
      { emoji: '🦉', name: 'Eule Ella' },
      { emoji: '🐳', name: 'Wal Walter' },
      { emoji: '🐼', name: 'Panda Pia' },
      { emoji: '🐨', name: 'Koko' },
      { emoji: '🐯', name: 'Tiger Tim' },
      { emoji: '🦒', name: 'Giraffe Gina' },
      { emoji: '🦖', name: 'Rex' },
      { emoji: '🐬', name: 'Delfin Dori' },
      { emoji: '🦜', name: 'Papagei Pepe' },
      { emoji: '🐞', name: 'Marie Käfer' },
    ],
  },
  {
    title: 'Wilde Welt',
    emoji: '🌳',
    stickers: [
      { emoji: '🦔', name: 'Igel Ingo' },
      { emoji: '🐿️', name: 'Hörnchen Hanni' },
      { emoji: '🦩', name: 'Flamingo Flo' },
      { emoji: '🐌', name: 'Schnecke Schorsch' },
      { emoji: '🦋', name: 'Falter Fanny' },
      { emoji: '🐠', name: 'Fisch Fritz' },
      { emoji: '🦘', name: 'Känguru Kalle' },
      { emoji: '🐉', name: 'Drache Dodo' },
      { emoji: '🦓', name: 'Zebra Zora' },
      { emoji: '🦛', name: 'Nilpferd Nino' },
      { emoji: '🐒', name: 'Äffchen Anton' },
      { emoji: '🦥', name: 'Faultier Fridolin' },
      { emoji: '🐊', name: 'Krokodil Kroko' },
      { emoji: '🦭', name: 'Robbe Rudi' },
      { emoji: '🦀', name: 'Krabbe Klara' },
      { emoji: '🐇', name: 'Hase Hoppel' },
      { emoji: '🦦', name: 'Otter Otto' },
      { emoji: '🐑', name: 'Schaf Schnucki' },
      { emoji: '🐓', name: 'Hahn Henri' },
      { emoji: '🐄', name: 'Kuh Berta' },
    ],
  },
  {
    title: 'Musik',
    emoji: '🎵',
    stickers: [
      { emoji: '🎺', name: 'Goldene Trompete' },
      { emoji: '🎷', name: 'Saxofon Sami' },
      { emoji: '🥁', name: 'Trommel Tom' },
      { emoji: '🎻', name: 'Geige Gretel' },
      { emoji: '🎸', name: 'Gitarre Gitti' },
      { emoji: '🪕', name: 'Banjo Ben' },
      { emoji: '🎹', name: 'Klavier Klaus' },
      { emoji: '🪗', name: 'Akkordeon Anni' },
      { emoji: '🎼', name: 'Notenblatt' },
      { emoji: '🎵', name: 'Achtelnote' },
      { emoji: '🎶', name: 'Melodie' },
      { emoji: '🔔', name: 'Glocke Gloria' },
      { emoji: '🎤', name: 'Mikro Mika' },
      { emoji: '📯', name: 'Posthorn' },
      { emoji: '🎧', name: 'Kopfhörer' },
      { emoji: '🪘', name: 'Bongo Bodo' },
      { emoji: '📻', name: 'Radio Rudi' },
      { emoji: '💿', name: 'Glitzer-CD' },
      { emoji: '🎪', name: 'Zirkuszelt' },
      { emoji: '🎭', name: 'Theater' },
    ],
  },
  {
    title: 'Abenteuer',
    emoji: '✨',
    stickers: [
      { emoji: '🚀', name: 'Rakete' },
      { emoji: '🌈', name: 'Regenbogen' },
      { emoji: '🏰', name: 'Ritterburg' },
      { emoji: '🚂', name: 'Dampflok' },
      { emoji: '🚒', name: 'Feuerwehr' },
      { emoji: '🚁', name: 'Hubschrauber' },
      { emoji: '⛵', name: 'Segelboot' },
      { emoji: '🎈', name: 'Luftballon' },
      { emoji: '🪁', name: 'Flugdrachen' },
      { emoji: '🌋', name: 'Vulkan' },
      { emoji: '🌙', name: 'Mond' },
      { emoji: '🌟', name: 'Glitzerstern' },
      { emoji: '🪐', name: 'Saturn' },
      { emoji: '🛸', name: 'Ufo' },
      { emoji: '🎠', name: 'Karussell' },
      { emoji: '🎡', name: 'Riesenrad' },
      { emoji: '🍦', name: 'Eis' },
      { emoji: '🎂', name: 'Torte' },
      { emoji: '👑', name: 'Krone' },
      { emoji: '🏆', name: 'Notenpokal' },
    ],
  },
];

export const STICKERS: Sticker[] = STICKER_PAGES.flatMap((p) => p.stickers);

export const STARS_PER_STICKER = 10;

/** Was man insgesamt gesammelt haben muss, um einen Sticker zu bekommen. */
export class StickerGoal {
  constructor(
    readonly stars: number,
    readonly proStars: number,
  ) {}

  /**
   * Ziel für den n-ten Sticker (ab 1): je 10 Sterne mehr, dazu Profi-Sterne, von denen man
   * progressiv mehr braucht. Die ersten vier gibt es ohne Profi-Sterne, dann wächst der Abstand
   * alle vier Sticker um einen Profi-Stern (1, 1, 1, 1, 2, 2, 2, 2, …).
   */
  static forSticker(n: number): StickerGoal {
    let proStars = 0;
    for (let j = 1; j <= n; j++) {
      proStars += Math.floor((j - 1) / 4);
    }
    return new StickerGoal(n * STARS_PER_STICKER, proStars);
  }

  reachedWith(stars: number, proStars: number): boolean {
    return stars >= this.stars && proStars >= this.proStars;
  }
}

/** Anzahl der Sticker, die man mit diesen Sternen insgesamt verdient hat. */
export function stickersFor(stars: number, proStars: number): number {
  let n = 0;
  while (n < STICKERS.length && StickerGoal.forSticker(n + 1).reachedWith(stars, proStars)) {
    n++;
  }
  return n;
}
