// Persistent vault progress: cash, built rooms, career stats, hall of winners.

const KEY = 'gamevault-save-v1';

export const GAME_INFO = {
  chess: {
    id: 'chess',
    name: 'CHESS TABLE',
    title: 'DEADLY GAMBIT',
    tag: 'OPEN',
    cost: 0,
    payout: 150,
    desc: 'The only table in the empty vault. Beat the house AI at chess.',
    earn: 'Win: +$150',
  },
  poker: {
    id: 'poker',
    name: 'POKER & ROULETTE',
    title: "TEXAS HOLD'EM — RUSSIAN ROULETTE",
    tag: 'LOCKED',
    cost: 150,
    payout: 300,
    desc: "Texas Hold'em against two AI gamblers. Every losing hand faces the six-chamber revolver.",
    earn: 'Win match: +$300',
  },
  blackjack: {
    id: 'blackjack',
    name: 'BLACKJACK DEN',
    title: 'TWENTY-ONE — LOSE YOUR FINGERS',
    tag: 'LOCKED',
    cost: 250,
    payout: 120,
    desc: 'Blackjack against the dealer. Each lost hand costs one finger. Win a hand to cash out.',
    earn: 'Win a hand: +$120',
  },
  sniper: {
    id: 'sniper',
    name: 'SNIPER RANGE',
    title: 'SNIPER DUEL — COVER AND KILL',
    tag: 'LOCKED',
    cost: 400,
    payout: 250,
    desc: 'A tactical duel behind destructible cover. Break the walls, watch your own.',
    earn: 'Win duel: +$250',
  },
};

export const ORDER = ['chess', 'poker', 'blackjack', 'sniper'];

function blankStats() {
  return { played: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, earned: 0 };
}

function freshSave() {
  return {
    money: 0,
    built: { poker: false, blackjack: false, sniper: false },
    stats: { chess: blankStats(), poker: blankStats(), blackjack: blankStats(), sniper: blankStats() },
    ledger: [],
    muted: false,
    entered: false,
    fingersLost: 0,
  };
}

let save = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshSave();
    const data = JSON.parse(raw);
    const base = freshSave();
    return {
      ...base,
      ...data,
      built: { ...base.built, ...(data.built || {}) },
      stats: {
        chess: { ...base.stats.chess, ...(data.stats?.chess || {}) },
        poker: { ...base.stats.poker, ...(data.stats?.poker || {}) },
        blackjack: { ...base.stats.blackjack, ...(data.stats?.blackjack || {}) },
        sniper: { ...base.stats.sniper, ...(data.stats?.sniper || {}) },
      },
      ledger: Array.isArray(data.ledger) ? data.ledger.slice(0, 12) : [],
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
  return id === 'chess' || Boolean(save.built[id]);
}

export function costOf(id) {
  return GAME_INFO[id]?.cost || 0;
}

export function canBuild(id) {
  return id !== 'chess' && !isOpen(id) && save.money >= costOf(id);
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
  save.ledger = save.ledger.slice(0, 12);
}

// Record a finished match/hand. win=true pays out, win=false is a loss, null is a draw/quit.
export function recordResult(game, win, amount = 0) {
  const st = save.stats[game] || blankStats();
  if (win === null) {
    persist();
    return save.stats[game];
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
  save.stats[game] = st;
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
  for (const id of ORDER) {
    const st = save.stats[id];
    if (st.wins > 0) rows.push({ name: GAME_INFO[id].name, wins: st.wins, earned: st.earned, best: st.bestStreak });
  }
  rows.sort((a, b) => b.earned - a.earned);
  return rows.slice(0, limit);
}
