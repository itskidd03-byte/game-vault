// Shared helpers for Expansion 2: 4 difficulties, personal bests, daily challenges,
// tournaments, timers and consistent results.

import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, eliminationConsequence, consequenceHtml, shake, flashEl } from './exp-common.js';

export { state, el, frame, intro, result, consequenceHtml, shake, flashEl };

export const DIFF4 = [
  { id: 'easy', label: 'EASY', mult: 0.6 },
  { id: 'medium', label: 'MEDIUM', mult: 1 },
  { id: 'hard', label: 'HARD', mult: 1.5 },
  { id: 'insane', label: 'INSANE', mult: 2.2 },
];
export const DIFFMAP = Object.fromEntries(DIFF4.map((d) => [d.id, d]));
export const diffLabel = (id) => DIFFMAP[id]?.label || 'MEDIUM';

export const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Timer bag: every timer made here is cleared by the returned cleanup function.
export function makeBag() {
  const timers = new Set();
  const intervals = new Set();
  const after = (fn, ms) => {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
    return t;
  };
  const every = (fn, ms) => {
    const t = setInterval(fn, ms);
    intervals.add(t);
    return t;
  };
  const stop = (t) => { clearTimeout(t); clearInterval(t); timers.delete(t); intervals.delete(t); };
  const clearAll = () => { timers.forEach(clearTimeout); intervals.forEach(clearInterval); timers.clear(); intervals.clear(); };
  return { after, every, stop, clearAll };
}

export function coinHtml(face = 'H', cls = '', design = null) {
  const d = design || state.getSave().exp2?.coinDesign || 'classic';
  const f = String(face);
  return `<div class="c3d c3d-${d} ${cls}"><div class="c3d-face c3d-front"><span>${f}</span></div><div class="c3d-face c3d-back"><span>${f === 'H' ? 'T' : f === 'T' ? 'H' : '♦'}</span></div></div>`;
}

// Build the room shell and intro for a normal Expansion 2 game. Returns helpers.
export function setupRoom(stage, ctx, gameId, { kicker, text, rules, body, onStart, initialDiff = 'medium', heading, hideGambler = false, beforeStart = null }) {
  const ui = frame(stage, gameId, body, { kicker, heading, hideGambler });
  let diff = initialDiff;
  const payout = () => Math.round(state.GAME_INFO[gameId].payout * DIFFMAP[diff].mult);
  intro(stage, ui, {
    gameId, text, rules,
    diffs: DIFF4, initialDiff: diff,
    onDiff: (d) => { diff = d; },
    onStart: () => onStart({ diff, cfg: DIFFMAP[diff], payout: payout() }),
  });
  const button = el(stage, 'x-start');
  if (button && beforeStart) beforeStart(button);
  return { ui, diff: () => diff, cfg: () => DIFFMAP[diff], payout, root: ui.root, bag: makeBag(), stage };
}

// Finish a normal Expansion 2 game: pays scaled reward, records best/daily/achievements.
export function finishGame(stage, ctx, ui, gameId, { won, heading, text, basePay = state.GAME_INFO[gameId].payout, diff = 'medium', score = null, extraHtml = '', onAgain, consequence = null, eliminated = false, severity = 1, noConsequence = false }) {
  const cfg = DIFFMAP[diff] || DIFFMAP.medium;
  let payout = won ? Math.round(basePay * cfg.mult) : 0;
  if (ctx.house && won) payout = Math.round(payout * 8) + 4000;
  let cons = consequence;
  const recordId = ctx.house ? 'house' : gameId;
  if (won) {
    ctx.audio?.sfx?.win?.();
    ctx.record(recordId, true, payout);
    state.recordBest(recordId, ctx.house ? payout : (score ?? payout), diff);
    state.markDaily(recordId, diff);
  } else {
    ctx.audio?.sfx?.lose?.();
    if (!cons && !noConsequence) cons = loseConsequence(gameId, Math.min(3, Math.max(1, Math.round(severity))));
    ctx.record(recordId, false, 0);
  }
  result(stage, ui, { gameId, won, heading, text, payout, consequence: cons || undefined, eliminated, extraHtml, onAgain });
  return { payout, consequence: cons };
}

// Show the entry-fee gate for tournaments. Returns true if the player can enter.
export function tournamentEntry(stage, ctx, gameId, fee, ui) {
  const save = state.getSave();
  if (fee > 0 && save.money < fee) {
    ui.showOverlay(`
      <div class="xcard xresult lose">
        <div class="kicker">TOURNAMENT · ${state.GAME_INFO[gameId].name}</div>
        <h2>ENTRY FEE ${state.formatMoney(fee)}</h2>
        <p>You have ${state.formatMoney(save.money)}. Win a few Mind or Money rooms first, then come back to the table.</p>
        <div class="xcard-actions"><button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button></div>
      </div>`);
    el(stage, 'x-leave').onclick = () => document.getElementById('btn-game-back')?.click();
    return false;
  }
  return true;
}

// Generate an arithmetic sequence question: returns { q, answer, options }.
export function sequenceQuestion(diff = 'medium') {
  const hard = diff === 'hard' || diff === 'insane';
  const kind = hard ? pick(['arith', 'geom', 'square']) : pick(['arith', 'arith', 'geom']);
  let seq = [], ans = 0;
  if (kind === 'arith') {
    const a = randInt(2, 15), d = randInt(2, hard ? 12 : 6);
    seq = [a, a + d, a + 2 * d, a + 3 * d];
    ans = a + 4 * d;
  } else if (kind === 'geom') {
    const a = randInt(1, 5), r = randInt(2, hard ? 4 : 3);
    seq = [a, a * r, a * r * r, a * r * r * r];
    ans = a * r * r * r * r;
  } else {
    const a = randInt(1, 6);
    seq = [a * a, (a + 1) * (a + 1), (a + 2) * (a + 2), (a + 3) * (a + 3)];
    ans = (a + 4) * (a + 4);
  }
  const set = new Set([ans]);
  while (set.size < 4) {
    const v = Math.max(1, ans + randInt(-Math.max(3, Math.round(ans * 0.25)), Math.max(3, Math.round(ans * 0.25))));
    set.add(v);
  }
  return { q: seq.join(', ') + ', ?', answer: ans, options: shuffle([...set]) };
}

// Quick multiple-choice trivia for Flip-style side questions.
export function quickQuestion() {
  const q = pick(() => []); // placeholder replaced below
  return q;
}

export const FACT_QUESTIONS = [
  () => { const a = randInt(3, 12), b = randInt(3, 9); const ans = a * b; return { q: `${a} × ${b} = ?`, ans, options: shuffle([ans, ans + a, ans - b, ans + 2]) }; },
  () => { const a = randInt(2, 9), b = randInt(2, 9); const ans = a + b; return { q: `${a} + ${b} = ?`, ans, options: shuffle([ans, ans + 1, ans - 1, ans + 3]) }; },
  () => { const words = ['CIPHER', 'VAULT', 'COIN', 'RIDDLE', 'LOCK', 'LEDGER']; const w = pick(words); const ans = w.length; return { q: `How many letters are in ${w}?`, ans, options: shuffle([ans, ans + 1, ans - 1, ans + 2]) }; },
  () => { const list = shuffle([1, 2, 3, 4, 5]).slice(0, 4); const ans = Math.max(...list); return { q: `Which number is largest: ${list.join(', ')}?`, ans, options: shuffle(list) }; },
  () => { const ans = pick([0, 2, 4, 6, 8]); const opts = new Set([ans, 1, 3, 5, 7]); return { q: 'Which of these is an EVEN number?', ans, options: shuffle([...opts]).slice(0, 4) }; },
];

export function factQuestion() {
  return pick(FACT_QUESTIONS)();
}

export function makeTimer(seconds, onTick, onEnd) {
  let left = seconds * 1000;
  let last = performance.now();
  const interval = setInterval(() => {
    const now = performance.now();
    left -= now - last;
    last = now;
    if (left <= 0) { clearInterval(interval); onTick?.(0); onEnd?.(); return; }
    onTick?.(left);
  }, 100);
  return { add(ms) { left += ms; }, stop() { clearInterval(interval); }, left: () => left };
}

export { state as vaultState };
