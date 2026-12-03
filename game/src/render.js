// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// shapes and canvas text for the HUD and the panels. The falling word tiles all look alike on
// purpose: the only way to tell a rhyme from a trap is to read the word, which is the game.
import { FIELD, FONT, LANES, LIVES, NET, PALETTE, ROUND_TARGET } from './config.js';
import { KIND_TRAP } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 820, top: 134, line: 34, bottom: 70 };
const TARGET_PANEL = { width: 460, height: 108 };
const HEART = '♥';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const streakLabel = cachedLabel('Streak ×');
  const roundLabel = cachedLabel('Round ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${bold ? 'b' : ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.arcTo(x + width, y, x + width, y + radius, radius);
    context.lineTo(x + width, y + height - radius);
    context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    context.lineTo(x + radius, y + height);
    context.arcTo(x, y + height, x, y + height - radius, radius);
    context.lineTo(x, y + radius);
    context.arcTo(x, y, x + radius, y, radius);
    context.closePath();
  }

  function drawField(state) {
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Faint guides for the five lanes the words fall down.
    context.strokeStyle = PALETTE.lane;
    context.lineWidth = 2;
    for (let lane = 1; lane < LANES; lane += 1) {
      const x = (lane / LANES) * FIELD.width;
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, FIELD.groundY);
      context.stroke();
    }
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);

    const items = state.items;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      roundRect(item.x, item.y, item.width, item.height, 10);
      context.fillStyle = PALETTE.tile;
      context.fill();
      context.strokeStyle = PALETTE.tileEdge;
      context.lineWidth = 2;
      context.stroke();
      context.textBaseline = 'middle';
      text(item.word, item.x + item.width / 2, item.y + item.height / 2 + 1, 30, PALETTE.text, 'center', true);
    }

    // The net: a basket with a rim and slats, centred under its x.
    const player = state.player;
    context.fillStyle = PALETTE.net;
    context.beginPath();
    context.moveTo(player.x, player.y + 6);
    context.lineTo(player.x + player.width, player.y + 6);
    context.lineTo(player.x + player.width - 14, player.y + player.height);
    context.lineTo(player.x + 14, player.y + player.height);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.netRim;
    context.fillRect(player.x - 4, player.y, player.width + 8, 8);
    context.strokeStyle = PALETTE.netRim;
    context.lineWidth = 2;
    for (let slat = 1; slat < 5; slat += 1) {
      const x = player.x + (slat / 5) * player.width;
      context.beginPath();
      context.moveTo(x, player.y + 8);
      context.lineTo(x - 4 + (slat / 5) * 8, player.y + player.height - 2);
      context.stroke();
    }
  }

  function drawTargetBanner(state) {
    const x = (FIELD.width - TARGET_PANEL.width) / 2;
    const y = 10;
    roundRect(x, y, TARGET_PANEL.width, TARGET_PANEL.height, 12);
    context.fillStyle = PALETTE.panel;
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text('RHYME WITH', FIELD.width / 2, y + 26, 18, PALETTE.muted, 'center', true);
    text(state.targetWord, FIELD.width / 2, y + 72, 46, PALETTE.gold, 'center', true);
    text(`${roundLabel(state.round)}  •  ${state.roundCaught}/${ROUND_TARGET} caught`, FIELD.width / 2, y + 98, 18, PALETTE.text, 'center');
  }

  function drawHud(state) {
    // Score, streak and lives live in the ground strip at the bottom, where no falling word
    // can ever cover them; the top of the screen belongs to the target banner alone.
    context.textBaseline = 'middle';
    const stripY = FIELD.groundY + 28;
    text(scoreLabel(state.score), 24, stripY, 26, PALETTE.text, 'left', true);
    text(streakLabel(state.streak), 200, stripY, 22, state.streak >= 3 ? PALETTE.rhyme : PALETTE.muted, 'left', true);
    let heartsText = '';
    for (let life = 0; life < LIVES; life += 1) heartsText += life < state.lives ? HEART : '·';
    text(heartsText, FIELD.width - 24, stripY, 26, PALETTE.trap, 'right');
    text('Lives', FIELD.width - 118, stripY, 20, PALETTE.muted, 'right');
    drawTargetBanner(state);
  }

  function drawFeedback(state) {
    const feedback = state.feedback;
    if (feedback.t <= 0) return;
    const alpha = Math.min(1, feedback.t / 0.6);
    context.save();
    context.globalAlpha = alpha;
    context.textBaseline = 'alphabetic';
    text(feedback.text, FIELD.width / 2, 330, 52, feedback.color, 'center', true);
    if (feedback.sub) text(feedback.sub, FIELD.width / 2, 368, 22, PALETTE.text, 'center');
    context.restore();
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'Words are falling. Catch the ones that RHYME.',
    'Dodge the rest — one wrong catch costs a life.',
    'Catch 8 rhymes to clear a round. Streaks multiply points.',
    'Move with ← → or A D. Mouse steers too. P pauses.',
    'Example: rhyme with NIGHT — catch BRIGHT, dodge GREEN.',
    '',
  ];
  const PAUSED_LINES = ['The words will wait for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (state.flash > 0) {
      context.fillStyle = `rgba(229, 83, 75, ${0.15 * state.flash})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('Rhyme Rush', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state);
    drawFeedback(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      const judged = state.caughtRhyme + state.caughtTrap + state.missedRhyme;
      const accuracy = judged === 0 ? 100 : Math.round((state.caughtRhyme / judged) * 100);
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      OVER_LINES[2] = `Rhymes caught ${state.caughtRhyme}  •  Best streak ×${state.bestStreak}  •  Accuracy ${accuracy}%`;
      drawPanel('Game over', OVER_LINES, 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** A client x in CSS pixels, converted to a playfield x the net can steer toward. */
    clientToField(clientX) {
      const ratio = window.devicePixelRatio || 1;
      return (clientX * ratio - view.x) / view.scale;
    },
  };
}
