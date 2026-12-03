// The screenshot scenes behind ?shot=start|play|play2|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot, so
// the frame is what a short game really looks like and the same seed always gives the same
// frame. The play pilot chases the lowest falling rhyme word; the end pilot chases whatever
// falls lowest, rhyme or trap, so it is caught out the way a hurried player is.
import { FIELD, NET, STEP } from './config.js';
import { EVENT_OVER, KIND_RHYME } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const PLAY2_SECONDS = 42;
const END_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 30;

/** The x the net should steer toward: the lowest falling word of the wanted kind, else centre. */
function pilotTarget(state, wantRhyme) {
  let lowest = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    if (wantRhyme && item.kind !== KIND_RHYME) continue;
    if (lowest === null || item.y > lowest.y) lowest = item;
  }
  if (lowest === null) return FIELD.width / 2;
  return lowest.x + lowest.width / 2;
}

function runFor(world, seconds, pilot) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const target = pilot(world.state);
    if (world.step(STEP, 0, target, false) & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, play2 or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'play2' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, null, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A greedy pilot that chases the lowest word of any kind: it catches traps as often as
    // rhymes and loses its lives. If it somehow survives the limit, chase traps outright.
    let over = runFor(world, 120, (state) => pilotTarget(state, false));
    if (!over) {
      for (let index = 0; index < (END_LIMIT_SECONDS - 120) / SAMPLE; index += 1) {
        let lowest = null;
        for (const item of world.state.items) {
          if (!item.active || item.kind === KIND_RHYME) continue;
          if (lowest === null || item.y > lowest.y) lowest = item;
        }
        const target = lowest === null ? FIELD.width / 2 : lowest.x + lowest.width / 2;
        if (world.step(SAMPLE, 0, target, false) & EVENT_OVER) break;
      }
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  const seconds = name === 'play2' ? PLAY2_SECONDS : PLAY_SECONDS;
  runFor(world, seconds, (state) => pilotTarget(state, true));
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
