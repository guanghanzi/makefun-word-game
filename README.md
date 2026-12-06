# Word Café

[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/guanghanzi/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/guanghanzi/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game for make.fun's "Build a Word Game People Want to Play"
bounty: https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01
Repository: https://github.com/guanghanzi/makefun-word-game

## The game

Customers at the Word Café don't order food — they order **words**, each with
a picky rule attached: *a word containing "OO"*, *ending in "ING"*, *with a
double letter*, *with no letter repeated*, *that reads the same backwards*…

You spell a word from the letter tiles on your rack and serve it before the
75-second clock runs out. Any word in the game's dictionary that fits the
order counts — there is never just one right answer, and the rack is always
stocked so at least one word works.

## Rules

- A shift is **10 orders**. Serve a word to score: **10 points per letter**,
  plus the order's bonus (harder rules pay more — a palindrome pays +40),
  plus a speed tip of 1 point per 3 seconds left on the clock.
- A serve that is not in the dictionary, or does not fit the order's rule,
  is a **strike**. Three strikes and the customer walks out; the clock
  reaching zero does the same.
- **Streaks:** from a streak of 3 serves in a row, every serve pays +25.
- **Shuffle** re-deals your rack (2 per shift). **Let them go** skips an
  order (2 per shift).
- At the end of the shift you earn a chef title, from *Dishwasher
  (affectionate)* to *Master Word Chef*.

## Controls

- **Mouse:** click rack tiles to build the word, click a plated tile to
  take it back, click the buttons to serve, clear, shuffle or skip.
- **Keyboard:** type letters to build, **Backspace** deletes, **Enter**
  serves, **Esc** clears the plate.

## The wordplay at its heart

Most word games ask for one hidden word. Word Café asks for a *kind* of word:
the fun is in searching your vocabulary — and the rack — for any word that
satisfies a constraint, then deciding whether to bank a quick short word or
gamble the clock on a longer, better-paid one. Every order is generated from
a hidden solution word in the game's hand-picked dictionary, so a round is
always fair and always solvable.

## Run it locally

The game is plain static files under `game/` — no build step, no network.
Serve the folder and open it in a desktop browser:

```
node serve.ts            # then open http://localhost:8123
```

(`serve.ts` and `main.ts` run on Node 22, standard library only.)

## Hand-in

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` there with make.fun's `buildDossier` library
(`vendor/makefun-game.ts`, copied unchanged from the bounty kit):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game in a browser,
taken with the game's own screenshot modes (`game/index.html?shot=start`,
`?shot=play&seed=7`, `?shot=end&seed=7`; see `shots.json`).

## Layout

- `game/index.html` — the page: start/how-to screen, play screen, end screen
- `game/style.css` — the café's look
- `game/src/words.js` — the hand-picked dictionary (acceptance + solutions)
- `game/src/orders.js` — the order constraints and their checks
- `game/src/rack.js` — the letter rack, built around a solution word
- `game/src/game.js` — the game itself: state, scoring, clock, input

## License

MIT — see `LICENSE`.
