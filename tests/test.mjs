import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
};
const cards = (str) => str.trim().split(/\s+/).map((c) => ({ r: { T: 10, J: 11, Q: 12, K: 13, A: 14 }[c[0]] || Number(c[0]), s: c[1] }));
const { evaluate7, decideAI, AI_ROSTER } = await import('../src/poker.js');
const { handTotal } = await import('../src/blackjack.js');
const state = await import('../src/state.js');

// Poker hand ranks
assert.equal(evaluate7(cards('As Ks Qs Js Ts 2d 3c')).cat, 8, 'royal flush');
assert.equal(evaluate7(cards('7h 7d 7c 7s 2h 3d 9c')).cat, 7, 'quads');
assert.equal(evaluate7(cards('8h 8d 8c 4s 4h 3d 9c')).cat, 6, 'full house');
assert.equal(evaluate7(cards('Ah 9h 7h 4h 2h 3d Kc')).cat, 5, 'flush');
assert.equal(evaluate7(cards('5d 6c 7h 8s 9d Ac Kd')).cat, 4, 'straight');
assert.equal(evaluate7(cards('Ad 2c 3h 4s 5d Kd Qc')).name, 'STRAIGHT', 'wheel straight');
assert.equal(evaluate7(cards('Ah 2c 3h 4s 5d Kd Kc')).cat, 4, 'wheel beats pair');
assert.equal(evaluate7(cards('Ah Ad Ac 4s 9h 3d Kc')).cat, 3, 'trips');
assert.equal(evaluate7(cards('Ah Ad 4c 4s 9h 3d Kc')).cat, 2, 'two pair');
assert.equal(evaluate7(cards('Ah Ad 4c 6s 9h 3d Kc')).cat, 1, 'pair');
assert.equal(evaluate7(cards('Ah Kd 4c 6s 9h 3d 2c')).cat, 0, 'high card');
assert.ok(evaluate7(cards('As Ks Qs Js Ts 2d 3c')).score > evaluate7(cards('7h 7d 7c 7s 2h 3d 9c')).score);
// split pot comparison
assert.equal(evaluate7(cards('Ah Kd Qc Js 9h 3d 2c')).score, evaluate7(cards('Ad Kh Qs Jc 9d 3h 2s')).score, 'equal hands');

// Blackjack totals
assert.deepEqual(handTotal([{ r: 14 }, { r: 13 }]), { total: 21, soft: true });
assert.deepEqual(handTotal([{ r: 14 }, { r: 14 }, { r: 9 }]), { total: 21, soft: true });
assert.deepEqual(handTotal([{ r: 14 }, { r: 14 }, { r: 9 }, { r: 5 }]), { total: 16, soft: false });
assert.equal(handTotal([{ r: 10 }, { r: 9 }, { r: 5 }]).total, 24);

// AI actions are legal shapes
for (const p of AI_ROSTER) {
  const act = decideAI({ hole: [{ r: 14, s: 's' }, { r: 14, s: 'h' }], board: [], street: 0, toCall: 10, pot: 30, minRaise: 20, stack: 600, bet: 0, personality: p, raiseCount: 0 });
  assert.ok(['fold', 'check', 'call', 'raise', 'allin'].includes(act.type));
}

// State economy & progression
state.resetProgress();
assert.equal(state.getSave().money, 0);
assert.equal(state.isOpen('chess'), true);
assert.equal(state.isOpen('poker'), false);
assert.equal(state.buildRoom('poker'), false, 'cannot build with $0');
state.recordResult('chess', true, 150);
assert.equal(state.getSave().money, 150);
assert.equal(state.getSave().stats.chess.streak, 1);
assert.equal(state.buildRoom('poker'), true);
assert.equal(state.getSave().money, 0);
assert.equal(state.isOpen('poker'), true);
state.recordResult('poker', false, 0);
assert.equal(state.getSave().stats.poker.losses, 1);
assert.equal(state.getSave().stats.poker.streak, 0);
state.recordResult('chess', true, 150);
state.recordResult('chess', true, 150);
state.addMoney(150, 'test');
assert.equal(state.buildRoom('blackjack'), true);
state.addMoney(400, 'test');
assert.equal(state.buildRoom('sniper'), true);
assert.equal(state.getSave().money, 200);
assert.equal(state.formatMoney(1234), '$1,234');
console.log('ALL TESTS PASSED');
