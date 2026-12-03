// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The rhyme net the player steers along the bottom: wide enough to catch a word tile. */
export const NET = {
  width: 170,
  height: 28,
  speed: 660,
};

export const LIVES = 3;

/** Rhymes to catch to clear one round (one target word). */
export const ROUND_TARGET = 8;

/** A falling word tile: its width grows with the word so every letter stays readable. */
export const WORD = {
  height: 56,
  widthPerLetter: 26,
  widthPadding: 52,
  speed: 150,
  speedPerLevel: 22,
  speedJitter: 40,
  interval: 1.05,
  intervalScale: 0.93,
  minInterval: 0.5,
};

/** Points for a rhyme catch: 10 times the streak, capped at x5. A cleared round pays +50. */
export const SCORING = { base: 10, streakCap: 5, roundBonus: 50 };

/** Seconds of play per level, and the last level: speeds and spawn rates stop growing there. */
export const LEVEL = { seconds: 20, max: 10 };

/** How many falling words can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

/** Five lanes down which the words fall. */
export const LANES = 5;

export const PALETTE = {
  backdrop: '#10131a',
  sky: '#1a2030',
  ground: '#2a3040',
  lane: '#232a3a',
  net: '#4fc3f7',
  netRim: '#b3e5fc',
  tile: '#2e3648',
  tileEdge: '#55627a',
  rhyme: '#7ee787',
  trap: '#ff7b72',
  gold: '#f2c94c',
  panel: '#252b38',
  text: '#eef1f5',
  muted: '#9aa3b2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'rhyme-rush.best';
