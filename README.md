[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/AhmadTurki182/word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/AhmadTurki182/word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Rhyme Rush

A word game for make.fun's **Build a Word Game People Want to Play** bounty:
words rain down five lanes, and you catch only the ones that rhyme with the big
word at the top — then dodge the rest. The twist is the judgment itself: every
falling tile looks the same, so the only way to tell a rhyme from a trap is to
read the word and hear it. Catch 8 rhymes to clear a round, then a new target
word falls faster. Streaks multiply the points; one wrong catch costs a life.

## The wordplay

Twelve rhyme families live in `game/src/words.js` — IGHT, AY, OP, EEN, OG, AT,
IN, ALL, ORE, EAP, UMP, ICE — twelve words each. Two words rhyme exactly when
they share a family, so the game needs no dictionary and no network. The traps
are lookalikes from other families: GREEN falling under a SLEEP target, BALL
under BORE. Near-rhymes are the whole game.

## How to play

- **← → or A / D** — steer the net left and right.
- **Mouse** — the net follows the pointer.
- **P or Esc** — pause. **Space / Enter / click** — start, restart.
- Catch a rhyme: +10 × streak (up to ×5). Catch 8 rhymes: round clear, +50.
- Catch a word that does not rhyme: lose a life and the streak. 3 lives.
- Let a rhyme hit the ground: the streak is lost, no life lost.

## How it is built

- `game/src/world.js` — the rules and state, no drawing, no browser.
- `game/src/words.js` — the twelve rhyme families and the deck they deal from.
- `game/src/render.js` — canvas drawing: title, play, pause, game over.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/shots.js` — the staged scenes behind `?shot=start|play|play2|end`.
- `game/src/main.js` — boot and the one loop.
- `game/src/config.js`, `game/src/random.js` — tuning, colours, seeded random.
