// The wordplay at the heart of the game: twelve rhyme families. Two words rhyme exactly
// when they sit in the same family, so judging a falling word needs nothing but this list —
// no dictionary, no network, no sound. Every family ends in the same sound, and families were
// picked so lookalikes from other families (GREEN against SLEEP, BALL against BORE) are the
// traps that test whether the player really hears the rhyme.

export const FAMILIES = [
  { rhyme: 'IGHT', words: ['LIGHT', 'NIGHT', 'BRIGHT', 'FIGHT', 'RIGHT', 'TIGHT', 'SIGHT', 'MIGHT', 'FLIGHT', 'HEIGHT', 'SLIGHT', 'PLIGHT'] },
  { rhyme: 'AY', words: ['DAY', 'PLAY', 'SAY', 'WAY', 'MAY', 'STAY', 'GRAY', 'PRAY', 'CLAY', 'TRAY', 'SPRAY', 'SWAY'] },
  { rhyme: 'OP', words: ['TOP', 'STOP', 'DROP', 'SHOP', 'CROP', 'FLOP', 'HOP', 'MOP', 'POP', 'COP', 'CHOP', 'PROP'] },
  { rhyme: 'EEN', words: ['GREEN', 'QUEEN', 'SEEN', 'KEEN', 'BEAN', 'MEAN', 'CLEAN', 'TEEN', 'SCREEN', 'SHEEN', 'LEAN', 'DEAN'] },
  { rhyme: 'OG', words: ['DOG', 'LOG', 'FOG', 'HOG', 'JOG', 'FROG', 'BOG', 'COG', 'CLOG', 'PROG', 'SMOG', 'TOG'] },
  { rhyme: 'AT', words: ['CAT', 'HAT', 'BAT', 'RAT', 'MAT', 'FAT', 'SAT', 'FLAT', 'CHAT', 'THAT', 'GNAT', 'SCAT'] },
  { rhyme: 'IN', words: ['WIN', 'PIN', 'SIN', 'TIN', 'BIN', 'CHIN', 'SPIN', 'TWIN', 'SKIN', 'GRIN', 'THIN', 'FIN'] },
  { rhyme: 'ALL', words: ['BALL', 'CALL', 'FALL', 'HALL', 'TALL', 'WALL', 'SMALL', 'STALL', 'MALL', 'CRAWL', 'BRAWL', 'GALL'] },
  { rhyme: 'ORE', words: ['MORE', 'CORE', 'STORE', 'SHORE', 'BORE', 'WORE', 'SCORE', 'DOOR', 'FOUR', 'POUR', 'SORE', 'TORE'] },
  { rhyme: 'EAP', words: ['LEAP', 'HEAP', 'REAP', 'CHEAP', 'SLEEP', 'DEEP', 'KEEP', 'SHEEP', 'WEEP', 'SWEEP', 'CREEP', 'PEEP'] },
  { rhyme: 'UMP', words: ['JUMP', 'BUMP', 'DUMP', 'PUMP', 'LUMP', 'STUMP', 'PLUMP', 'HUMP', 'CHUMP', 'THUMP', 'SLUMP', 'CLUMP'] },
  { rhyme: 'ICE', words: ['NICE', 'RICE', 'MICE', 'DICE', 'PRICE', 'TWICE', 'SLICE', 'SPICE', 'ICE', 'VICE', 'THRICE', 'SPLICE'] },
];

/** A family other than `exclude`, picked by the seeded random. */
export function pickFamily(random, exclude) {
  let index = Math.floor(random() * FAMILIES.length);
  while (index === exclude) index = Math.floor(random() * FAMILIES.length);
  return index;
}

/** One word from a family, by the seeded random. */
export function pickWord(random, familyIndex) {
  const words = FAMILIES[familyIndex].words;
  return words[Math.floor(random() * words.length)];
}

/**
 * A shuffled deck of one family's words with `target` taken out, dealt in order so a round
 * never repeats a rhyme word until the family runs out.
 */
export function shuffledDeck(random, familyIndex, target) {
  const deck = FAMILIES[familyIndex].words.filter((word) => word !== target);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = deck[index];
    deck[index] = deck[other];
    deck[other] = held;
  }
  return deck;
}
