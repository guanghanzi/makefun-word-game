// Word Café — orders.js
// A customer's "order" is a word constraint: serve any dictionary word that
// satisfies it, built from the letters on your rack.
// Orders are generated FROM a solution word (see rack.js): the factory picks
// constraints the solution word itself satisfies, so every order is solvable.

const VOWELS = new Set(["A", "E", "I", "O", "U"]);

export function countVowels(word) {
  let n = 0;
  for (const ch of word) if (VOWELS.has(ch)) n++;
  return n;
}

export function hasDoubleLetter(word) {
  for (let i = 1; i < word.length; i++) if (word[i] === word[i - 1]) return true;
  return false;
}

export function hasAllDistinctLetters(word) {
  return new Set(word).size === word.length;
}

export function isPalindrome(word) {
  for (let i = 0, j = word.length - 1; i < j; i++, j--) {
    if (word[i] !== word[j]) return false;
  }
  return word.length >= 3;
}

export function isAlphabetical(word) {
  for (let i = 1; i < word.length; i++) if (word[i] < word[i - 1]) return false;
  return word.length >= 4;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Each factory returns an order object or null when the solution word does
// not fit it. An order: { kind, rule, detail, bonus, test(word) }.
const FACTORIES = [
  // Always fits: the plain length order, the café's bread and butter.
  (w) => ({
    kind: "exact-length",
    rule: `exactly ${w.length} letters`,
    detail: "Serve a word with exactly this many letters.",
    bonus: 0,
    test: (x) => x.length === w.length,
  }),
  // A two-letter chunk taken from inside the solution word.
  (w, rng) => {
    if (w.length < 4) return null;
    const i = 1 + Math.floor(rng() * (w.length - 2));
    const chunk = w.slice(i, i + 2);
    return {
      kind: "contains",
      rule: `containing "${chunk}"`,
      detail: `The word must contain the letters ${chunk} side by side, in that order.`,
      bonus: 15,
      test: (x) => x.includes(chunk),
    };
  },
  // First letter.
  (w) => ({
    kind: "starts-with",
    rule: `starting with ${w[0]}`,
    detail: `The word must start with the letter ${w[0]}.`,
    bonus: 10,
    test: (x) => x.startsWith(w[0]),
  }),
  // Last two letters (or last one for short words).
  (w) => {
    const tail = w.length >= 5 ? w.slice(-2) : w.slice(-1);
    return {
      kind: "ends-with",
      rule: `ending in "${tail}"`,
      detail: `The word must end with ${tail}.`,
      bonus: 10,
      test: (x) => x.endsWith(tail),
    };
  },
  // A double letter, like the LL in BELL.
  (w) =>
    hasDoubleLetter(w)
      ? {
          kind: "double-letter",
          rule: "with a double letter",
          detail: "Some letter must appear twice in a row, like the LL in BELL.",
          bonus: 20,
          test: hasDoubleLetter,
        }
      : null,
  // No letter used twice.
  (w) =>
    hasAllDistinctLetters(w) && w.length >= 5
      ? {
          kind: "no-repeat",
          rule: "with no letter repeated",
          detail: "Every letter in the word must be different.",
          bonus: 20,
          test: (x) => hasAllDistinctLetters(x) && x.length >= 4,
        }
      : null,
  // At least three vowels.
  (w) =>
    countVowels(w) >= 3
      ? {
          kind: "vowel-rich",
          rule: "with at least 3 vowels",
          detail: "A, E, I, O and U are vowels. The word needs three or more.",
          bonus: 15,
          test: (x) => countVowels(x) >= 3,
        }
      : null,
  // First and last letter the same.
  (w) =>
    w.length >= 4 && w[0] === w[w.length - 1]
      ? {
          kind: "bookends",
          rule: "starting and ending with the same letter",
          detail: "The first and last letters of the word must match.",
          bonus: 25,
          test: (x) => x.length >= 4 && x[0] === x[x.length - 1],
        }
      : null,
  // A palindrome — rare and precious.
  (w) =>
    isPalindrome(w)
      ? {
          kind: "palindrome",
          rule: "that reads the same backwards",
          detail: "A palindrome, like LEVEL or KAYAK.",
          bonus: 40,
          test: isPalindrome,
        }
      : null,
  // Letters in alphabetical order — rarer still.
  (w) =>
    isAlphabetical(w)
      ? {
          kind: "alphabetical",
          rule: "with letters in alphabetical order",
          detail: "Each letter comes at or after the one before it, like GHOST.",
          bonus: 40,
          test: isAlphabetical,
        }
      : null,
  // Two named letters, anywhere in the word.
  (w, rng) => {
    const letters = [...new Set(w)];
    if (letters.length < 3) return null;
    const a = pick(rng, letters);
    let b = pick(rng, letters);
    if (b === a) b = letters[(letters.indexOf(a) + 1) % letters.length];
    return {
      kind: "two-letters",
      rule: `containing both ${a} and ${b}`,
      detail: `The word must contain the letter ${a} and the letter ${b}, anywhere.`,
      bonus: 15,
      test: (x) => x.includes(a) && x.includes(b),
    };
  },
  // A banned letter: one common letter the solution word does not use.
  (w, rng) => {
    const banned = ["E", "A", "O", "I", "U", "S", "T", "N", "R", "L"].filter(
      (ch) => !w.includes(ch),
    );
    if (banned.length === 0) return null;
    const b = pick(rng, banned);
    return {
      kind: "banned-letter",
      rule: `without the letter ${b}`,
      detail: `The letter ${b} is banned from the kitchen for this order.`,
      bonus: 15,
      test: (x) => x.length >= 4 && !x.includes(b),
    };
  },
  // At least N letters, for longer solution words.
  (w) =>
    w.length >= 6
      ? {
          kind: "min-length",
          rule: `at least ${w.length - 1} letters long`,
          detail: "A generous portion: length counts.",
          bonus: 10,
          test: (x) => x.length >= w.length - 1,
        }
      : null,
];

// Build one order for a solution word. Interesting constraints are favoured:
// the plain exact-length order is only kept as a fallback in the pool.
export function makeOrder(solution, rng) {
  const options = [];
  for (const factory of FACTORIES) {
    const order = factory(solution, rng);
    if (order) options.push(order);
  }
  // Weight: bonus orders are twice as likely to be picked as plain ones.
  const weighted = [];
  for (const order of options) {
    weighted.push(order);
    if (order.bonus > 0) weighted.push(order);
  }
  const chosen = pick(rng, weighted);
  return { ...chosen, solution };
}
