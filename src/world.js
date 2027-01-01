// Persistent living casino: 3D aftermath remnants, cleaner schedule and history wall records.
// Everything here survives reload. Remnants are real records that hub.js turns into 3D objects.
import * as state from './state.js';
import * as living from './living.js';

const HUB_X = 20;
const HUB_Z = 15;

export const KIND_LABELS = {
  finger: 'SEVERED FINGER',
  blood: 'BLOOD STAIN',
  bloodtrail: 'BLOOD TRAIL',
  shoe: 'DROPPED SHOE',
  bullet: 'BULLET HOLE',
  body: 'COVERED BODY',
  debris: 'BROKEN CONCRETE',
  cards: 'ABANDONED CARDS',
  chips: 'SCATTERED CHIPS',
  dice: 'ABANDONED DICE',
  chair: 'BROKEN CHAIR',
  glass: 'BROKEN GLASS',
  coins: 'SPILLED COINS',
  bottle: 'SPILLED DRINK',
};

export const BASE_HISTORY = [
  { id: 'h-walter', name: 'WALTER FINCH', game: 'BLACKJACK DEN', record: '4L · 0W', outcome: 'TOOK THE CLEAVER', status: 'claimed', seed: 11 },
  { id: 'h-mara', name: 'MARA VOSS', game: 'THE PIT', record: 'ROUND 3 KO', outcome: 'CARRIED OUT', status: 'claimed', seed: 23 },
  { id: 'h-eddie', name: 'EDDIE LUX', game: 'POKER & ROULETTE', record: '2 GAMBLERS BEATEN', outcome: 'LIVE ROUND · CHAMBER 4', status: 'claimed', seed: 37 },
  { id: 'h-june', name: 'JUNE PARKER', game: 'CHESS TABLE', record: '12W · 1L', outcome: 'WALKED OUT RICH', status: 'survivor', seed: 41 },
  { id: 'h-tobias', name: 'TOBIAS REED', game: 'DEATH DICE', record: 'MATCH LOST', outcome: 'LEFT A FINGER', status: 'claimed', seed: 53 },
  { id: 'h-nadia', name: 'NADIA KOVAC', game: 'THE GLASS WALK', record: 'ROW 4 FALL', outcome: 'LIMPED AWAY', status: 'survivor', seed: 67 },
  { id: 'h-sam', name: 'SAM ODELL', game: 'SNIPER RANGE', record: 'DUEL LOST', outcome: 'BULLET IN THE WALL', status: 'claimed', seed: 71 },
  { id: 'h-ivy', name: 'IVY CHEN', game: 'MONEY ROOM', record: '22 COIN WINS', outcome: 'STILL BREATHING', status: 'survivor', seed: 83 },
  { id: 'h-omar', name: 'OMAR BLACK', game: 'LIAR\'S DICE', record: 'CAUGHT BLUFFING', outcome: 'MISSING', status: 'missing', seed: 97 },
  { id: 'h-elena', name: 'ELENA MARCH', game: 'VIP CHAMPIONSHIP', record: 'ONE ROUND TAKEN', outcome: 'THE HOUSE KEPT HER', status: 'claimed', seed: 103 },
];

// Where a room's remnants land in the walkable hub. Coordinates match hub.js station positions.
const ANCHOR = {
  chess: { x: 0, z: 0.2, room: 'CENTRAL HALL' },
  poker: { x: -4.8, z: -2.8, room: 'POKER ROOM' },
  blackjack: { x: 4.8, z: -2.8, room: 'BLACKJACK DEN' },
  sniper: { x: 14.0, z: -10.0, room: 'SNIPER RANGE' },
  expansion: { x: -16.8, z: -10.0, room: 'UNDERGROUND WING' },
  medical: { x: -14.5, z: 9.0, room: 'MEDICAL BAY' },
  vip: { x: 14.5, z: 9.0, room: 'VIP LOUNGE' },
  mind: { x: -13.2, z: 0.0, room: 'MIND ROOM' },
  money: { x: 13.2, z: 0.0, room: 'MONEY ROOM' },
  events: { x: 0.0, z: -8.8, room: 'TOURNAMENT FLOOR' },
};

const MIND_IDS = new Set(['combination', 'sliding', 'checkmate', 'wires', 'shapes', 'memorytest', 'labyrinth', 'decoder', 'gears', 'matchstick', 'safecracker', 'colorchaos', 'crossing', 'laser', 'finalriddle']);
const MONEY_IDS = new Set(['coinflip', 'coinslide', 'coinstack', 'cointoss', 'coincatch', 'coinmatch', 'coinmemory', 'highestcoin', 'coinrace', 'coindrop', 'cointower', 'threecoins', 'coinshuffle', 'coincollector', 'goldencoin']);
const EVENT_IDS = new Set(['puzzleduel', 'coinwars', 'brainvsbrain', 'vaultrace', 'doubleorsolve', 'survival', 'house']);

export function stationForGame(gameId) {
  if (!gameId) return 'events';
  if (ANCHOR[gameId]) return gameId;
  if (gameId === 'executionchess') return 'expansion';
  if (gameId === 'vipchampionship') return 'vip';
  if (MIND_IDS.has(gameId)) return 'mind';
  if (MONEY_IDS.has(gameId)) return 'money';
  if (EVENT_IDS.has(gameId)) return 'events';
  return 'expansion';
}

export function anchorForGame(gameId) {
  return ANCHOR[stationForGame(gameId)] || ANCHOR.events;
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < String(s).length; i++) {
    h ^= String(s).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function refs() {
  const save = state.getSave();
  if (!save.aftermath || typeof save.aftermath !== 'object') {
    save.aftermath = { remnants: [], cleanedCount: 0, lastClean: 0, cleanliness: 100 };
  }
  if (!Array.isArray(save.aftermath.remnants)) save.aftermath.remnants = [];
  if (!Array.isArray(save.history)) save.history = [];
  if (!save.playerTrauma) save.playerTrauma = { hits: 0, scars: 0 };
  return save;
}

function pickKinds(gameId, c = {}) {
  const kinds = [];
  const add = (k) => { if (k && !kinds.includes(k)) kinds.push(k); };
  const type = c?.type || '';
  if (type === 'elimination') {
    add('body'); add('blood');
    if (gameId === 'sniper' || gameId === 'executionchess' || gameId === 'quickdraw' || gameId === 'poker') add('bullet');
    else add('debris');
  }
  if (type === 'hand') { add('finger'); add('blood'); }
  if (type === 'leg') { add('bloodtrail'); add('shoe'); }
  if (type === 'arm' || type === 'head') add('blood');
  if (type === 'health') add('blood');
  if (type === 'glass') add('glass');
  if (type === 'shot') add('bullet');

  const g = gameId || '';
  if (g === 'blackjack') { add('finger'); add('blood'); }
  else if (g === 'poker') { add('bullet'); add('blood'); add('cards'); }
  else if (g === 'sniper' || g === 'executionchess') { add('bullet'); add('debris'); }
  else if (g === 'deathdice' || g === 'liarsdice') { add('dice'); add('blood'); }
  else if (g === 'roulettewheel') { add('bullet'); add('blood'); }
  else if (g === 'quickdraw') { add('bullet'); add('blood'); }
  else if (g === 'pit' || g === 'armwrestling') { add('blood'); add('chair'); add('shoe'); }
  else if (g === 'glasswalk') { add('glass'); add('bloodtrail'); add('shoe'); }
  else if (g === 'gauntlet') { add('debris'); add('chair'); add('blood'); }
  else if (g === 'countdown') { add('debris'); add('blood'); }
  else if (g === 'wheelofmisfortune') { add('chips'); add('blood'); }
  else if (g === 'doubleornothing' || g === 'goldencoin') { add('coins'); add('blood'); }
  else if (g === 'fivecarddraw') { add('cards'); add('chips'); }
  else if (g === 'lastmanstanding') { add('body'); add('blood'); add('debris'); }
  else if (g === 'vipchampionship' || g === 'vip') { add('cards'); add('chips'); add('blood'); }
  else if (MIND_IDS.has(g)) { add('cards'); add('blood'); }
  else if (MONEY_IDS.has(g)) { add('coins'); add('chips'); add('blood'); }
  else if (EVENT_IDS.has(g)) { add('chips'); add('cards'); add('blood'); }
  else if (g === 'chess') { add('chips'); add('cards'); }

  if (!kinds.length) { add('chips'); add('cards'); add('blood'); }
  return kinds.slice(0, 3);
}

function placeNear(gameId, kind, n) {
  const a = anchorForGame(gameId);
  const h = hashStr(`${gameId}:${kind}:${n}:${(refs().aftermath.remnants.length)}`);
  const h2 = hashStr(`${kind}:${gameId}:${n + 17}`);
  const isBody = kind === 'body';
  const dist = isBody ? 2.0 + h * 1.0 : 1.15 + h * 1.75;
  const ang = h2 * Math.PI * 2;
  let x = a.x + Math.cos(ang) * dist;
  let z = a.z + Math.sin(ang) * dist;
  x = Math.max(-HUB_X + 1.3, Math.min(HUB_X - 1.3, x));
  z = Math.max(-HUB_Z + 1.3, Math.min(HUB_Z - 1.3, z));
  return { x, z, rot: h2 * Math.PI * 2, s: 0.85 + h * 0.35 };
}

export function spawnRemnant(gameId, kind, opts = {}) {
  const save = refs();
  const n = save.aftermath.remnants.length;
  const pos = placeNear(gameId, kind, n);
  const entry = {
    id: `r-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    kind,
    gameId: gameId || 'unknown',
    station: stationForGame(gameId),
    x: opts.x ?? pos.x,
    z: opts.z ?? pos.z,
    rot: opts.rot ?? pos.rot,
    s: opts.s ?? pos.s,
    t: Date.now(),
    cleaned: false,
    trace: false,
  };
  save.aftermath.remnants.unshift(entry);
  // Bound storage: keep active remnants plus a small set of cleaned traces.
  const active = save.aftermath.remnants.filter((r) => !r.cleaned);
  const cleaned = save.aftermath.remnants.filter((r) => r.cleaned);
  save.aftermath.remnants = [...active.slice(0, 54), ...cleaned.slice(0, 20)];
  save.aftermath.cleanliness = Math.max(0, Math.min(100, 100 - active.length * 3));
  state.persist();
  return entry;
}

export function recordConsequence(gameId, consequence) {
  const save = refs();
  const kinds = pickKinds(gameId, consequence);
  if (consequence && (consequence.type === 'hand' || consequence.label?.includes('FINGER'))) {
    // Finger-table losses use the real hand count and leave one finger object per loss.
    if (gameId !== 'blackjack') {
      const fingers = Math.min(5, (save.fingersLost || 0) + 1);
      save.fingersLost = fingers;
      save.injuries.hand = Math.min(3, (save.injuries.hand || 0) + 1);
      state.persist();
    }
  }
  save.playerTrauma.scars = (save.playerTrauma.scars || 0) + 1;
  const spawned = kinds.map((kind) => spawnRemnant(gameId, kind));
  living.onRemnant(gameId, kinds[0], save);
  state.persist();
  return spawned;
}

export function recordHistory(gameId, won, opts = {}) {
  const save = refs();
  const info = state.GAME_INFO[gameId] || { name: gameId || 'UNKNOWN TABLE' };
  const health = save.health;
  const eliminated = Boolean(opts.eliminated) || health <= 0;
  let status = 'breathing';
  let outcome = 'STILL BREATHING';
  if (won) { status = 'survivor'; outcome = opts.outcome || 'WALKED OUT A WINNER'; }
  else if (eliminated) { status = 'claimed'; outcome = opts.outcome || 'CLAIMED BY THE VAULT'; }
  else { status = 'breathing'; outcome = opts.outcome || `LOST AT ${info.name}`; }
  const entry = {
    id: `p-${Date.now().toString(36)}`,
    name: opts.name || 'YOU',
    player: true,
    gameId,
    game: info.name || gameId,
    record: won ? `+${state.formatMoney(opts.amount || 0)}` : `HP ${health}/${save.maxHealth || 100}`,
    outcome,
    status,
    seed: 100 + (save.history.length * 37 % 250),
    t: Date.now(),
  };
  save.history.unshift(entry);
  save.history = save.history.slice(0, 30);
  state.persist();
  return entry;
}

export function historyEntries(limit = 12) {
  const save = refs();
  return [...save.history, ...BASE_HISTORY].slice(0, limit);
}

export function remnantList() {
  const save = refs();
  return save.aftermath.remnants.filter((r) => !r.cleaned || r.trace).slice();
}

export function activeRemnants() {
  return refs().aftermath.remnants.filter((r) => !r.cleaned);
}

export function markCleaned(id) {
  const save = refs();
  const r = save.aftermath.remnants.find((x) => x.id === id);
  if (!r || r.cleaned) return false;
  r.cleaned = true;
  r.trace = ['blood', 'bloodtrail', 'bullet', 'body', 'glass', 'bottle'].includes(r.kind);
  save.aftermath.cleanedCount = (save.aftermath.cleanedCount || 0) + 1;
  const active = save.aftermath.remnants.filter((x) => !x.cleaned);
  const cleaned = save.aftermath.remnants.filter((x) => x.cleaned);
  save.aftermath.remnants = [...active.slice(0, 54), ...cleaned.slice(0, 20)];
  save.aftermath.cleanliness = Math.max(0, Math.min(100, 100 - active.length * 3 + Math.min(12, cleaned.length)));
  state.persist();
  return true;
}

// The cleaner appears when old enough active remnants exist and the floor has waited a while.
export function cleanerCanWork(now = Date.now()) {
  const save = refs();
  const old = save.aftermath.remnants.filter((r) => !r.cleaned && now - (r.t || 0) > 12000);
  if (!old.length) return null;
  const wait = 45000;
  if (now - (save.aftermath.lastClean || 0) < wait) return null;
  return old.sort((a, b) => (a.t || 0) - (b.t || 0))[0];
}

export function noteCleaner(now = Date.now()) {
  const save = refs();
  save.aftermath.lastClean = now;
  state.persist();
}

export function worldSummary() {
  const save = refs();
  const active = save.aftermath.remnants.filter((r) => !r.cleaned);
  return {
    active: active.length,
    cleaned: save.aftermath.cleanedCount || 0,
    cleanliness: save.aftermath.cleanliness ?? 100,
    history: save.history.length,
    fingersLost: save.fingersLost || 0,
  };
}

// Used by the history wall and HUD. Produces a stable portrait seed from any entry.
export function portraitSeed(entry) {
  if (typeof entry?.seed === 'number') return entry.seed;
  return Math.floor(hashStr(entry?.id || entry?.name || 'x') * 997);
}
