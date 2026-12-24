/** Logo K kalender (master Figma "Logo E master (kalender)"), huruf dari Fredoka Bold. */
export const LOGO = {
  width: 104,
  height: 118,
  card: { x: 0, y: 14, w: 104, h: 104, r: 24 },
  rings: [{ x: 22, y: 0, w: 11, h: 26, r: 5.5 }, { x: 66, y: 0, w: 11, h: 26, r: 5.5 }],
  holes: [{ x: 25.75, y: 5, w: 3.5, h: 13, r: 1.75 }, { x: 69.75, y: 5, w: 3.5, h: 13, r: 1.75 }],
  kPath: 'M37 96.1Q33.1 96.1 31.5 95Q29.8 93.8 29.5 91.9Q29.1 90.1 29.1 88.2V43.7Q29.1 41.8 29.5 40Q29.8 38.2 31.5 37Q33.1 35.9 37.1 35.9Q41 35.9 42.6 37Q44.2 38.2 44.5 40Q44.9 41.8 44.9 43.8V55.7L59.8 38.5Q61.8 36.4 63.5 35.5Q65.3 34.7 67.1 35.2Q68.9 35.7 71 37.8Q74.5 41 74.6 43.4Q74.7 45.8 71.8 48.9L54.9 66.1L71.9 83Q75.1 86.2 74.8 88.8Q74.6 91.3 71.1 94.2Q68.5 96.3 66.7 96.8Q64.9 97.3 63.4 96.4Q61.8 95.5 59.9 93.3L44.9 76.2V88.3Q44.9 90.2 44.5 92Q44.2 93.8 42.6 95Q40.9 96.1 37 96.1Z',
} as const;

/**
 * Kata KAWAL dalam satuan font; y 0 = puncak huruf kapital, `capHeight` = garis dasar.
 * Tegak dari Poppins SemiBold: tinggi huruf rata dan ujung lurus; `soften` melembutkan sudut.
 */
export const WORD = {
  unitsPerEm: 1000,
  capHeight: 720,
  width: 3560,
  soften: 22,
  /** Kotak glif K di dalam kata, untuk menyamakannya dengan K pada logo. */
  kInk: { x: 11, y: 0.0, w: 589.1, h: 720.1 },
  letters: [
    { char: 'K', x: 11, advance: 589, path: 'M406.5 720.1 144.4 399.2V720.1H0V0H144.4V322.9L406.5 0H580.8L283.7 356.9L589.1 720.1Z' },
    { char: 'A', x: 660, advance: 686, path: 'M485.9 582.9H199.1L151.7 720.1H0L258.9 -1H427.1L686 720.1H533.4ZM446.7 467.3 342.5 166.1 238.3 467.3Z' },
    { char: 'W', x: 1378, advance: 1011, path: 'M1011 0 809.8 720.1H639.6L504.5 207.4L363.1 720.1L193.9 721.1L0 0H154.7L281.6 559.1L428.1 0H589.1L727.3 556.1L855.2 0Z' },
    { char: 'A', x: 2422, advance: 686, path: 'M485.9 582.9H199.1L151.7 720.1H0L258.9 -1H427.1L686 720.1H533.4ZM446.7 467.3 342.5 166.1 238.3 467.3Z' },
    { char: 'L', x: 3167, advance: 382, path: 'M144.4 605.6H381.7V720.1H0V0H144.4Z' },
  ],
} as const;
