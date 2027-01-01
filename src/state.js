import { EXP2_GAME_INFO, MIND_ORDER, MONEY_ORDER, TOURNEY_ORDER, EXP2_ORDER, HOUSE_ID, COIN_DESIGNS, TABLES, EXP2_ACHIEVEMENTS, DAILY_REWARD, TOURNAMENT_SEEDS } from './exp2-data.js';
import {
  ORDER, EXPANSION_ORDER, VAULTS, VAULT_BY_ID, GAME_TO_VAULT, freshTycoon,
  vaultStatusOf, priceOfGame, sanitizeTycoon,
} from './tycoon.js';

// Persistent vault progress: cash, built rooms, career stats, hall of winners,
// injuries, AI gambler memory and VIP unlocks.

const KEY = 'gamevault-save-v1';

export const GAME_INFO = {
  chess: {
    id: 'chess', name: 'CHESS TABLE', title: 'DEADLY GAMBIT', cost: 0, payout: 150,
    desc: 'The only table in the empty vault. Beat the house AI at chess.',
    earn: 'Win: +$150',
  },
  poker: {
    id: 'poker', name: 'POKER & ROULETTE', title: "TEXAS HOLD'EM — RUSSIAN ROULETTE", cost: 0, payout: 300,
    desc: "Texas Hold'em against two AI gamblers. Every losing hand faces the six-chamber revolver.",
    earn: 'Win match: +$300',
  },
  blackjack: {
    id: 'blackjack', name: 'BLACKJACK DEN', title: 'TWENTY-ONE — LOSE YOUR FINGERS', cost: 0, payout: 120,
    desc: 'Blackjack against the dealer. Each lost hand costs one finger. Win a hand to cash out.',
    earn: 'Win a hand: +$120',
  },
  sniper: {
    id: 'sniper', name: 'SNIPER RANGE', title: 'SNIPER DUEL — COVER AND KILL', cost: 0, payout: 250,
    desc: 'A tactical duel behind destructible cover. Break the walls, watch your own.',
    earn: 'Win duel: +$250',
  },
  deathdice: {
    id: 'deathdice', name: 'DEATH DICE', title: 'DEATH DICE — ROLL FOR YOUR SKIN', cost: 0, payout: 120,
    desc: 'Roll two dice against a gambler. Highest score wins. A lost round costs a fictional injury. Best of three.',
    earn: 'Win match: +$120',
  },
  roulettewheel: {
    id: 'roulettewheel', name: 'RUSSIAN ROULETTE WHEEL', title: 'ROULETTE WHEEL — ONE BULLET IN TWELVE', cost: 0, payout: 90,
    desc: 'Predict where the numbered wheel stops. Gold, black or red. Red pays most and hurts most.',
    earn: 'Win spin: up to +$120',
  },
  doubleornothing: {
    id: 'doubleornothing', name: 'DOUBLE OR NOTHING', title: 'DOUBLE OR NOTHING — COIN OF FATE', cost: 0, payout: 160,
    desc: 'Call the coin. Cash out or double the pot. Each lost flip brings a heavier consequence.',
    earn: 'Cash out: up to +$160',
  },
  fivecarddraw: {
    id: 'fivecarddraw', name: 'FIVE CARD DRAW', title: 'FIVE CARD DRAW — ONE EXCHANGE', cost: 0, payout: 150,
    desc: 'Five cards, one draw, one betting round. Bluff the gambler or beat his hand at showdown.',
    earn: 'Win pot: +$150',
  },
  wheelofmisfortune: {
    id: 'wheelofmisfortune', name: 'WHEEL OF MISFORTUNE', title: 'WHEEL OF MISFORTUNE — SPIN THE IRON WHEEL', cost: 0, payout: 100,
    desc: 'Spin the iron wheel. Cash prizes, lost wagers, handicaps, injuries or elimination.',
    earn: 'Cash prizes: up to +$100',
  },
  armwrestling: {
    id: 'armwrestling', name: 'ARMAGEDDON ARM WRESTLING', title: 'ARMAGEDDON — GRIP, STAMINA, ENDURANCE', cost: 0, payout: 120,
    desc: 'Time your grip in the power zone. Manage stamina. Push the AI arm to the table.',
    earn: 'Win match: +$120',
  },
  liarsdice: {
    id: 'liarsdice', name: "LIAR'S DICE", title: "LIAR'S DICE — CALL THE BLUFF", cost: 0, payout: 140,
    desc: 'Five hidden dice each. Raise the bid or call the gambler a liar. The loser pays in pain.',
    earn: 'Win round: +$140',
  },
  executionchess: {
    id: 'executionchess', name: 'EXECUTION CHESS', title: 'EXECUTION CHESS — BLOOD ON THE BOARD', cost: 0, payout: 250,
    desc: 'First-person shooter chess against the Executioner. Every capture becomes a firefight: aim, shoot and take the square. Checkmate ends the story.',
    earn: 'Win match: +$250',
  },
  lastmanstanding: {
    id: 'lastmanstanding', name: 'LAST MAN STANDING', title: 'LAST MAN STANDING — EIGHT ENTER, ONE LEAVES', cost: 0, payout: 400,
    desc: 'A knockout tournament with eight contestants. Read your rival, strike first, survive the final.',
    earn: 'Win tournament: +$400',
  },
  quickdraw: {
    id: 'quickdraw', name: 'QUICK DRAW', title: 'QUICK DRAW — ARCADE PISTOLS AT DAWN', cost: 0, payout: 100,
    desc: 'Wait for the signal, then draw. Draw early and you lose. Move slower than the AI and pay for it.',
    earn: 'Win duel: +$100',
  },
  gauntlet: {
    id: 'gauntlet', name: 'THE GAUNTLET', title: 'THE GAUNTLET — SIX HAZARDS, THREE LIVES', cost: 0, payout: 180,
    desc: 'A hazardous obstacle course against an AI runner. Choose the right move for each hazard in time.',
    earn: 'Win run: +$180',
  },
  glasswalk: {
    id: 'glasswalk', name: 'THE GLASS WALK', title: 'THE GLASS WALK — MEMORIZE OR FALL', cost: 0, payout: 200,
    desc: 'Memorize the safe glass panels, then cross. Three rounds, shorter memory time each round.',
    earn: 'Win run: +$200',
  },
  countdown: {
    id: 'countdown', name: 'THE COUNTDOWN', title: 'THE COUNTDOWN — SOLVE IT BEFORE IT BLINKS', cost: 0, payout: 180,
    desc: 'Solve three puzzles before the clock dies. Wrong answers cost time and set off hazards.',
    earn: 'Win run: +$180',
  },
  pit: {
    id: 'pit', name: 'THE PIT FIGHTING ARENA', title: 'THE PIT — BOX, GRAPPLE, SURVIVE', cost: 0, payout: 200,
    desc: 'Read the challenger, block or dodge, and strike back. Knockout wins the purse.',
    earn: 'Win fight: +$200',
  },
  vipchampionship: {
    id: 'vipchampionship', name: 'VIP CHAMPIONSHIP', title: 'VIP CHAMPIONSHIP — THE HOUSE ALWAYS WINS', cost: 0, payout: 1000,
    desc: 'Private three-round championship against legendary opponents. One loss ends the run.',
    earn: 'Win title: +$1,000',
  },
};

Object.assign(GAME_INFO, EXP2_GAME_INFO);

export { MIND_ORDER, MONEY_ORDER, TOURNEY_ORDER, EXP2_ORDER, HOUSE_ID, COIN_DESIGNS, TABLES, EXP2_ACHIEVEMENTS, DAILY_REWARD, TOURNAMENT_SEEDS };

export { ORDER, EXPANSION_ORDER, VAULTS, VAULT_BY_ID, GAME_TO_VAULT };

export const ALL_GAMES = [...ORDER, ...EXPANSION_ORDER, ...EXP2_ORDER, 'vipchampionship'];

export const VIP_WINS_REQUIRED = 5;

export const INJURY_TYPES = ['hand', 'arm', 'leg', 'head', 'health'];

export const COSMETICS = [
  { id: 'brass-knuckles', name: 'BRASS KNUCKLES', desc: 'Worn by vault regulars. Unlocked at 5 career wins.', hint: '5 career wins' },
  { id: 'blood-tux', name: 'BLOOD-RED TUXEDO', desc: 'A jacket the house remembers. Win the VIP Championship.', hint: 'Win the VIP Championship' },
  { id: 'gold-cuffs', name: 'GOLDEN CUFFLINKS', desc: 'Shine from across the felt. Win 3 matches in a row at any table.', hint: 'Win 3 matches in a row' },
  { id: 'crown', name: 'CROWN OF THE VAULT', desc: 'For the gambler who beat the whole floor. Win 14 different games.', hint: 'Win 14 different games' },
];

export function blankStats() {
  return { played: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, earned: 0 };
}

function blankStatsMap() {
  const stats = {};
  for (const id of ALL_GAMES) stats[id] = blankStats();
  return stats;
}

function freshExp2() {
  return {
    best: {},
    daily: { date: '', done: [], rewarded: false },
    achievements: [],
    coinDesign: 'classic',
    coinDesigns: ['classic'],
    table: 'standard',
    tables: ['standard'],
    pools: { ...TOURNAMENT_SEEDS },
    houseWins: 0,
    tournamentsWon: 0,
    dailyCompleted: 0,
  };
}

export const START_MONEY = 50;

// One progress profile per mode: stats, gambler memory, VIP, records/achievements, aftermath and living house.
function normalizeProfile(src) {
  const s = src && typeof src === 'object' ? src : {};
  const stats = blankStatsMap();
  for (const id of ALL_GAMES) stats[id] = { ...stats[id], ...(s.stats?.[id] || {}) };
  const memory = {};
  if (s.memory && typeof s.memory === 'object') {
    for (const k of Object.keys(s.memory)) {
      const m = s.memory[k] || {};
      memory[k] = { met: Boolean(m.met), wins: Number(m.wins) || 0, losses: Number(m.losses) || 0, lastGame: m.lastGame || '', lastResult: m.lastResult || '', respect: Number(m.respect) || 0 };
    }
  }
  const vip = { cosmetics: [], equipped: 'none', championships: 0, ...(s.vip || {}) };
  vip.cosmetics = Array.isArray(vip.cosmetics) ? vip.cosmetics : [];
  vip.championships = Number(vip.championships) || 0;
  vip.equipped = typeof vip.equipped === 'string' ? vip.equipped : 'none';
  const am = s.aftermath && typeof s.aftermath === 'object' ? s.aftermath : {};
  const aftermath = {
    remnants: Array.isArray(am.remnants) ? am.remnants.filter((r) => r && typeof r.kind === 'string' && typeof r.id === 'string').slice(0, 90) : [],
    cleanedCount: Math.max(0, Number(am.cleanedCount) || 0),
    lastClean: Math.max(0, Number(am.lastClean) || 0),
    cleanliness: Math.max(0, Math.min(100, Number.isFinite(am.cleanliness) ? am.cleanliness : 100)),
  };
  const history = Array.isArray(s.history) ? s.history.filter((h) => h && typeof h === 'object').slice(0, 30) : [];
  const eb = freshExp2();
  const e2 = s.exp2 || {};
  const exp2 = {
    ...eb, ...e2,
    best: { ...eb.best, ...(e2.best && typeof e2.best === 'object' ? e2.best : {}) },
    daily: { ...eb.daily, ...(e2.daily && typeof e2.daily === 'object' ? e2.daily : {}), done: Array.isArray(e2.daily?.done) ? e2.daily.done : [] },
    achievements: Array.isArray(e2.achievements) ? e2.achievements : [],
    coinDesigns: Array.isArray(e2.coinDesigns) && e2.coinDesigns.length ? [...new Set(['classic', ...e2.coinDesigns])] : ['classic'],
    tables: Array.isArray(e2.tables) && e2.tables.length ? [...new Set(['standard', ...e2.tables])] : ['standard'],
    pools: { ...eb.pools, ...(e2.pools && typeof e2.pools === 'object' ? e2.pools : {}) },
    coinDesign: COIN_DESIGNS.some((c) => c.id === e2.coinDesign) ? e2.coinDesign : 'classic',
    table: TABLES.some((t) => t.id === e2.table) ? e2.table : 'standard',
    houseWins: Number(e2.houseWins) || 0,
    tournamentsWon: Number(e2.tournamentsWon) || 0,
    dailyCompleted: Number(e2.dailyCompleted) || 0,
  };
  return {
    stats, memory, vip, exp2, aftermath, history,
    living: s.living && typeof s.living === 'object' ? s.living : null,
  };
}

function freshProfile() {
  return normalizeProfile(null);
}

function extractProfile() {
  return {
    stats: save.stats,
    memory: save.memory,
    vip: save.vip,
    exp2: save.exp2,
    aftermath: save.aftermath,
    history: save.history,
    living: save.living,
  };
}

function applyProfile(p) {
  save.stats = p.stats;
  save.memory = p.memory;
  save.vip = p.vip;
  save.exp2 = p.exp2;
  save.aftermath = p.aftermath;
  save.history = p.history;
  save.living = p.living;
}

function freshSave() {
  const p = freshProfile();
  return {
    mode: 'casino',
    wallets: { casino: START_MONEY, tycoon: 0 },
    profiles: { casino: p, tycoon: freshProfile() },
    tycoon: freshTycoon(),
    money: START_MONEY,
    built: { poker: true, blackjack: true, sniper: true },
    stats: p.stats,
    ledger: [],
    muted: false,
    entered: false,
    fingersLost: 0,
    injuries: { hand: 0, arm: 0, leg: 0, head: 0 },
    health: 100,
    maxHealth: 100,
    memory: p.memory,
    vip: p.vip,
    exp2: p.exp2,
    aftermath: p.aftermath,
    history: p.history,
    playerTrauma: { hits: 0, scars: 0 },
    living: p.living,
  };
}

let save = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshSave();
    const data = JSON.parse(raw);
    const base = freshSave();
    const injuries = { ...base.injuries };
    for (const t of Object.keys(injuries)) injuries[t] = Math.max(0, Number(data.injuries?.[t]) || 0);
    const playerTrauma = { hits: Math.max(0, Number(data.playerTrauma?.hits) || 0), scars: Math.max(0, Number(data.playerTrauma?.scars) || 0) };
    const mode = data.mode === 'tycoon' ? 'tycoon' : 'casino';
    const tycoon = sanitizeTycoon(data.tycoon, ALL_GAMES);
    const cash = Number(data.wallets?.casino);
    const tyCash = Number(data.wallets?.tycoon);
    const wallets = {
      casino: Math.max(0, Number.isFinite(cash) ? cash : (Number.isFinite(Number(data.money)) ? Number(data.money) : START_MONEY)),
      tycoon: Math.max(0, Number.isFinite(tyCash) ? tyCash : 0),
    };
    // Saves from before profiles: keep existing progress in the active mode, start the other mode fresh.
    const legacy = normalizeProfile(data);
    const hasProfiles = data.profiles && typeof data.profiles === 'object';
    const profiles = {};
    for (const m of ['casino', 'tycoon']) {
      if (hasProfiles && data.profiles[m] && typeof data.profiles[m] === 'object') profiles[m] = normalizeProfile(data.profiles[m]);
      else if (m === mode) profiles[m] = legacy;
      else profiles[m] = freshProfile();
    }
    const active = profiles[mode];
    return {
      ...base,
      ...data,
      mode,
      wallets,
      profiles,
      tycoon,
      money: wallets[mode],
      built: { poker: true, blackjack: true, sniper: true },
      stats: active.stats,
      ledger: Array.isArray(data.ledger) ? data.ledger.slice(0, 16) : [],
      injuries,
      health: Math.max(0, Math.min(100, Number.isFinite(data.health) ? data.health : 100)),
      fingersLost: Math.max(0, Math.min(5, Number(data.fingersLost) || 0)),
      memory: active.memory,
      vip: active.vip,
      exp2: active.exp2,
      aftermath: active.aftermath,
      history: active.history,
      playerTrauma,
      living: active.living,
    };
  } catch {
    return freshSave();
  }
}

export function getSave() {
  return save;
}

export function persist() {
  try {
    const mode = save.mode === 'tycoon' ? 'tycoon' : 'casino';
    save.wallets = save.wallets || { casino: START_MONEY, tycoon: 0 };
    save.wallets[mode] = save.money;
    save.profiles = save.profiles || {};
    save.profiles[mode] = extractProfile();
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* storage may be blocked */
  }
}

// ----- Mode: full casino or tycoon progression -----
export function isTycoon() {
  return save.mode === 'tycoon';
}

export function setMode(mode) {
  const next = mode === 'tycoon' ? 'tycoon' : 'casino';
  if (save.mode === next) return save.money;
  const cur = save.mode === 'tycoon' ? 'tycoon' : 'casino';
  save.wallets = save.wallets || { casino: START_MONEY, tycoon: 0 };
  save.wallets[cur] = save.money;
  save.profiles = save.profiles || {};
  save.profiles[cur] = extractProfile();
  save.mode = next;
  save.money = save.wallets[next] ?? (next === 'tycoon' ? 0 : START_MONEY);
  const target = save.profiles[next] && typeof save.profiles[next] === 'object' ? save.profiles[next] : freshProfile();
  save.profiles[next] = target;
  applyProfile(target);
  persist();
  return save.money;
}

// Per-mode summary for the main menu. Does not share progress between modes.
export function profileSummary(mode) {
  const m = mode === 'tycoon' ? 'tycoon' : 'casino';
  const p = save.mode === m ? extractProfile() : (save.profiles?.[m] || freshProfile());
  const stats = p.stats || {};
  const wins = ALL_GAMES.reduce((n, id) => n + (stats[id]?.wins || 0), 0);
  const ach = [...(p.exp2?.achievements || []), ...(p.living?.achievements || []).map((a) => a.id || a)];
  const vip = p.vip || {};
  const balances = walletBalances();
  return {
    wins,
    achievements: new Set(ach).size,
    cosmetics: Array.isArray(vip.cosmetics) ? vip.cosmetics.length : 0,
    championships: Number(vip.championships) || 0,
    vipUnlocked: wins >= VIP_WINS_REQUIRED,
    money: balances[m],
  };
}

export function walletBalances() {
  save.wallets = save.wallets || { casino: START_MONEY, tycoon: 0 };
  save.wallets[save.mode === 'tycoon' ? 'tycoon' : 'casino'] = save.money;
  return { casino: save.wallets.casino || 0, tycoon: save.wallets.tycoon || 0 };
}

export function vaultOwned(vaultId) {
  return Boolean(save.tycoon?.vaults?.includes(vaultId));
}

export function vaultStatus(vaultId) {
  return vaultStatusOf(save.tycoon, vaultId);
}

export function gamePriceOf(gameId) {
  return priceOfGame(gameId);
}

export function vaultPriceOf(vaultId) {
  return VAULT_BY_ID[vaultId]?.vaultPrice ?? 0;
}

export function tycoonSummary() {
  const ownedGames = new Set(save.tycoon?.games || []);
  return {
    vaults: save.tycoon?.vaults?.length || 0,
    totalVaults: VAULTS.length,
    games: ALL_GAMES.filter((id) => ownedGames.has(id)).length,
    totalGames: ALL_GAMES.length,
    spent: save.tycoon?.spent || 0,
  };
}

export function buyGame(gameId) {
  if (!isTycoon()) return { ok: false, reason: 'mode' };
  if (!GAME_INFO[gameId]) return { ok: false, reason: 'unknown' };
  if (save.tycoon.games.includes(gameId)) return { ok: true, reason: 'owned', price: 0 };
  const vaultId = GAME_TO_VAULT[gameId];
  if (!save.tycoon.vaults.includes(vaultId)) return { ok: false, reason: 'vault' };
  const price = priceOfGame(gameId);
  if (save.money < price) return { ok: false, reason: 'cash', price, need: price - save.money };
  save.money -= price;
  save.tycoon.spent += price;
  save.tycoon.games.push(gameId);
  addLedger({ game: gameId, text: `Tycoon: bought ${GAME_INFO[gameId].name}`, amount: -price });
  persist();
  return { ok: true, price };
}

export function buyVault(vaultId) {
  if (!isTycoon()) return { ok: false, reason: 'mode' };
  const vault = VAULT_BY_ID[vaultId];
  if (!vault) return { ok: false, reason: 'unknown' };
  if (save.tycoon.vaults.includes(vaultId)) return { ok: true, reason: 'owned', price: 0 };
  if (vaultStatusOf(save.tycoon, vaultId) !== 'available') return { ok: false, reason: 'locked' };
  const price = vault.vaultPrice;
  if (save.money < price) return { ok: false, reason: 'cash', price, need: price - save.money };
  save.money -= price;
  save.tycoon.spent += price;
  save.tycoon.vaults.push(vaultId);
  if (!save.tycoon.games.includes(vault.starter)) save.tycoon.games.push(vault.starter);
  addLedger({ game: 'cash', text: `Tycoon: bought ${vault.name} (${GAME_INFO[vault.starter]?.name || vault.starter} added)`, amount: -price });
  persist();
  return { ok: true, price, starter: vault.starter };
}

export function isOpen(id) {
  if (!GAME_INFO[id]) return false;
  // Full casino opens every game. Tycoon opens only bought games (poker at start).
  if (!isTycoon()) return true;
  return Boolean(save.tycoon?.games?.includes(id));
}

export function costOf() {
  return 0;
}

export function canBuild() {
  return false;
}

export function buildRoom() {
  return false;
}

export function addMoney(amount, reason = '') {
  const delta = Math.round(amount);
  if (!delta) return save.money;
  save.money = Math.max(0, save.money + delta);
  if (reason) addLedger({ game: 'cash', text: reason, amount: delta });
  persist();
  return save.money;
}

function addLedger(entry) {
  save.ledger.unshift({ ...entry, t: Date.now() });
  save.ledger = save.ledger.slice(0, 16);
}

// Record a finished match/hand. win=true pays out, win=false is a loss, null is a draw/quit.
export function recordResult(game, win, amount = 0) {
  if (!save.stats[game]) save.stats[game] = blankStats();
  const st = save.stats[game];
  if (win === null) {
    persist();
    return st;
  }
  st.played += 1;
  if (win) {
    st.wins += 1;
    st.streak += 1;
    st.bestStreak = Math.max(st.bestStreak, st.streak);
    st.earned += Math.max(0, Math.round(amount));
    save.money += Math.max(0, Math.round(amount));
    addLedger({ game, text: `${GAME_INFO[game]?.name || game} — WIN`, amount: Math.round(amount) });
    if (game === 'house') { save.exp2.houseWins = (save.exp2.houseWins || 0) + 1; save.exp2.tables = save.exp2.tables || []; }
  } else {
    st.losses += 1;
    st.streak = 0;
    addLedger({ game, text: `${GAME_INFO[game]?.name || game} — LOSS`, amount: 0 });
  }
  persist();
  if (win) { checkExp2Unlocks(); checkExp2Achievements('', game); }
  return st;
}

export function setMuted(muted) {
  save.muted = Boolean(muted);
  persist();
}

export function setEntered() {
  save.entered = true;
  persist();
}

export function totalWins() {
  let n = 0;
  for (const id of ALL_GAMES) n += save.stats[id]?.wins || 0;
  return n;
}

export function totalLosses() {
  let n = 0;
  for (const id of ALL_GAMES) n += save.stats[id]?.losses || 0;
  return n;
}

export function bestStreakAny() {
  let n = 0;
  for (const id of ALL_GAMES) n = Math.max(n, save.stats[id]?.bestStreak || 0);
  return n;
}

export function winsDistinctGames() {
  return ALL_GAMES.filter((id) => (save.stats[id]?.wins || 0) > 0).length;
}

export function isVipUnlocked() {
  return totalWins() >= VIP_WINS_REQUIRED;
}

// ----- Universal injury / health state -----
export function addInjury(type, amount = 1) {
  if (!INJURY_TYPES.includes(type) || type === 'health') return save.injuries;
  save.injuries[type] = Math.max(0, Math.min(3, (save.injuries[type] || 0) + amount));
  persist();
  return save.injuries;
}

export function damageHealth(amount) {
  save.health = Math.max(0, Math.min(save.maxHealth, save.health - Math.round(amount)));
  save.playerTrauma = save.playerTrauma || { hits: 0, scars: 0 };
  save.playerTrauma.hits = (save.playerTrauma.hits || 0) + 1;
  persist();
  return save.health;
}

// Blackjack finger loss is permanent until the Medical Bay treats the player.
export function loseFinger(amount = 1) {
  save.fingersLost = Math.max(0, Math.min(5, (save.fingersLost || 0) + Math.round(amount)));
  save.injuries.hand = Math.max(0, Math.min(3, (save.injuries.hand || 0) + 1));
  save.money = Math.max(0, save.money);
  save.ledger.unshift({ game: 'injury', text: 'Lost a finger at the Blackjack Den', amount: 0, t: Date.now() });
  save.ledger = save.ledger.slice(0, 16);
  persist();
  return save.fingersLost;
}

export function restoreHealth(amount) {
  save.health = Math.max(0, Math.min(save.maxHealth, save.health + Math.round(amount)));
  persist();
  return save.health;
}

export function healAll(cost = 0) {
  if (cost > save.money) return false;
  if (cost > 0) save.money -= cost;
  save.injuries = { hand: 0, arm: 0, leg: 0, head: 0 };
  save.health = save.maxHealth;
  save.fingersLost = 0;
  save.playerTrauma = { hits: 0, scars: 0 };
  addLedger({ game: 'cash', text: 'Medical bay treatment', amount: -cost });
  persist();
  return true;
}

export function injuryCount() {
  return INJURY_TYPES.reduce((n, t) => n + (t === 'health' ? 0 : save.injuries[t] || 0), 0);
}

// ----- AI gambler memory -----
export function recordMemory(gamblerId, win, gameId) {
  if (!gamblerId) return;
  const m = save.memory[gamblerId] || { met: false, wins: 0, losses: 0, lastGame: '', lastResult: '', respect: 0 };
  m.met = true;
  m.lastGame = gameId;
  m.lastResult = win ? 'player-win' : 'player-loss';
  if (win) {
    m.wins += 1;
    m.respect = Math.min(100, m.respect + 6);
  } else {
    m.losses += 1;
    m.respect = Math.max(0, m.respect - 2);
  }
  save.memory[gamblerId] = m;
  persist();
  return m;
}

export function getMemory(gamblerId) {
  return save.memory[gamblerId] || null;
}

// ----- VIP cosmetics -----
export function unlockCosmetic(id) {
  if (!COSMETICS.some((c) => c.id === id)) return false;
  if (!save.vip.cosmetics.includes(id)) {
    save.vip.cosmetics.push(id);
    persist();
    return true;
  }
  return false;
}

export function equipCosmetic(id) {
  if (id !== 'none' && !save.vip.cosmetics.includes(id)) return false;
  save.vip.equipped = id;
  persist();
  return true;
}

export function equipMenuVisible() {
  return save.vip.cosmetics.length > 0;
}

export function checkAutoCosmetics() {
  let changed = false;
  const tryUnlock = (id, ok) => {
    if (ok && !save.vip.cosmetics.includes(id)) {
      save.vip.cosmetics.push(id);
      changed = true;
    }
  };
  tryUnlock('brass-knuckles', totalWins() >= 5);
  tryUnlock('blood-tux', (save.vip.championships || 0) > 0);
  tryUnlock('gold-cuffs', bestStreakAny() >= 3);
  tryUnlock('crown', winsDistinctGames() >= 14);
  if (changed) persist();
  return changed;
}

export function resetProgress() {
  const keepMute = save.muted;
  const keepMode = save.mode === 'tycoon' ? 'tycoon' : 'casino';
  save = freshSave();
  save.muted = keepMute;
  save.mode = keepMode;
  save.money = save.wallets[keepMode];
  persist();
}


// ----- Expansion 2: best records, daily challenges, achievements, tables, coin designs -----
function sectionWins(order) {
  return order.reduce((n, id) => n + (save.stats[id]?.wins || 0), 0);
}

export function exp2Summary() {
  const newWins = EXP2_ORDER.filter((id) => id !== HOUSE_ID).reduce((n, id) => n + (save.stats[id]?.wins || 0), 0);
  return {
    mindWins: sectionWins(MIND_ORDER),
    moneyWins: sectionWins(MONEY_ORDER),
    tourneyWins: sectionWins(TOURNEY_ORDER),
    newWins,
    houseWins: save.exp2.houseWins || 0,
    tournamentsWon: save.exp2.tournamentsWon || 0,
    bestCount: Object.values(save.exp2.best).filter((b) => b && b.score > 0).length,
    dailyCompleted: save.exp2.dailyCompleted || 0,
  };
}

export function getBest(gameId) {
  return save.exp2.best[gameId] || null;
}

export function recordBest(gameId, score, difficulty = 'medium') {
  const exp2 = save.exp2;
  if (!exp2.best[gameId]) exp2.best[gameId] = { score: 0, difficulty: 'easy', wins: 0, t: 0 };
  const b = exp2.best[gameId];
  b.wins = (b.wins || 0) + 1;
  if (Number(score) > (b.score || 0)) {
    b.score = Math.round(Number(score) || 0);
    b.difficulty = difficulty;
    b.t = Date.now();
  }
  persist();
  checkExp2Unlocks();
  checkExp2Achievements(difficulty, gameId);
  return b;
}

export function exp2WinsIn(kind) {
  if (kind === 'mind') return sectionWins(MIND_ORDER);
  if (kind === 'money') return sectionWins(MONEY_ORDER);
  return sectionWins(TOURNEY_ORDER);
}

export function checkExp2Unlocks() {
  const exp2 = save.exp2;
  const add = (arr, id) => { if (!arr.includes(id)) { arr.push(id); return true; } return false; };
  let changed = false;
  const moneyWins = sectionWins(MONEY_ORDER);
  const mindWins = sectionWins(MIND_ORDER);
  if (moneyWins >= 3) changed = add(exp2.coinDesigns, 'obsidian') || changed;
  if (moneyWins >= 6) changed = add(exp2.coinDesigns, 'crimson') || changed;
  if (moneyWins >= 10) changed = add(exp2.coinDesigns, 'royal') || changed;
  if (mindWins >= 8) changed = add(exp2.tables, 'mind') || changed;
  if (moneyWins >= 8) changed = add(exp2.tables, 'money') || changed;
  if ((exp2.tournamentsWon || 0) > 0 || (exp2.houseWins || 0) > 0) changed = add(exp2.tables, 'velvet') || changed;
  if ((exp2.houseWins || 0) > 0) changed = add(exp2.coinDesigns, 'neon') || changed;
  if (changed) persist();
  return changed;
}

export function checkExp2Achievements(difficulty = '', gameId = '') {
  const exp2 = save.exp2;
  const add = (id) => { if (!exp2.achievements.includes(id)) { exp2.achievements.push(id); return true; } return false; };
  let changed = false;
  if ((save.stats[gameId]?.wins || 0) > 0) {
    if (MIND_ORDER.includes(gameId)) changed = add('mind-reader') || changed;
    if (MONEY_ORDER.includes(gameId)) changed = add('coin-keeper') || changed;
  }
  const distinctNew = EXP2_ORDER.filter((id) => (save.stats[id]?.wins || 0) > 0).length;
  if (distinctNew >= 5) changed = add('all-rounder') || changed;
  if ((exp2.dailyCompleted || 0) > 0) changed = add('daily-devotee') || changed;
  if (difficulty === 'insane') changed = add('insane-win') || changed;
  if ((exp2.tournamentsWon || 0) > 0) changed = add('tournament-ace') || changed;
  if ((exp2.houseWins || 0) > 0) changed = add('house-breaker') || changed;
  if (changed) persist();
  return changed;
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDaily() {
  const exp2 = save.exp2;
  const today = todayStr();
  if (!exp2.daily || exp2.daily.date !== today) {
    exp2.daily = { date: today, done: [], rewarded: false };
    persist();
  }
  let seed = 0;
  for (const ch of today) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = [...MIND_ORDER, ...MONEY_ORDER];
  const games = [];
  let s = seed || 7;
  for (let i = 0; i < 3; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    let idx = s % pool.length;
    while (games.some((g) => g.id === pool[idx])) idx = (idx + 1) % pool.length;
    const diffs = ['easy', 'medium', 'hard', 'insane'];
    games.push({ id: pool[idx], name: GAME_INFO[pool[idx]].name, difficulty: diffs[(s >>> 8) % 4], done: exp2.daily.done.includes(pool[idx]) });
  }
  return { date: today, games, done: exp2.daily.done, rewarded: Boolean(exp2.daily.rewarded), reward: DAILY_REWARD };
}

export function markDaily(gameId, difficulty = 'insane') {
  const exp2 = save.exp2;
  const daily = getDaily();
  const entry = daily.games.find((g) => g.id === gameId);
  const rank = { easy: 0, medium: 1, hard: 2, insane: 3 };
  const met = entry && (rank[difficulty] ?? 0) >= (rank[entry.difficulty] ?? 0);
  if (entry && met && !exp2.daily.done.includes(gameId)) {
    exp2.daily.done.push(gameId);
    if (exp2.daily.done.length >= 3 && !exp2.daily.rewarded) {
      exp2.daily.rewarded = true;
      exp2.dailyCompleted = (exp2.dailyCompleted || 0) + 1;
      addMoney(DAILY_REWARD, 'Daily challenge complete');
      checkExp2Achievements('', gameId);
      persist();
      return true;
    }
    persist();
    checkExp2Achievements('', gameId);
  }
  return false;
}

export function selectCoinDesign(id) {
  if (!save.exp2.coinDesigns.includes(id) || !COIN_DESIGNS.some((c) => c.id === id)) return false;
  save.exp2.coinDesign = id;
  persist();
  return true;
}

export function selectTable(id) {
  if (!save.exp2.tables.includes(id) || !TABLES.some((t) => t.id === id)) return false;
  save.exp2.table = id;
  persist();
  return true;
}

export function tournamentPool(id) {
  return save.exp2.pools[id] ?? TOURNAMENT_SEEDS[id] ?? GAME_INFO[id]?.pool ?? 0;
}

export function enterTournament(id) {
  // Tournaments are free to enter. Any optional wager is handled at the table.
  save.exp2.pools[id] = tournamentPool(id);
  persist();
  return { ok: true, pool: save.exp2.pools[id] };
}

export function settleTournament(id, won) {
  const seed = TOURNAMENT_SEEDS[id] ?? 0;
  const pool = tournamentPool(id);
  if (won) {
    save.exp2.pools[id] = seed;
    save.exp2.tournamentsWon = (save.exp2.tournamentsWon || 0) + 1;
    addMoney(pool, `${GAME_INFO[id].name} prize pool`);
    checkExp2Unlocks();
    checkExp2Achievements('', id);
    persist();
    return pool;
  }
  save.exp2.pools[id] = Math.max(seed, pool);
  persist();
  return 0;
}

export function noteTournamentWin(id) {
  save.exp2.tournamentsWon = (save.exp2.tournamentsWon || 0) + 1;
  checkExp2Unlocks();
  checkExp2Achievements('', id);
  persist();
}

export function formatMoney(n) {
  const v = Math.round(n);
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US');
}

export function topWinners(limit = 5) {
  const rows = [];
  for (const id of ALL_GAMES) {
    const st = save.stats[id];
    if (st && st.wins > 0) rows.push({ name: GAME_INFO[id].name, wins: st.wins, earned: st.earned, best: st.bestStreak, vip: id === 'vipchampionship' });
  }
  rows.sort((a, b) => b.earned - a.earned);
  return rows.slice(0, limit);
}
