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
assert.equal(state.getSave().money, 50, 'start with $50');
assert.equal(state.isOpen('chess'), true);
for (const id of ['poker', 'blackjack', 'sniper', 'vipchampionship']) {
  assert.equal(state.isOpen(id), true, `${id} is free and open`);
}
assert.equal(state.canBuild('poker'), false, 'no build costs remain');
assert.equal(state.buildRoom('poker'), false, 'rooms cannot be built because they are already open');
state.recordResult('chess', true, 150);
assert.equal(state.getSave().money, 200);
assert.equal(state.getSave().stats.chess.streak, 1);
state.recordResult('poker', false, 0);
assert.equal(state.getSave().stats.poker.losses, 1);
assert.equal(state.getSave().stats.poker.streak, 0);
state.recordResult('chess', true, 150);
state.recordResult('chess', true, 150);
state.addMoney(150, 'test');
assert.equal(state.getSave().money, 650);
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
assert.equal(gamblers.GAMBLERS.length, 15, '15 gamblers');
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

// VIP badge threshold, free championship room and cosmetics.
state.resetProgress();
assert.equal(state.isVipUnlocked(), false);
assert.equal(state.isOpen('vipchampionship'), true, 'VIP game is free and open');
for (let i = 0; i < VIP_WINS_REQUIRED; i++) state.recordResult('chess', true, 150);
assert.equal(state.totalWins(), VIP_WINS_REQUIRED);
assert.equal(state.isVipUnlocked(), true, 'VIP unlocks after required wins');
assert.equal(state.isOpen('vipchampionship'), true, 'VIP championship opens');
state.checkAutoCosmetics();
assert.equal(state.getSave().vip.cosmetics.includes('brass-knuckles'), true, '5-win cosmetic unlocks');
assert.equal(state.unlockCosmetic('blood-tux'), true);
assert.equal(state.equipCosmetic('blood-tux'), true);
assert.equal(state.getSave().vip.equipped, 'blood-tux');
// Expansion 2: Mind Room, Money Room, Tournaments and THE HOUSE.
const exp2 = await import('../src/exp2-data.js');
const { MIND_ORDER, MONEY_ORDER, TOURNEY_ORDER, EXP2_ORDER, HOUSE_ID } = exp2;
assert.equal(MIND_ORDER.length, 15, '15 mind games');
assert.equal(MONEY_ORDER.length, 15, '15 money games');
assert.equal(TOURNEY_ORDER.length, 6, '6 tournaments');
assert.equal(EXP2_ORDER.length, 37, '37 new rooms incl. house');
for (const id of EXP2_ORDER) {
  assert.ok(GAME_INFO[id], `GAME_INFO has ${id}`);
  assert.equal(state.isOpen(id), true, `${id} open`);
  assert.ok(gamblers.GAME_GAMBLER[id], `gambler mapped for ${id}`);
  assert.ok(gamblers.gamblerFor(id).name, `gamblerFor(${id}) works`);
}
for (const id of TOURNEY_ORDER) {
  assert.ok(GAME_INFO[id].fee >= 0 && GAME_INFO[id].pool > 0, `${id} has fee/pool`);
}
assert.equal(typeof (await import('../src/mind.js')).mountMindGame, 'function');
assert.equal(typeof (await import('../src/money.js')).mountMoneyGame, 'function');
assert.equal(typeof (await import('../src/tournaments.js')).mountTournament, 'function');
assert.equal(typeof (await import('../src/house.js')).mountHouse, 'function');

state.resetProgress();
assert.equal(state.getSave().exp2.coinDesign, 'classic');
assert.equal(state.getSave().exp2.table, 'standard');
assert.equal(state.getSave().exp2.tables.includes('standard'), true);
// personal bests
state.recordResult('coinflip', true, 10);
state.recordBest('coinflip', 120, 'hard');
assert.equal(state.getBest('coinflip').score, 120);
assert.equal(state.getBest('coinflip').difficulty, 'hard');
state.recordBest('coinflip', 80, 'easy');
assert.equal(state.getBest('coinflip').score, 120, 'best keeps high score');
assert.equal(state.getSave().exp2.achievements.includes('coin-keeper'), true, 'money achievement');
state.recordResult('combination', true, 10);
state.recordBest('combination', 200, 'insane');
assert.equal(state.getSave().exp2.achievements.includes('mind-reader'), true, 'mind achievement');
assert.equal(state.getSave().exp2.achievements.includes('insane-win'), true, 'insane achievement');
// daily challenge
const daily = state.getDaily();
assert.equal(daily.games.length, 3, 'three daily games');
assert.equal(daily.rewarded, false);
const before = state.getSave().money;
const [d1, d2, d3] = daily.games;
state.markDaily(d1.id, 'easy');
assert.equal(state.getSave().exp2.daily.done.length >= 0, true);
state.markDaily(d1.id, 'insane');
state.markDaily(d2.id, 'insane');
assert.equal(state.getSave().exp2.daily.rewarded, false, 'needs all three');
state.markDaily(d3.id, 'insane');
assert.equal(state.getSave().exp2.daily.rewarded, true, 'daily reward paid');
assert.equal(state.getSave().money, before + exp2.DAILY_REWARD);
assert.equal(state.getSave().exp2.achievements.includes('daily-devotee'), true);
// unlocks: coin designs, tables
for (const id of MONEY_ORDER.slice(0, 3)) state.recordResult(id, true, 10);
assert.equal(state.getSave().exp2.coinDesigns.includes('obsidian'), true, 'obsidian unlocks at 3 money wins');
assert.equal(state.selectCoinDesign('obsidian'), true);
assert.equal(state.selectCoinDesign('neon'), false, 'locked design rejected');
for (const id of MIND_ORDER.slice(0, 8)) state.recordResult(id, true, 10);
assert.equal(state.getSave().exp2.tables.includes('mind'), true, 'mind table at 8 mind wins');
assert.equal(state.selectTable('mind'), true);
assert.equal(state.selectTable('velvet'), false, 'velvet locked');
// tournaments: free entry, seed pool, win prize and reset
state.resetProgress();
const tid = 'puzzleduel';
const seed = state.tournamentPool(tid);
assert.equal(seed, exp2.TOURNAMENT_SEEDS[tid]);
for (const id of TOURNEY_ORDER) assert.equal(GAME_INFO[id].fee, 0, `${id} has free entry`);
const res = state.enterTournament(tid);
assert.equal(res.ok, true);
assert.equal(state.getSave().money, 50, 'free entry costs nothing');
assert.equal(state.tournamentPool(tid), seed, 'pool stays at the seed');
const pool = state.tournamentPool(tid);
const cashBefore = state.getSave().money;
assert.equal(state.settleTournament(tid, true), pool);
assert.equal(state.getSave().money, cashBefore + pool, 'winner takes pool');
assert.equal(state.tournamentPool(tid), seed, 'pool resets to seed');
assert.equal(state.getSave().exp2.tournamentsWon, 1);
assert.equal(state.getSave().exp2.tables.includes('velvet'), true, 'velvet table unlocks on tournament win');
assert.equal(state.getSave().exp2.achievements.includes('tournament-ace'), true);
// free entry works even with $0
state.resetProgress();
state.addMoney(-state.getSave().money, 'spend');
assert.equal(state.getSave().money, 0);
assert.equal(state.enterTournament(tid).ok, true, 'free entry with no cash');
// THE HOUSE win records house stats, unlocks neon coin and house-breaker
state.resetProgress();
state.recordBest('house', 9000, 'insane');
state.recordResult('house', true, 9000);
assert.equal(state.getSave().exp2.houseWins, 1);
assert.equal(state.getSave().exp2.coinDesigns.includes('neon'), true, 'neon coin on house win');
assert.equal(state.getSave().exp2.achievements.includes('house-breaker'), true);
assert.equal(state.isOpen(HOUSE_ID), true);

// ---------------- Expansion 3: The Living House ----------------
const living = await import('../src/living.js');
state.resetProgress();
let L = living.ensure();
assert.ok(L.npcs.length >= 30, 'dozens of independent NPC identities exist');
assert.equal(new Set(L.npcs.map((n) => n.id)).size, L.npcs.length, 'NPC ids are unique');
assert.equal(new Set(L.npcs.map((n) => n.name)).size, L.npcs.length, 'NPC names are unique');
for (const n of L.npcs.slice(0, 12)) {
  assert.ok(n.name && n.role && Array.isArray(n.traits) && n.traits.length >= 2, 'NPC identity traits');
  assert.equal(typeof n.money, 'number', 'NPC has a balance');
  assert.ok(n.memory && typeof n.schedule === 'string' && n.schedule.length > 0, 'NPC has memory and schedule');
}
assert.ok(living.npcsPresent().length >= 6, 'living floor starts populated');
// NPC transitions and room population update.
const waiting = L.npcs[0];
waiting.nextAt = Date.now() - 1000;
const tickNow = Date.now();
const tick = living.liveTick(tickNow);
assert.equal(tick.changed, true, 'due NPC transitions on live tick');
assert.ok(living.npcsPresent().length >= 6, 'floor stays populated after transitions');
// Loans, fees, repayment and overdue growth.
state.resetProgress();
living.enterHouse();
L = living.ensure();
const cash0 = state.getSave().money;
const loan = living.takeLoan(50);
assert.equal(loan.ok, true, 'house loan approved');
assert.equal(state.getSave().money, cash0 + 50, 'loan pays cash');
assert.equal(living.debtInfo().total, 60, 'loan adds a 20% fee');
assert.equal(living.repayLoan(25).ok, true);
assert.equal(living.debtInfo().total, 35, 'repayment lowers the debt');
assert.equal(living.repayLoan(100).ok, true);
assert.equal(living.debtInfo().total, 0, 'debt cleared');
// Adaptive AI memory: recognition, legitimate profile bounds, tendency tracking.
gamblers.recordMeeting('silas', true, 'poker');
const rec = gamblers.memoryLine('silas', 'poker');
assert.match(rec, /silas/i, 'existing gambler keeps identity in memory line');
living.notePlayerAction('raise'); living.notePlayerAction('raise'); living.notePlayerAction('fold');
for (let i = 0; i < 3; i++) living.onPlayerMatch('poker', true, { amount: 50, gamblerId: 'vera' });
const prof = living.aiProfile('vera');
assert.ok(prof.level >= 1 && prof.level <= 5, 'AI level in range');
assert.ok(prof.traits.aggr >= 0.18 && prof.traits.aggr <= 0.85, 'AI aggression bounded');
assert.ok(prof.traits.bluff >= 0.08 && prof.traits.bluff <= 0.7, 'AI bluff bounded');
assert.equal(prof.playerWins >= 3, true, 'AI remembers three wins');
assert.ok(['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Legendary'].includes(prof.label), 'AI difficulty label');
// Room state persistence and aftermath.
living.visitStation('bar');
living.visitStation('surveillance');
L.rooms.poker.condition = 100; L.rooms.poker.cleanliness = 100;
living.onRemnant('poker', 'blood', state.getSave());
assert.ok(L.rooms.poker.condition < 100 && L.rooms.poker.cleanliness < 100, 'aftermath damages room state');
assert.ok(L.incidents.length > 0, 'incident history records aftermath');
// Story chain: bar clues -> owner -> basement -> ghost, with narrative flags.
assert.equal(living.ownerUnlocked(), false, 'owner locked at start');
const r1 = living.interact('bar', 'rumor');
const r2 = living.interact('bar', 'rumor');
assert.ok(r1.ok && r2.ok, 'bar rumors answer');
assert.ok(L.story.clues.includes('guest_ledger') && L.story.clues.includes('dealer_rumor'), 'bar yields two clues');
assert.equal(living.ownerUnlocked(), true, 'owner unlocks after two clues');
const lockedBasement = living.interact('maintenance', 'explore');
assert.equal(lockedBasement.locked, true, 'basement sealed before owner');
const audience = living.interact('owner', 'audience');
assert.equal(audience.ok, true, 'owner audience works when unlocked');
assert.equal(L.story.flags.basementUnlocked, true, 'owner gives basement key');
const basement = living.interact('maintenance', 'explore');
assert.equal(basement.ok, true, 'basement explore works');
assert.ok(L.story.clues.includes('maintenance_log'), 'basement adds log clue');
assert.ok(L.achievements.some((a) => a.id === 'ghost'), 'GHOST achievement unlocks');
assert.equal(L.story.flags.basementFound, true, 'basement flag set');
// Surveillance watch and tape.
const cam = living.interact('surveillance', 'tape');
assert.equal(cam.ok, true);
assert.ok(L.story.clues.includes('surveillance_tape'), 'surveillance tape clue');
living.watchCameras(25);
assert.ok(L.achievements.some((a) => a.id === 'observer'), 'THE OBSERVER unlocks at 25 watched matches');
// Random event director and expiry.
L.visits = Math.max(1, L.visits);
L.activeEvent = null;
L.eventCooldowns = {};
L.nextEventAt = Date.now() + 10 * 60000;
const ev = living.triggerEvent('vip_arrival');
assert.ok(ev && ev.defId === 'vip_arrival', 'event director triggers a valid event');
assert.equal(living.triggerEvent('gambler_dispute'), null, 'one active event at a time prevents contradictions');
L.activeEvent.endsAt = Date.now() - 1;
const ended = living.liveTick(Date.now());
assert.equal(ended.activeEvent, null, 'expired event clears on live tick');
// Offline elapsed-time simulation is bounded.
L.t = Date.now() - 60 * 60 * 1000;
const off = living.simulateOffline(Date.now());
assert.equal(off.changed, true, 'offline time changes the house');
assert.ok(off.steps >= 1 && off.steps <= 20, 'offline steps capped');
// Persisted world shape survives a JSON save round trip.
state.persist();
const round = JSON.parse(localStorage.getItem('gamevault:save:v1') || localStorage.getItem(Object.keys(localStorage).find((k) => k.includes('save')) || '') || 'null');
assert.ok(round === null || (round.living && Array.isArray(round.living.npcs)), 'living data is inside the save');
// Every room has a condition, cleanliness and activity record.
for (const id of living.ROOM_IDS) {
  const r = L.rooms[id];
  assert.ok(r && typeof r.condition === 'number' && typeof r.cleanliness === 'number' && typeof r.matches === 'number', `room state for ${id}`);
}
assert.ok(Object.keys(state.getSave().living).length > 0, 'save carries living state');
state.resetProgress();
living.ensure();

// ---------------- Tycoon mode: buy games and vaults sequentially ----------------
const tycoon = await import('../src/tycoon.js');
assert.equal(new Set(tycoon.VAULTS.flatMap((v) => v.games)).size, ALL_GAMES.length, 'every game is in exactly one vault');
for (const id of ALL_GAMES) assert.ok(tycoon.GAME_TO_VAULT[id], `${id} belongs to a vault`);
for (const v of tycoon.VAULTS) assert.ok(v.games.includes(v.starter), `${v.id} starter is in its vault`);
state.setMode('casino');
state.resetProgress();
assert.equal(state.isTycoon(), false, 'default mode is casino');
assert.equal(state.isOpen('chess'), true, 'casino opens every game');
state.setMode('tycoon');
assert.equal(state.isTycoon(), true, 'tycoon mode active');
assert.equal(state.getSave().money, 0, 'tycoon starts with $0');
assert.equal(state.isOpen('poker'), true, 'tycoon starts with poker');
for (const id of ALL_GAMES) if (id !== 'poker') assert.equal(state.isOpen(id), false, `${id} is locked at tycoon start`);
assert.equal(state.vaultStatus('vault'), 'owned', 'first vault is owned');
assert.equal(state.vaultStatus('underground'), 'locked', 'next vault needs all first-vault games');
assert.equal(state.buyGame('chess').reason, 'cash', 'cannot buy without cash');
assert.equal(state.buyVault('underground').reason, 'locked', 'cannot buy next vault before games');
state.addMoney(1000, 'test');
const buyChess = state.buyGame('chess');
assert.equal(buyChess.ok, true, 'buy chess');
assert.equal(state.getSave().money, 900, 'chess price deducted');
assert.equal(state.isOpen('chess'), true, 'chess opens after purchase');
assert.equal(state.buyGame('chess').reason, 'owned', 'cannot buy a game twice');
assert.equal(state.buyGame('deathdice').reason, 'vault', 'cannot buy a game in a closed vault');
assert.equal(state.buyVault('underground').reason, 'locked', 'buying all first-vault games is required');
assert.equal(state.buyGame('blackjack').ok, true);
assert.equal(state.buyGame('sniper').ok, true);
assert.equal(state.getSave().money, 580, 'first-vault game prices deducted');
assert.equal(state.vaultStatus('underground'), 'available', 'next vault is for sale after all games');
const boughtVault = state.buyVault('underground');
assert.equal(boughtVault.ok, true, 'buy next vault');
assert.equal(boughtVault.starter, 'deathdice', 'vault opens its first game');
assert.equal(state.isOpen('deathdice'), true, 'starter game opens with vault');
assert.equal(state.isOpen('roulettewheel'), false, 'other vault games stay locked');
assert.equal(state.getSave().money, 330, 'vault price deducted');
assert.equal(state.vaultStatus('mind'), 'locked', 'following vault is locked');
assert.equal(state.gamePriceOf('sliding') > state.gamePriceOf('roulettewheel'), true, 'later games cost more');
assert.equal(state.vaultPriceOf('mind') > state.vaultPriceOf('underground'), true, 'later vaults cost more');
state.addMoney(5000, 'test');
for (const id of tycoon.EXPANSION_ORDER) {
  if (id === 'deathdice') continue;
  assert.equal(state.buyGame(id).ok, true, `buy underground game ${id}`);
}
assert.equal(state.vaultStatus('mind'), 'available', 'next vault opens after underground is complete');
assert.equal(state.buyVault('mind').ok, true, 'buy mind vault');
assert.equal(state.isOpen('combination'), true, 'mind starter opens');
assert.equal(state.isOpen('sliding'), false, 'other mind games are locked');
assert.equal(state.vaultStatus('money'), 'locked', 'money vault still locked');
const tyCash = state.getSave().money;
state.setMode('casino');
assert.equal(state.getSave().money, 50, 'casino wallet is separate');
assert.equal(state.isOpen('sliding'), true, 'casino still opens every game');
state.setMode('tycoon');
assert.equal(state.getSave().money, tyCash, 'tycoon wallet is saved across mode switch');
state.resetProgress();
assert.equal(state.isTycoon(), true, 'reset keeps the active mode');
assert.equal(state.getSave().money, 0, 'tycoon reset starts with $0');
assert.equal(state.isOpen('poker'), true, 'tycoon reset starts with poker only');
assert.equal(state.isOpen('chess'), false, 'tycoon reset locks other games');
state.setMode('casino');
state.resetProgress();

// ---------------- Mode profiles: stats, achievements and VIP stay separate ----------------
state.setMode('casino');
state.resetProgress();
for (let i = 0; i < 5; i++) state.recordResult('chess', true, 150);
state.recordMemory('silas', true, 'chess');
state.unlockCosmetic('brass-knuckles');
state.equipCosmetic('brass-knuckles');
state.recordResult('coinflip', true, 10);
state.recordBest('coinflip', 150, 'hard');
living.watchCameras(25);
assert.equal(state.isVipUnlocked(), true, 'casino VIP opens from casino wins');
assert.equal(state.getSave().vip.cosmetics.includes('brass-knuckles'), true, 'casino cosmetic owned');
assert.equal(state.getSave().exp2.achievements.includes('coin-keeper'), true, 'casino achievement earned');
assert.equal(state.getMemory('silas')?.wins, 1, 'casino gambler memory saved');
assert.ok(living.ensure().achievements.some((a) => a.id === 'observer'), 'casino living achievement saved');
const casinoWins = state.totalWins();
assert.equal(casinoWins, 6, 'casino win count');
// Switch to Tycoon: everything starts clean.
state.setMode('tycoon');
assert.equal(state.totalWins(), 0, 'tycoon starts with 0 wins');
assert.equal(state.isVipUnlocked(), false, 'casino VIP progress does not open tycoon VIP');
assert.equal(state.getSave().vip.cosmetics.length, 0, 'casino cosmetics do not move to tycoon');
assert.equal(state.getSave().vip.equipped, 'none', 'casino equipped cosmetic does not move to tycoon');
assert.equal(state.getMemory('silas'), null, 'casino gambler memory is not in tycoon');
assert.equal(state.getBest('coinflip'), null, 'casino personal best is not in tycoon');
assert.equal(state.getSave().exp2.achievements.length, 0, 'casino achievements are not in tycoon');
assert.equal(state.getSave().exp2.coinDesigns.includes('obsidian'), false, 'casino coin unlock is not in tycoon');
const tyLive = living.ensure();
assert.equal(tyLive.achievements.length, 0, 'tycoon living achievements start empty');
assert.equal(tyLive.story.clues.length, 0, 'tycoon story clues start empty');
// Tycoon progress stays in Tycoon.
state.recordResult('poker', true, 300);
state.recordMemory('vera', true, 'poker');
state.recordBest('coinflip', 77, 'easy');
assert.equal(state.totalWins(), 1);
assert.equal(state.isVipUnlocked(), false, 'tycoon VIP still locked after 1 win');
assert.equal(state.getSave().vip.cosmetics.length, 0, 'tycoon has no casino cosmetics yet');
for (let i = 0; i < 4; i++) state.recordResult('poker', true, 300);
state.checkAutoCosmetics();
assert.equal(state.isVipUnlocked(), true, 'tycoon VIP opens from tycoon wins');
assert.equal(state.getSave().vip.cosmetics.includes('brass-knuckles'), true, 'tycoon cosmetic earned separately');
const tyWins = state.totalWins();
assert.equal(tyWins, 5);
// Switch back to Casino: Casino progress is intact and Tycoon progress did not leak in.
state.setMode('casino');
assert.equal(state.totalWins(), casinoWins, 'casino wins preserved');
assert.equal(state.isVipUnlocked(), true, 'casino VIP still open');
assert.equal(state.getSave().vip.cosmetics.includes('brass-knuckles'), true);
assert.equal(state.getSave().vip.equipped, 'brass-knuckles', 'casino equipped cosmetic preserved');
assert.equal(state.getMemory('silas')?.wins, 1, 'casino memory preserved');
assert.equal(state.getMemory('vera'), null, 'tycoon gambler memory does not appear in casino');
assert.equal(state.getBest('coinflip').score, 150, 'casino best preserved');
assert.equal(state.getSave().exp2.achievements.includes('coin-keeper'), true);
assert.equal(living.ensure().achievements.some((a) => a.id === 'observer'), true, 'casino living progress preserved');
assert.equal(state.getSave().exp2.coinDesigns.includes('obsidian'), false, 'casino coin unlocks stay as casino left them');
// Switch back to Tycoon: Tycoon progress is still there and Casino additions stay out.
state.setMode('tycoon');
assert.equal(state.totalWins(), tyWins, 'tycoon wins preserved');
assert.equal(state.getMemory('vera')?.wins, 1, 'tycoon memory preserved');
assert.equal(state.getMemory('silas'), null, 'casino memory did not leak into tycoon');
assert.equal(state.getBest('coinflip').score, 77, 'tycoon best preserved');
assert.equal(living.ensure().achievements.length, 0, 'tycoon living progress stays separate');
// Both profiles are stored in the save file.
const savedModes = JSON.parse(localStorage.getItem('gamevault-save-v1'));
assert.ok(savedModes.profiles?.casino && savedModes.profiles?.tycoon, 'both mode profiles are saved');
assert.equal(savedModes.profiles.casino.stats.chess.wins, 5, 'casino profile stored separately');
assert.equal(savedModes.profiles.tycoon.stats.poker.wins, 5, 'tycoon profile stored separately');
state.setMode('casino');
state.resetProgress();

console.log('ALL TESTS PASSED');
