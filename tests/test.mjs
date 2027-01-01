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

// Expansion: 14 new games are registered and open, each with a gambler.
const consequences = await import('../src/consequences.js');
const gamblers = await import('../src/gamblers.js');
const { EXPANSION_ORDER, ALL_GAMES, GAME_INFO, VIP_WINS_REQUIRED, COSMETICS } = state;
assert.equal(EXPANSION_ORDER.length, 14, '14 expansion games');
for (const id of EXPANSION_ORDER) {
  assert.ok(GAME_INFO[id], `GAME_INFO has ${id}`);
  assert.equal(state.isOpen(id), true, `${id} is always open`);
  assert.ok(gamblers.GAME_GAMBLER[id], `${id} has a gambler`);
  assert.ok(gamblers.gamblerFor(id).name, `${id} gambler has a name`);
}
assert.equal(gamblers.GAMBLERS.length, 12, '12 gamblers');
for (const id of ALL_GAMES) assert.ok(gamblers.GAME_GAMBLER[id], `gambler mapped for ${id}`);
for (const c of COSMETICS) assert.ok(c.id && c.name && c.hint, 'cosmetic shape');

// Expansion modules each export their mount function.
const moduleFiles = {
  deathdice: 'mountDeathDice', roulettewheel: 'mountRouletteWheel', doubleornothing: 'mountDoubleOrNothing',
  fivecarddraw: 'mountFiveCardDraw', wheelofmisfortune: 'mountWheelOfMisfortune', armwrestling: 'mountArmWrestling',
  liarsdice: 'mountLiarsDice', executionchess: 'mountExecutionChess', lastmanstanding: 'mountLastManStanding',
  quickdraw: 'mountQuickDraw', gauntlet: 'mountGauntlet', glasswalk: 'mountGlassWalk',
  countdown: 'mountCountdown', pit: 'mountPit', vip: 'mountVipChampionship',
};
for (const [file, fn] of Object.entries(moduleFiles)) {
  const mod = await import(`../src/${file}.js`);
  assert.equal(typeof mod[fn], 'function', `${file} exports ${fn}`);
}

// Consequence engine: injuries change effects, health drops and recovery works.
state.resetProgress();
assert.equal(consequences.injuryCount(), 0);
const hand = consequences.applyInjury('hand', 1);
assert.equal(hand.type, 'hand');
assert.equal(consequences.injuryCount(), 1);
assert.ok(consequences.effects().timeFactor < 1, 'hand injury slows timed inputs');
consequences.applyInjury('arm', 1);
assert.ok(consequences.effects().aimFactor > 1, 'arm injury reduces stability');
consequences.applyInjury('leg', 1);
assert.ok(consequences.effects().moveFactor < 1, 'leg injury slows movement');
assert.ok(consequences.blurSeconds() >= 0, 'blur seconds number');
consequences.applyInjury('head', 1);
assert.ok(consequences.blurSeconds() > 0, 'head injury blurs vision');
const hp = consequences.applyHealthLoss(30);
assert.equal(hp.type, 'health');
assert.equal(state.getSave().health, 70);
assert.ok(consequences.summary().length >= 4, 'summary lists injuries');
assert.equal(consequences.healInMedicalBay(), false, 'cannot heal without cash');
state.addMoney(consequences.healCost(), 'test');
assert.equal(consequences.healInMedicalBay(), true);
assert.equal(consequences.injuryCount(), 0);
assert.equal(state.getSave().health, 100);
// Random consequence always changes condition; elimination hurts more.
const rnd = consequences.applyRandomConsequence('deathdice', 2);
assert.ok(rnd && rnd.label && rnd.health <= 100);
assert.ok(consequences.injuryCount() > 0 || state.getSave().health < 100);
state.healAll(0);
const elim = consequences.applyElimination('pit');
assert.equal(elim.type, 'elimination');
assert.ok(elim.wiped === true || state.getSave().health <= 75);

// Gambler memory persists across games.
state.resetProgress();
assert.equal(state.getMemory('silas'), null);
gamblers.recordMeeting('silas', false, 'roulettewheel');
assert.equal(state.getMemory('silas').losses, 1);
gamblers.recordMeeting('silas', true, 'wheelofmisfortune');
assert.equal(state.getMemory('silas').wins, 1);
assert.equal(state.getMemory('silas').lastGame, 'wheelofmisfortune');
const line = gamblers.memoryLine('silas', 'wheelofmisfortune');
assert.ok(/silas/i.test(line) && line.length > 10, 'memory line uses the gambler');

// VIP unlock threshold, championship room and cosmetics.
state.resetProgress();
assert.equal(state.isVipUnlocked(), false);
assert.equal(state.isOpen('vipchampionship'), false);
for (let i = 0; i < VIP_WINS_REQUIRED; i++) state.recordResult('chess', true, 150);
assert.equal(state.totalWins(), VIP_WINS_REQUIRED);
assert.equal(state.isVipUnlocked(), true, 'VIP unlocks after required wins');
assert.equal(state.isOpen('vipchampionship'), true, 'VIP championship opens');
state.checkAutoCosmetics();
assert.equal(state.getSave().vip.cosmetics.includes('brass-knuckles'), true, '5-win cosmetic unlocks');
assert.equal(state.unlockCosmetic('blood-tux'), true);
assert.equal(state.equipCosmetic('blood-tux'), true);
assert.equal(state.getSave().vip.equipped, 'blood-tux');
console.log('ALL TESTS PASSED');
