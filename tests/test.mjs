import assert from 'node:assert/strict';
import { evaluate7, decideAI, AI_ROSTER } from '../src/poker.js';
import { handTotal } from '../src/blackjack.js';
import * as state from '../src/state.js';

function card(r, s = 's') { return { r, s }; }

// Poker hand ranks: royal flush beats everything
const royal = evaluate7([card(14), card(13), card(12), card(11), card(10)]);
const straight = evaluate7([card(9), card(8), card(7), card(6), card(5), card(2), card(3)]);
const pair = evaluate7([card(4), card(4), card(9), card(2), card(7), card(11), card(13)]);
const high = evaluate7([card(14), card(9), card(7), card(4), card(2), card(11), card(6)]);
assert.ok(royal.score > straight.score, 'royal flush beats straight');
assert.ok(straight.score > pair.score, 'straight beats pair');
assert.ok(pair.score > high.score, 'pair beats high card');
assert.equal(royal.name, 'Royal Flush');
assert.equal(pair.name, 'One Pair');

// Full house vs flush
const full = evaluate7([card(5), card(5), card(5), card(2), card(2), card(9), card(13)]);
const flush = evaluate7([card(14), card(10), card(8), card(5), card(2), card(3), card(3)]);
assert.ok(full.score > flush.score, 'full house beats flush');

// Blackjack hand totals
assert.deepEqual(handTotal([{ r: 14 }, { r: 9 }]), { total: 20, soft: true });
assert.deepEqual(handTotal([{ r: 14 }, { r: 14 }, { r: 9 }]), { total: 21, soft: true });
assert.deepEqual(handTotal([{ r: 14 }, { r: 14 }, { r: 9 }, { r: 5 }]), { total: 16, soft: false });
assert.deepEqual(handTotal([{ r: 10 }, { r: 9 }, { r: 7 }]), { total: 26, soft: false });

// AI roster personalities
assert.ok(AI_ROSTER.length >= 2);
for (const a of AI_ROSTER) assert.ok(a.name && a.style);

// Economy and room build flow (mock localStorage)
const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
state.load();
assert.equal(state.getSave().money, 0);
assert.equal(state.isOpen('chess'), true);
assert.equal(state.isOpen('poker'), false);
assert.equal(state.isOpen('blackjack'), false);
assert.equal(state.isOpen('sniper'), false);
assert.equal(state.buildRoom('poker'), false, 'cannot build with $0');
state.addMoney(150);
assert.equal(state.buildRoom('poker'), true, 'build poker for $150');
assert.equal(state.getSave().money, 0);
assert.equal(state.isOpen('poker'), true);
state.recordResult('chess', true, 150);
state.recordResult('chess', true, 150);
assert.equal(state.getSave().money, 300);
assert.equal(state.buildRoom('blackjack'), true, 'build blackjack for $250');
assert.equal(state.getSave().money, 50);
state.addMoney(400);
assert.equal(state.buildRoom('sniper'), true, 'build sniper for $400');
assert.equal(state.getSave().money, 50);
assert.equal(state.isOpen('sniper'), true);
assert.equal(state.getSave().stats.chess.wins, 2);
assert.equal(state.getSave().stats.chess.bestStreak, 2);
// persist round trip
const raw = store['gamevault-save-v1'];
assert.ok(raw.includes('"poker":true'));
state.resetProgress();
assert.equal(state.getSave().money, 0);
assert.equal(state.isOpen('poker'), false);

// AI action sanity
for (const a of AI_ROSTER) {
  const act = decideAI(a, { toCall: 20, pot: 60, stack: 500, strength: 0.7, street: 0 });
  assert.ok(['fold', 'call', 'raise', 'allin'].includes(act.type));
}

console.log('ALL TESTS PASSED');
