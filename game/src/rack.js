// Word Café — rack.js
// The rack: the letter tiles a player builds words from.
// A rack is always built around a solution word — its letters go in first,
// then a few filler letters are added — so the round's order is solvable.

import { SOLUTION_WORDS } from "./words.js";

// A small deterministic RNG (mulberry32). Normal play seeds it from
// Math.random; the screenshot modes seed it from the page URL so the
// screenshots always show the same, real game state.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Filler letters are drawn from the letters real words are made of,
// weighted towards the common ones, so a rack never strands the player
// with nothing but Qs and Zs.
const FILLER_BAG =
  "EEEEEEEEAAAAAAAIIIIIIOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ";

export function pickSolution(rng) {
  return SOLUTION_WORDS[Math.floor(rng() * SOLUTION_WORDS.length)];
}

// Build a rack for one solution word: the word's letters plus filler,
// 10 to 12 tiles in total, shuffled.
export function buildRack(solution, rng) {
  const letters = [...solution];
  const target = Math.min(12, Math.max(10, solution.length + 4));
  while (letters.length < target) {
    letters.push(FILLER_BAG[Math.floor(rng() * FILLER_BAG.length)]);
  }
  return shuffle(letters, rng).map((ch, i) => ({
    id: i,
    ch,
    used: false,
  }));
}

// Can this word be built from these tiles? (Each tile used at most once.)
export function canBuild(word, tiles) {
  const pool = new Map();
  for (const t of tiles) pool.set(t.ch, (pool.get(t.ch) || 0) + 1);
  for (const ch of word) {
    const left = pool.get(ch) || 0;
    if (left === 0) return false;
    pool.set(ch, left - 1);
  }
  return true;
}
