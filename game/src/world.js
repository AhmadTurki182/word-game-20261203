// The game's rules and state, with no drawing and no browser in it: the rhyme net, the pool
// of falling words, spawning, catching, scoring, streaks, lives and rounds. step() advances
// one fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns.
//
// The rule in one line: catch only the words that rhyme with the big target word. A rhyme
// catch scores 10 times the streak (capped at x5); a wrong catch costs a life and the streak;
// a rhyme that hits the ground costs the streak only. Catch ROUND_TARGET rhymes and the round
// clears: +50, a new target word, and everything falls a little faster.
import { FIELD, LANES, LEVEL, LIVES, NET, POOL_SIZE, ROUND_TARGET, SCORING, WORD } from './config.js';
import { FAMILIES, pickFamily, pickWord, shuffledDeck } from './words.js';

export const KIND_RHYME = 0;
export const KIND_TRAP = 1;

export const EVENT_RHYME = 1;
export const EVENT_TRAP = 2;
export const EVENT_MISS = 4;
export const EVENT_ROUND = 8;
export const EVENT_OVER = 16;

/** How long a feedback message stays on screen, in seconds. */
const FEEDBACK_SECONDS = 1.4;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function tileWidth(word) {
  return WORD.widthPadding + word.length * WORD.widthPerLetter;
}

function laneX(lane, width) {
  const centre = ((lane + 0.5) / LANES) * FIELD.width;
  return Math.min(FIELD.width - width, Math.max(0, centre - width / 2));
}

export function createWorld(random) {
  const player = { x: (FIELD.width - NET.width) / 2, y: FIELD.groundY - NET.height - 6, width: NET.width, height: NET.height };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_RHYME, word: '', x: 0, y: 0, width: 0, height: WORD.height, speed: 0, lane: 0 });
  }
  const state = {
    player,
    items,
    score: 0,
    lives: LIVES,
    level: 1,
    round: 1,
    roundCaught: 0,
    targetWord: '',
    targetRhyme: '',
    family: 0,
    streak: 0,
    bestStreak: 0,
    caught: 0,
    caughtRhyme: 0,
    caughtTrap: 0,
    missedRhyme: 0,
    dodgedTrap: 0,
    elapsed: 0,
    spawnTimer: 0,
    feedback: { text: '', sub: '', color: '', t: 0 },
    flash: 0,
  };
  let rhymeDeck = [];
  let lastLane = -1;

  function setFeedback(text, sub, color) {
    state.feedback.text = text;
    state.feedback.sub = sub;
    state.feedback.color = color;
    state.feedback.t = FEEDBACK_SECONDS;
  }

  /** Start a round on a fresh target word from a family unlike the last one. */
  function newRound() {
    state.family = pickFamily(random, state.family);
    state.targetWord = pickWord(random, state.family);
    state.targetRhyme = FAMILIES[state.family].rhyme;
    state.roundCaught = 0;
    rhymeDeck = shuffledDeck(random, state.family, state.targetWord);
  }

  function reset() {
    player.x = (FIELD.width - NET.width) / 2;
    for (const item of items) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.round = 1;
    state.streak = 0;
    state.bestStreak = 0;
    state.caught = 0;
    state.caughtRhyme = 0;
    state.caughtTrap = 0;
    state.missedRhyme = 0;
    state.dodgedTrap = 0;
    state.elapsed = 0;
    state.spawnTimer = 0.6;
    state.feedback.t = 0;
    state.flash = 0;
    state.family = -1;
    newRound();
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function nextRhymeWord() {
    if (rhymeDeck.length === 0) rhymeDeck = shuffledDeck(random, state.family, state.targetWord);
    return rhymeDeck.pop();
  }

  function nextTrapWord() {
    let family = pickFamily(random, state.family);
    while (family === state.family) family = pickFamily(random, state.family);
    return pickWord(random, family);
  }

  function spawnWord() {
    const item = freeItem();
    if (item === null) return;
    // Half the falling words rhyme; and when no rhyme is in the air yet, force one, so the
    // player is never left waiting for something catchable.
    let rhymeInAir = false;
    for (const other of items) if (other.active && other.kind === KIND_RHYME) rhymeInAir = true;
    const isRhyme = !rhymeInAir || random() < 0.5;
    const word = isRhyme ? nextRhymeWord() : nextTrapWord();
    let lane = Math.floor(random() * LANES);
    while (lane === lastLane) lane = Math.floor(random() * LANES);
    lastLane = lane;
    item.active = true;
    item.kind = isRhyme ? KIND_RHYME : KIND_TRAP;
    item.word = word;
    item.width = tileWidth(word);
    item.height = WORD.height;
    item.x = laneX(lane, item.width);
    item.y = -item.height;
    item.speed = WORD.speed + WORD.speedPerLevel * (state.level - 1) + random() * WORD.speedJitter;
    item.lane = lane;
  }

  function spawnInterval() {
    return Math.max(WORD.minInterval, WORD.interval * WORD.intervalScale ** (state.level - 1));
  }

  function clearRound() {
    state.score += SCORING.roundBonus;
    state.round += 1;
    state.level = Math.min(LEVEL.max, state.round);
    setFeedback('ROUND CLEAR!', `+${SCORING.roundBonus} bonus`, '#7ee787');
    newRound();
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right); `targetX` steers the net
   * toward a pointer instead, when it is a number. With `harmless` set (the title screen's
   * backdrop) words fall but nothing is caught, scored or lost.
   */
  function step(dt, direction, targetX, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.feedback.t > 0) state.feedback.t = Math.max(0, state.feedback.t - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 4);

    if (typeof targetX === 'number') {
      const centre = player.x + player.width / 2;
      const move = Math.max(-NET.speed * dt, Math.min(NET.speed * dt, targetX - centre));
      player.x = Math.min(FIELD.width - player.width, Math.max(0, player.x + move));
    } else {
      player.x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * NET.speed * dt));
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnWord();
      state.spawnTimer += spawnInterval();
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.y += item.speed * dt;
      if (item.y > FIELD.groundY) {
        item.active = false;
        if (item.kind === KIND_RHYME && !harmless) {
          state.missedRhyme += 1;
          state.streak = 0;
          setFeedback(`MISSED ${item.word}`, 'a rhyme hit the ground', '#f2c94c');
          events |= EVENT_MISS;
        } else if (item.kind === KIND_TRAP) {
          state.dodgedTrap += 1;
        }
        continue;
      }
      if (harmless || !overlaps(item, player)) continue;
      item.active = false;
      state.caught += 1;
      if (item.kind === KIND_RHYME) {
        state.streak += 1;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        const points = SCORING.base * Math.min(state.streak, SCORING.streakCap);
        state.score += points;
        state.caughtRhyme += 1;
        state.roundCaught += 1;
        setFeedback(`+${points} RHYME!`, `${item.word} rhymes with ${state.targetWord}`, '#7ee787');
        events |= EVENT_RHYME;
        if (state.roundCaught >= ROUND_TARGET) {
          clearRound();
          events |= EVENT_ROUND;
        }
      } else {
        state.lives -= 1;
        state.streak = 0;
        state.caughtTrap += 1;
        state.flash = 1;
        setFeedback('NOT A RHYME!', `${item.word} does not rhyme with ${state.targetWord}`, '#ff7b72');
        events |= EVENT_TRAP;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
