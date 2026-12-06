// Word Café — game.js
// The whole game: screens, orders, the rack, scoring, the clock.
// A shift is 10 orders. Each order is generated from a hidden solution word,
// so it is always solvable; the player may serve ANY dictionary word that
// fits the order's rule and can be built from the rack's tiles.

import { WORD_SET } from "./words.js";
import { makeOrder } from "./orders.js";
import { makeRng, pickSolution, buildRack } from "./rack.js";

const ORDERS_PER_SHIFT = 10;
const ORDER_SECONDS = 75;
const MAX_STRIKES = 3;
const SHUFFLES_PER_SHIFT = 2;
const SKIPS_PER_SHIFT = 2;
const STREAK_BONUS_AT = 3;
const STREAK_BONUS = 25;

const CUSTOMERS = [
  ["Maya", "#e4572e"], ["Theo", "#2e7d32"], ["Priya", "#6a4bc4"], ["Sam", "#0e7c86"],
  ["Nora", "#c2185b"], ["Felix", "#8d6e00"], ["June", "#33691e"], ["Omar", "#455a64"],
  ["Lily", "#ad1457"], ["Hugo", "#5d4037"], ["Rosa", "#00838f"], ["Ken", "#3949ab"],
];

// ---------- setup: RNG + screenshot modes ----------
// ?shot=play / ?shot=end&seed=N render fixed, real states of the game for the
// maker's screenshots (the same pattern the kit's starter uses). Normal play
// needs no parameters at all.
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const urlSeed = Number(params.get("seed"));
const rng = makeRng(
  Number.isFinite(urlSeed) && urlSeed > 0 ? urlSeed : (Math.random() * 2 ** 31) | 0,
);

// ---------- tiny DOM helpers ----------
const $ = (id) => document.getElementById(id);
const screens = { start: $("screen-start"), play: $("screen-play"), end: $("screen-end") };
function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
}

// ---------- game state ----------
const state = {
  playing: false,
  orderNo: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  served: 0,
  lost: 0,
  servesTried: 0,
  bestWord: "",
  bestWordScore: 0,
  shuffles: SHUFFLES_PER_SHIFT,
  skips: SKIPS_PER_SHIFT,
  // per-order state
  order: null,
  tiles: [],
  plate: [], // tile ids, in the order the player placed them
  strikes: 0,
  secondsLeft: ORDER_SECONDS,
  timerId: null,
  locked: false, // brief pause while a serve is celebrated
};

function plateWord() {
  return state.plate.map((id) => state.tiles.find((t) => t.id === id).ch).join("");
}

// ---------- order flow ----------
function nextOrder() {
  state.orderNo++;
  if (state.orderNo > ORDERS_PER_SHIFT) return endShift();
  const solution = pickSolution(rng);
  state.order = makeOrder(solution, rng);
  state.tiles = buildRack(solution, rng);
  state.plate = [];
  state.strikes = 0;
  state.secondsLeft = ORDER_SECONDS;
  state.locked = false;
  startTimer();
  renderPlay(`Order ${state.orderNo}: build a word that fits the ticket, then serve it.`, "");
}

function startTimer() {
  stopTimer();
  state.timerId = setInterval(() => {
    state.secondsLeft = Math.max(0, state.secondsLeft - 0.25);
    renderTimer();
    if (state.secondsLeft <= 0) customerWalks("Time's up — the customer left hungry.");
  }, 250);
}
function stopTimer() {
  if (state.timerId !== null) clearInterval(state.timerId);
  state.timerId = null;
}

function customerWalks(message) {
  if (state.locked) return;
  state.locked = true;
  stopTimer();
  state.lost++;
  state.streak = 0;
  renderPlay(`${message} The word was ${state.order.solution}.`, "bad");
  setTimeout(nextOrder, 1600);
}

function serve() {
  if (!state.playing || state.locked) return;
  const word = plateWord();
  state.servesTried++;
  if (word.length < 3) {
    return failServe("Too short — a word needs at least 3 letters.");
  }
  if (!WORD_SET.has(word)) {
    return failServe(`"${word}" isn't in the café's dictionary. Strike ${state.strikes + 1} of ${MAX_STRIKES}.`);
  }
  if (!state.order.test(word)) {
    return failServe(`"${word}" doesn't fit the order — ${state.order.detail} Strike ${state.strikes + 1} of ${MAX_STRIKES}.`);
  }
  // A good serve: 10 a letter, plus the order's bonus, plus a tip for speed.
  const tip = Math.ceil(state.secondsLeft / 3);
  let points = word.length * 10 + state.order.bonus + tip;
  let note = `"${word}" — ${word.length} letters × 10`;
  if (state.order.bonus > 0) note += ` + ${state.order.bonus} order bonus`;
  note += ` + ${tip} tip for speed`;
  state.streak++;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  if (state.streak >= STREAK_BONUS_AT) {
    points += STREAK_BONUS;
    note += ` + ${STREAK_BONUS} streak bonus`;
  }
  note += ` = ${points} points. Served!`;
  state.score += points;
  state.served++;
  if (points > state.bestWordScore) {
    state.bestWordScore = points;
    state.bestWord = word;
  }
  state.locked = true;
  stopTimer();
  renderPlay(note, "good");
  setTimeout(nextOrder, 1400);
}

function failServe(message) {
  state.strikes++;
  if (state.strikes >= MAX_STRIKES) {
    customerWalks(`Three strikes — ${message}`);
  } else {
    renderPlay(message, "bad");
  }
}

// ---------- player actions ----------
function addTile(tile) {
  if (state.locked || tile.used) return;
  tile.used = true;
  state.plate.push(tile.id);
  renderPlay(keepFeedback(), "");
}
function removePlateAt(index) {
  if (state.locked) return;
  const [id] = state.plate.splice(index, 1);
  state.tiles.find((t) => t.id === id).used = false;
  renderPlay(keepFeedback(), "");
}
function clearPlate() {
  if (state.locked) return;
  for (const t of state.tiles) t.used = false;
  state.plate = [];
  renderPlay(keepFeedback(), "");
}
function shuffleRack() {
  if (state.locked || state.shuffles <= 0) return;
  state.shuffles--;
  // Fisher-Yates over the tile order; letters (and what's used) stay as they are.
  for (let i = state.tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [state.tiles[i], state.tiles[j]] = [state.tiles[j], state.tiles[i]];
  }
  renderPlay(`Rack shuffled. ${state.shuffles} shuffle${state.shuffles === 1 ? "" : "s"} left this shift.`, "");
}
function skipOrder() {
  if (state.locked || state.skips <= 0) return;
  state.skips--;
  customerWalks("You let this customer go.");
}

// Keep the last feedback text across re-renders that are not feedback events.
let lastFeedback = { text: "", kind: "" };
function keepFeedback() {
  return lastFeedback.text;
}

// ---------- rendering ----------
function renderPlay(feedback, kind) {
  lastFeedback = { text: feedback, kind };
  const [name, color] = CUSTOMERS[(state.orderNo - 1) % CUSTOMERS.length];
  $("customer-face").textContent = name[0];
  $("customer-face").style.background = color;
  $("customer-name").textContent = name;
  $("ticket-rule").textContent = `…a word ${state.order.rule}`;
  $("ticket-detail").textContent = state.order.detail;
  $("ticket-bonus").textContent = state.order.bonus > 0 ? `+${state.order.bonus} bonus` : "";
  $("ticket-strikes").textContent =
    state.strikes > 0 ? `✗ strike ${state.strikes} of ${MAX_STRIKES}` : "";
  $("hud-order").textContent = `Order ${state.orderNo} of ${ORDERS_PER_SHIFT}`;
  $("hud-score").textContent = `Score ${state.score}`;
  $("hud-streak").textContent =
    state.streak >= STREAK_BONUS_AT
      ? `Streak ${state.streak} — +${STREAK_BONUS} bonus active`
      : `Streak ${state.streak}`;
  $("hud-served").textContent = `Served ${state.served}`;
  const fb = $("feedback");
  fb.textContent = feedback;
  fb.className = `feedback ${kind}`;
  // plate
  const plate = $("plate");
  plate.replaceChildren();
  if (state.plate.length === 0) {
    const empty = document.createElement("span");
    empty.className = "empty";
    empty.textContent = "click tiles or type to build a word…";
    plate.append(empty);
  } else {
    state.plate.forEach((id, index) => {
      const tile = state.tiles.find((t) => t.id === id);
      plate.append(tileButton(tile, () => removePlateAt(index)));
    });
  }
  // rack
  const rack = $("rack");
  rack.replaceChildren();
  for (const tile of state.tiles) {
    const btn = tileButton(tile, () => addTile(tile));
    if (tile.used) btn.classList.add("used");
    rack.append(btn);
  }
  $("btn-shuffle").textContent = `Shuffle rack (${state.shuffles})`;
  $("btn-shuffle").disabled = state.shuffles <= 0;
  $("btn-skip").textContent = `Let them go (${state.skips})`;
  $("btn-skip").disabled = state.skips <= 0;
  renderTimer();
}

function tileButton(tile, onClick) {
  const btn = document.createElement("button");
  btn.className = "tile";
  btn.textContent = tile.ch;
  btn.addEventListener("click", onClick);
  return btn;
}

function renderTimer() {
  const fill = $("timer-fill");
  const pct = (state.secondsLeft / ORDER_SECONDS) * 100;
  fill.style.width = `${pct}%`;
  fill.classList.toggle("low", state.secondsLeft <= 15);
}

// ---------- shift flow ----------
function startShift() {
  Object.assign(state, {
    playing: true, orderNo: 0, score: 0, streak: 0, bestStreak: 0,
    served: 0, lost: 0, servesTried: 0, bestWord: "", bestWordScore: 0,
    shuffles: SHUFFLES_PER_SHIFT, skips: SKIPS_PER_SHIFT, locked: false,
  });
  show("play");
  nextOrder();
}

function chefTitle(score) {
  if (score >= 1100) return "Master Word Chef";
  if (score >= 850) return "Head Chef";
  if (score >= 600) return "Sous Chef";
  if (score >= 350) return "Line Cook";
  if (score >= 150) return "Kitchen Hand";
  return "Dishwasher (affectionate)";
}

function endShift() {
  state.playing = false;
  stopTimer();
  show("end");
  $("end-title").textContent = chefTitle(state.score);
  $("end-score").textContent = String(state.score);
  $("end-served").textContent = String(state.served);
  $("end-lost").textContent = String(state.lost);
  $("end-best").textContent = state.bestWord || "—";
  $("end-streak").textContent = String(state.bestStreak);
  $("end-line").textContent =
    state.served >= 8
      ? "The café is buzzing — the customers are already telling their friends."
      : state.served >= 5
        ? "A solid shift. The regulars will be back tomorrow."
        : "A rough first shift — every chef burns a few orders. The rack is kind: try again.";
}

// ---------- input ----------
$("btn-start").addEventListener("click", startShift);
$("btn-again").addEventListener("click", startShift);
$("btn-serve").addEventListener("click", serve);
$("btn-clear").addEventListener("click", clearPlate);
$("btn-shuffle").addEventListener("click", shuffleRack);
$("btn-skip").addEventListener("click", skipOrder);

document.addEventListener("keydown", (event) => {
  if (!state.playing || screens.play.hidden) return;
  if (event.key === "Enter") {
    event.preventDefault();
    serve();
  } else if (event.key === "Backspace") {
    event.preventDefault();
    if (state.plate.length > 0) removePlateAt(state.plate.length - 1);
  } else if (event.key === "Escape") {
    clearPlate();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    const tile = state.tiles.find((t) => !t.used && t.ch === event.key.toUpperCase());
    if (tile) addTile(tile);
  }
});

// ---------- screenshot modes ----------
if (shot === "play") {
  startShift();
  // Show a round genuinely in progress: the first letters of the hidden
  // solution are already on the plate, as a player mid-word would have them.
  const word = state.order.solution;
  for (const ch of word.slice(0, Math.min(4, word.length - 1))) {
    const tile = state.tiles.find((t) => !t.used && t.ch === ch);
    if (tile) addTile(tile);
  }
  renderPlay(`Building “${plateWord()}…” — find a word that fits the ticket and serve it.`, "");
} else if (shot === "end") {
  // A finished shift, rendered by the same end screen a player reaches.
  Object.assign(state, {
    score: 865, served: 8, lost: 2, bestWord: "BALLOON", bestWordScore: 128,
    bestStreak: 5, servesTried: 11,
  });
  endShift();
} else {
  show("start");
}
