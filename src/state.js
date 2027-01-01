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
    id: 'poker', name: 'POKER & ROULETTE', title: "TEXAS HOLD'EM — RUSSIAN ROULETTE", cost: 150, payout: 300,
    desc: "Texas Hold'em against two AI gamblers. Every losing hand faces the six-chamber revolver.",
    earn: 'Win match: +$300',
  },
  blackjack: {
    id: 'blackjack', name: 'BLACKJACK DEN', title: 'TWENTY-ONE — LOSE YOUR FINGERS', cost: 250, payout: 120,
    desc: 'Blackjack against the dealer. Each lost hand costs one finger. Win a hand to cash out.',
    earn: 'Win a hand: +$120',
  },
  sniper: {
    id: 'sniper', name: 'SNIPER RANGE', title: 'SNIPER DUEL — COVER AND KILL', cost: 400, payout: 250,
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
    desc: 'Full chess against the Executioner. Every capture explodes on the board. Checkmate ends the story.',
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

export const ORDER = ['chess', 'poker', 'blackjack', 'sniper'];

export const EXPANSION_ORDER = [
  'deathdice', 'roulettewheel', 'doubleornothing', 'fivecarddraw', 'wheelofmisfortune',
  'armwrestling', 'liarsdice', 'executionchess', 'lastmanstanding', 'quickdraw',
  'gauntlet', 'glasswalk', 'countdown', 'pit',
];

export const ALL_GAMES = [...ORDER, ...EXPANSION_ORDER, 'vipchampionship'];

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

function freshSave() {
  return {
    money: 0,
    built: { poker: false, blackjack: false, sniper: false },
    stats: blankStatsMap(),
    ledger: [],
    muted: false,
    entered: false,
    fingersLost: 0,
    injuries: { hand: 0, arm: 0, leg: 0, head: 0 },
    health: 100,
    maxHealth: 100,
    memory: {},
    vip: { cosmetics: [], equipped: 'none', championships: 0 },
  };
}

let save = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshSave();
    const data = JSON.parse(raw);
    const base = freshSave();
    const stats = blankStatsMap();
    for (const id of ALL_GAMES) stats[id] = { ...stats[id], ...(data.stats?.[id] || {}) };
    const injuries = { ...base.injuries };
    for (const t of Object.keys(injuries)) injuries[t] = Math.max(0, Number(data.injuries?.[t]) || 0);
    const memory = {};
    if (data.memory && typeof data.memory === 'object') {
      for (const k of Object.keys(data.memory)) {
        const m = data.memory[k] || {};
        memory[k] = { met: Boolean(m.met), wins: Number(m.wins) || 0, losses: Number(m.losses) || 0, lastGame: m.lastGame || '', lastResult: m.lastResult || '', respect: Number(m.respect) || 0 };
      }
    }
    const vip = { ...base.vip, ...(data.vip || {}) };
    vip.cosmetics = Array.isArray(vip.cosmetics) ? vip.cosmetics : [];
    vip.championships = Number(vip.championships) || 0;
    return {
      ...base,
      ...data,
      built: { ...base.built, ...(data.built || {}) },
      stats,
      ledger: Array.isArray(data.ledger) ? data.ledger.slice(0, 16) : [],
      injuries,
      health: Math.max(0, Math.min(100, Number.isFinite(data.health) ? data.health : 100)),
      memory,
      vip,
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
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* storage may be blocked */
  }
}

export function isOpen(id) {
  if (EXPANSION_ORDER.includes(id)) return true;
  if (id === 'vipchampionship') return isVipUnlocked();
  return id === 'chess' || Boolean(save.built[id]);
}

export function costOf(id) {
  return GAME_INFO[id]?.cost || 0;
}

export function canBuild(id) {
  return ORDER.includes(id) && id !== 'chess' && !isOpen(id) && save.money >= costOf(id);
}

export function buildRoom(id) {
  if (id === 'chess' || save.built[id]) return false;
  const cost = costOf(id);
  if (save.money < cost) return false;
  save.money -= cost;
  save.built[id] = true;
  addLedger({ game: id, text: `Built ${GAME_INFO[id].name}`, amount: -cost });
  persist();
  return true;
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
    if (game === 'blackjack') save.fingersLost = 0;
  } else {
    st.losses += 1;
    st.streak = 0;
    addLedger({ game, text: `${GAME_INFO[game]?.name || game} — LOSS`, amount: 0 });
  }
  persist();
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
  persist();
  return save.health;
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
  save = freshSave();
  save.muted = keepMute;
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
