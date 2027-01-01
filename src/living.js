// Expansion 3 — The Living House.
// Persistent population, independent NPC schedules, adaptive memory, economy, loans,
// room states, reputation, achievements, story clues and a narrative event director.
// Single-player simulation only. Everything is stored in save.living.

import * as state from './state.js';

const VERSION = 1;
const MAX_PRESENT = 10;
const ROSTER_SEED = 90217;

export const TRAITS = ['Aggressive', 'Nervous', 'Confident', 'Greedy', 'Friendly', 'Arrogant', 'Paranoid', 'Manipulative', 'Competitive', 'Unpredictable'];

export const ROOM_META = {
  chess: { name: 'CHESS TABLE', room: 'Central Hall' },
  poker: { name: 'POKER & ROULETTE', room: 'Poker Room' },
  blackjack: { name: 'BLACKJACK DEN', room: 'Blackjack Room' },
  sniper: { name: 'SNIPER RANGE', room: 'Sniper Range' },
  expansion: { name: 'UNDERGROUND WING', room: 'Underground Wing' },
  medical: { name: 'MEDICAL BAY / RECOVERY WARD', room: 'Medical Bay' },
  vip: { name: 'VIP LOUNGE', room: 'VIP Lounge' },
  mind: { name: 'THE MIND ROOM', room: 'Mind Room' },
  money: { name: 'THE MONEY ROOM', room: 'Money Room' },
  events: { name: 'TOURNAMENT FLOOR', room: 'Tournament Floor' },
  bar: { name: 'THE BAR', room: 'Casino Bar' },
  surveillance: { name: 'SURVEILLANCE', room: 'Surveillance Control' },
  owner: { name: "OWNER'S OFFICE", room: "Owner's Office" },
  maintenance: { name: 'MAINTENANCE', room: 'Maintenance Basement' },
};

export const ROOM_IDS = Object.keys(ROOM_META);

// Walkable hub targets for the living crowd. These mirror the physical hub layout.
export const HUB_SPOTS = {
  entrance: [0, 14.2],
  hall: [0, 7.4],
  central: [0, 3.4],
  chess: [0, 0.2],
  poker: [-4.8, -2.8],
  blackjack: [4.8, -2.8],
  sniper: [14.0, -10.0],
  expansion: [-18.2, -10.0],
  medical: [-14.5, 9.0],
  vip: [14.5, 9.0],
  mind: [-13.2, 0.0],
  money: [13.2, 0.0],
  events: [0, -8.8],
  bar: [-3.4, 8.8],
  surveillance: [16.2, -2.9],
  owner: [18.1, -6.7],
  maintenance: [-17.3, 6.7],
  barSpot: [-2.2, 8.2],
  cashier: [3.4, 11.6],
  darkCorner: [8.8, 6.8],
  corridor: [0, -4.4],
};

const CORE_NPCS = [
  { id: 'victor', name: 'VICTOR KANE', short: 'VICTOR', role: 'High roller', traits: ['Arrogant', 'Competitive', 'Greedy'], gameId: 'poker', style: 'Aggressive', money: 2400, skill: 0.82, temperament: 'Easily frustrated',
    look: { coat: 0x3a1218, trousers: 0x171214, skin: 0xd4a47f, hair: 0x1e1510, hat: 'fedora', female: false, accent: 0xc58f3a } },
  { id: 'marcus', name: 'MARCUS VALE', short: 'MARCUS', role: 'Beginner', traits: ['Nervous', 'Friendly', 'Paranoid'], gameId: 'blackjack', style: 'Conservative', money: 70, skill: 0.28, temperament: 'Avoids confrontations',
    look: { coat: 0x31475a, trousers: 0x23262d, skin: 0xb78663, hair: 0x241a12, hat: 'none', female: false, accent: 0x8fb4d4 } },
  { id: 'dahlia', name: 'DAHLIA ROSS', short: 'DAHLIA', role: 'Regular gambler', traits: ['Friendly', 'Greedy', 'Unpredictable'], gameId: 'deathdice', style: 'Playful', money: 310, skill: 0.5, temperament: 'Loves a crowd',
    look: { coat: 0x5c2560, trousers: 0x1f1924, skin: 0xe0b08a, hair: 0x51221f, hat: 'none', female: true, accent: 0xe0b04a } },
  { id: 'ezra', name: 'EZRA COBB', short: 'EZRA', role: 'Regular gambler', traits: ['Nervous', 'Friendly', 'Greedy'], gameId: 'liarsdice', style: 'Cautious', money: 140, skill: 0.44, temperament: 'Quiet',
    look: { coat: 0x334434, trousers: 0x1a1d1a, skin: 0x9d6e4e, hair: 0x3b3022, hat: 'cap', female: false, accent: 0x9fe0b0 } },
  { id: 'juno', name: 'JUNO PIKE', short: 'JUNO', role: 'Spectator', traits: ['Manipulative', 'Friendly', 'Paranoid'], gameId: 'fivecarddraw', style: 'Observing', money: 190, skill: 0.55, temperament: 'Collects secrets',
    look: { coat: 0x4b3f62, trousers: 0x201d29, skin: 0xcda27f, hair: 0x120f0c, hat: 'none', female: true, accent: 0xd6b3ff } },
  { id: 'kane', name: 'OFFICER KANE', short: 'KANE', role: 'Security', traits: ['Aggressive', 'Paranoid', 'Confident'], gameId: '', style: 'Watchful', money: 0, skill: 0.6, temperament: 'Short temper',
    look: { coat: 0x222830, trousers: 0x15181c, skin: 0xbf8f6a, hair: 0x0d0c0b, hat: 'cap', female: false, accent: 0x9fb6c9 } },
  { id: 'rosa', name: 'ROSA MENDES', short: 'ROSA', role: 'Cleaner', traits: ['Friendly', 'Nervous', 'Paranoid'], gameId: '', style: 'Mop and bucket', money: 0, skill: 0.2, temperament: 'Avoids the dark rooms',
    look: { coat: 0x5b615a, trousers: 0x2a2d2b, skin: 0xb98964, hair: 0x1d1512, hat: 'cap', female: true, accent: 0xc9c2b2 } },
  { id: 'wren', name: 'DR. WREN', short: 'DR. WREN', role: 'Medical staff', traits: ['Confident', 'Manipulative', 'Nervous'], gameId: '', style: 'Calm and exact', money: 0, skill: 0.5, temperament: 'Cold under pressure',
    look: { coat: 0xd9ded8, trousers: 0xcbd2cc, skin: 0xd6aa87, hair: 0x2a1b13, hat: 'nurse', female: true, accent: 0x73d9a5, apron: true } },
  { id: 'gault', name: 'MR. GAULT', short: 'GAULT', role: 'Management', traits: ['Arrogant', 'Manipulative', 'Greedy'], gameId: '', style: 'Supervisor', money: 0, skill: 0.7, temperament: 'Never raises his voice',
    look: { coat: 0x1f1a18, trousers: 0x15110f, skin: 0xc79a77, hair: 0x5a5550, hat: 'none', female: false, accent: 0xd9a54c } },
  { id: 'iva', name: 'IVA SOKOL', short: 'IVA', role: 'Loan collector', traits: ['Aggressive', 'Greedy', 'Unpredictable'], gameId: '', style: 'Debt collector', money: 600, skill: 0.65, temperament: 'Patient until she is not',
    look: { coat: 0x3a1f1c, trousers: 0x1b1616, skin: 0xd0a07c, hair: 0x14100e, hat: 'none', female: true, accent: 0xb3262c } },
  { id: 'stranger', name: 'M. (THE STRANGER)', short: 'M.', role: 'Suspicious stranger', traits: ['Paranoid', 'Manipulative', 'Confident'], gameId: 'chess', style: 'Speaks in questions', money: 0, skill: 0.75, temperament: 'Always half-turned away',
    look: { coat: 0x1b2322, trousers: 0x121615, skin: 0xb98b67, hair: 0x0f0d0c, hat: 'hood', female: false, accent: 0x7dffd0, mask: true } },
  { id: 'countess', name: 'COUNTESS LYRA', short: 'COUNTESS', role: 'VIP gambler', traits: ['Arrogant', 'Greedy', 'Competitive'], gameId: 'vipchampionship', style: 'High stakes', money: 5200, skill: 0.88, temperament: 'Bored by ordinary tables',
    look: { coat: 0x4a0f2f, trousers: 0x1c1218, skin: 0xdcb492, hair: 0xd8d0c4, hat: 'none', female: true, accent: 0xffd27a, dress: true } },
  { id: 'benny', name: 'BENNY QUAY', short: 'BENNY', role: 'Beginner', traits: ['Friendly', 'Nervous', 'Unpredictable'], gameId: 'coinflip', style: 'Lucky guesser', money: 45, skill: 0.24, temperament: 'Laughs when scared',
    look: { coat: 0x4a5a3a, trousers: 0x23281f, skin: 0xc9946f, hair: 0x2b1f15, hat: 'cap', female: false, accent: 0xffe27a } },
  { id: 'odette', name: 'ODETTE MARCH', short: 'ODETTE', role: 'Regular gambler', traits: ['Competitive', 'Paranoid', 'Confident'], gameId: 'wheelofmisfortune', style: 'Calculated', money: 420, skill: 0.62, temperament: 'Hates losing',
    look: { coat: 0x443a26, trousers: 0x1b1814, skin: 0xd8aa86, hair: 0x3a2a1c, hat: 'fedora', female: false, accent: 0xffc46b } },
  { id: 'vera', name: "VERA 'ICE' KRUPIN", short: 'VERA', role: 'Regular gambler', traits: ['Aggressive', 'Confident', 'Competitive'], gameId: 'poker', style: 'Aggressive shark', money: 1150, skill: 0.86, temperament: 'Never blinks first',
    look: { coat: 0x541218, trousers: 0x161214, skin: 0xd0a07c, hair: 0x241511, hat: 'fedora', female: true, accent: 0xffb56b } },
  { id: 'milo', name: "MILO 'STACK' BARLOW", short: 'MILO', role: 'Regular gambler', traits: ['Nervous', 'Greedy', 'Unpredictable'], gameId: 'fivecarddraw', style: 'Cautious bluffer', money: 520, skill: 0.48, temperament: 'Counts everything',
    look: { coat: 0x27402f, trousers: 0x1a1614, skin: 0xc4916d, hair: 0x3a2a1c, hat: 'cap', female: false, accent: 0x9fe0b0 } },
  { id: 'lola', name: "LOLA 'LUCKY' VANCE", short: 'LOLA', role: 'High roller', traits: ['Confident', 'Unpredictable', 'Greedy'], gameId: 'deathdice', style: 'Dice showgirl', money: 980, skill: 0.58, temperament: 'Thrives on attention',
    look: { coat: 0x7c2d5a, trousers: 0x1e1720, skin: 0xe0b08a, hair: 0x2b1812, hat: 'none', female: true, accent: 0xffb3d9, dress: true } },
  { id: 'hex', name: 'HEX', short: 'HEX', role: 'Suspicious stranger', traits: ['Manipulative', 'Unpredictable', 'Paranoid'], gameId: 'liarsdice', style: 'Masked liar', money: 760, skill: 0.78, temperament: 'Never shows a face',
    look: { coat: 0x5a3d7a, trousers: 0x1a1422, skin: 0xcda27f, hair: 0x120e10, hat: 'hood', female: false, accent: 0xd6b3ff, mask: true } },
  { id: 'rook', name: "ROOK 'THE EXECUTIONER'", short: 'ROOK', role: 'Regular gambler', traits: ['Arrogant', 'Competitive', 'Paranoid'], gameId: 'chess', style: 'Cold tactician', money: 1500, skill: 0.92, temperament: 'Silent',
    look: { coat: 0x2a1414, trousers: 0x141010, skin: 0xbc8a66, hair: 0x100c0a, hat: 'hood', female: false, accent: 0xff8a73, mask: true } },
  { id: 'madame', name: 'MADAME VEY', short: 'MADAME VEY', role: 'VIP gambler', traits: ['Arrogant', 'Manipulative', 'Competitive'], gameId: 'vipchampionship', style: 'Legendary house master', money: 8000, skill: 0.96, temperament: 'Amused by everything',
    look: { coat: 0x4a0f2f, trousers: 0x1c1218, skin: 0xdcb492, hair: 0xd8d0c4, hat: 'none', female: true, accent: 0xffd27a, dress: true } },
  { id: 'cipher', name: "CIPHER 'THE ARCHIVIST'", short: 'CIPHER', role: 'Regular gambler', traits: ['Confident', 'Paranoid', 'Manipulative'], gameId: 'combination', style: 'Mind-room machine', money: 640, skill: 0.84, temperament: 'Patient',
    look: { coat: 0x1c3a48, trousers: 0x132027, skin: 0xb78663, hair: 0x120f0e, hat: 'hood', female: false, accent: 0x8fe6ff } },
  { id: 'mint', name: "MINT 'HEADS' CALLOWAY", short: 'MINT', role: 'High roller', traits: ['Greedy', 'Confident', 'Unpredictable'], gameId: 'coinflip', style: 'Coin-room shark', money: 1250, skill: 0.7, temperament: 'Never stops smiling',
    look: { coat: 0x364d24, trousers: 0x1b2016, skin: 0xd1a17e, hair: 0x2a1e15, hat: 'fedora', female: false, accent: 0xffe27a } },
  { id: 'bruno', name: "BRUNO 'ANVIL' KADE", short: 'BRUNO', role: 'Regular gambler', traits: ['Aggressive', 'Friendly', 'Competitive'], gameId: 'pit', style: 'Power brawler', money: 380, skill: 0.6, temperament: 'Loud',
    look: { coat: 0x6b4a2c, trousers: 0x231a12, skin: 0xb98460, hair: 0x1f1611, hat: 'none', female: false, accent: 0xffd08a } },
];

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }

const FIRST_NAMES = ['NORA', 'SILAS', 'TAMSIN', 'JULES', 'ELIAS', 'CORAL', 'REN', 'MABEL', 'DUKE', 'PIA', 'OTTO', 'SABLE', 'WREN', 'HUGH', 'LENA', 'CRANE', 'FABLE', 'MOSS', 'IRIS', 'GRANT'];
const LAST_NAMES = ['ASH', 'BONE', 'CROSS', 'DRAKE', 'FROST', 'GREY', 'HOLLOW', 'KERR', 'LOCKE', 'MORSE', 'NIGHT', 'ORLOV', 'PRYCE', 'QUILL', 'RHEE', 'STONE', 'THORNE', 'VANE', 'WEST', 'ZERO'];
const EXTRA_GAMES = ['blackjack', 'poker', 'deathdice', 'wheelofmisfortune', 'liarsdice', 'pit', 'gauntlet', 'glasswalk', 'countdown', 'coinflip', 'fivecarddraw', 'chess'];
const ROLES_EXTRA = ['Regular gambler', 'Regular gambler', 'High roller', 'Beginner', 'Spectator', 'Regular gambler', 'Beginner', 'High roller'];

function makeExtraNpcs(rnd) {
  const out = [];
  for (let i = 0; i < 10; i++) {
    const name = `${pick(FIRST_NAMES, rnd)} ${pick(LAST_NAMES, rnd)}`;
    const traits = [];
    while (traits.length < 3) {
      const t = pick(TRAITS, rnd);
      if (!traits.includes(t)) traits.push(t);
    }
    const role = pick(ROLES_EXTRA, rnd);
    const female = rnd() < 0.45;
    const coats = [0x3a2c2c, 0x2c3a4a, 0x3f3a24, 0x4a2c3a, 0x263a32, 0x3d3348];
    const skins = [0xd8aa86, 0xc7906a, 0x9d6e4e, 0xe0b08a, 0x7d5238];
    const hairs = [0x15100d, 0x3a2a1c, 0x5a4a3a, 0x2b1812, 0x8a8078];
    out.push({
      id: `guest-${i + 1}`,
      name,
      short: name.split(' ')[0],
      role,
      traits,
      gameId: pick(EXTRA_GAMES, rnd),
      style: pick(['Measured', 'Reckless', 'Quiet', 'Flashy', 'Superstitious'], rnd),
      money: Math.round(60 + rnd() * 1900),
      skill: Math.round((0.2 + rnd() * 0.65) * 100) / 100,
      temperament: pick(['Steady', 'Restless', 'Friendly until crossed', 'Suspicious', 'Eager'], rnd),
      look: {
        coat: pick(coats, rnd), trousers: 0x1a1716, skin: pick(skins, rnd), hair: pick(hairs, rnd),
        hat: pick(['none', 'cap', 'fedora', 'hair'], rnd), female, accent: pick([0xd9a54c, 0x8fb4d4, 0x9fe0b0, 0xffb56b], rnd),
      },
    });
  }
  return out;
}

function makeNpc(def, index, rnd) {
  return {
    id: def.id,
    name: def.name,
    short: def.short,
    role: def.role,
    traits: def.traits,
    gameId: def.gameId || '',
    gameName: ROOM_META[def.gameId]?.name || 'THE FLOOR',
    style: def.style,
    money: def.money,
    skill: def.skill,
    temperament: def.temperament,
    look: def.look,
    mood: pick(['calm', 'tense', 'curious', 'tired', 'eager'], rnd),
    present: index < 8,
    activity: index < 8 ? (def.role === 'Security' ? 'patrolling' : def.role === 'Cleaner' ? 'cleaning' : def.role === 'Management' ? 'supervising' : 'playing') : 'away',
    loc: def.role === 'Security' ? 'corridor' : def.role === 'Cleaner' ? 'hall' : def.role === 'Management' ? 'barSpot' : (def.gameId || 'bar'),
    nextAt: 0,
    lastArrived: 0,
    matches: 0,
    wins: 0,
    losses: 0,
    relationship: 0,
    memory: {
      playerWins: 0, playerLosses: 0, lastGame: '', lastResult: '', encounters: 0, lastTalk: '',
      known: false, accused: false, remembers: false,
    },
    schedule: pick(['night', 'late', 'all-night'], rnd),
    portraitSeed: 100 + index * 17,
  };
}

function defaultRooms() {
  const rooms = {};
  for (const id of ROOM_IDS) {
    rooms[id] = { condition: 100, cleanliness: 100, lastActivity: Date.now(), matches: 0, population: 0, activeGames: 0, closed: false, closedUntil: 0 };
  }
  return rooms;
}

function freshLiving() {
  const rnd = seeded(ROSTER_SEED);
  const roster = [...CORE_NPCS, ...makeExtraNpcs(rnd)].map((def, i) => makeNpc(def, i, rnd));
  const now = Date.now();
  const living = {
    version: VERSION,
    t: now,
    seed: ROSTER_SEED,
    npcs: roster,
    rooms: defaultRooms(),
    economy: { casinoRevenue: 0, dealerWages: 0, tableTake: 0, loanInterest: 0, npcMoneyTotal: roster.reduce((a, n) => a + n.money, 0), npcMatches: 0 },
    loans: [],
    incidents: [],
    eventLog: [],
    activeEvent: null,
    nextEventAt: now + 35000,
    eventCooldowns: {},
    tendencies: { games: {}, streak: 0, wins: 0, losses: 0, raises: 0, folds: 0, checks: 0, calls: 0, loansTaken: 0, loansRepaid: 0, wagersWon: 0, wagersLost: 0 },
    story: {
      chapter: 1, clues: [], cases: [
        { id: 'case-walter', name: 'WALTER FINCH', last: 'BLACKJACK DEN', status: 'missing', note: 'Last seen at the finger table. His chips are still in the tray.' },
        { id: 'case-eddie', name: 'EDDIE LUX', last: 'POKER & ROULETTE', status: 'claimed', note: 'Lost a live chamber. The chair was empty before the smoke cleared.' },
        { id: 'case-elena', name: 'ELENA MARCH', last: 'VIP LOUNGE', status: 'missing', note: 'VIP regular. Her name disappeared from the guest ledger.' },
        { id: 'case-omar', name: 'OMAR BLACK', last: "LIAR'S DICE", status: 'missing', note: 'Caught bluffing against Hex. Nobody saw him leave.' },
      ],
      flags: { ownerMet: false, basementUnlocked: false, doubleAgentFound: false, surveillanceSeen: false, barVisited: false },
      owner: { met: false, name: 'THE OWNER' },
    },
    reputation: { points: 0, knownBy: [], titles: [] },
    achievements: [],
    visits: 0,
    lastVisit: now,
    watchedMatches: 0,
    roomsVisited: [],
    notifications: [],
    news: [],
    savedAt: now,
  };
  return living;
}

export function ensure(save) {
  const sv = save || state.getSave();
  if (!sv.living || typeof sv.living !== 'object' || sv.living.version !== VERSION) {
    sv.living = freshLiving();
  }
  const L = sv.living;
  if (!Array.isArray(L.npcs)) L.npcs = freshLiving().npcs;
  if (!L.rooms) L.rooms = defaultRooms();
  for (const id of ROOM_IDS) {
    if (!L.rooms[id]) L.rooms[id] = { condition: 100, cleanliness: 100, lastActivity: Date.now(), matches: 0, population: 0, activeGames: 0, closed: false, closedUntil: 0 };
    const r = L.rooms[id];
    r.condition = Math.max(0, Math.min(100, Number(r.condition) || 0));
    r.cleanliness = Math.max(0, Math.min(100, Number(r.cleanliness) || 0));
    r.matches = Math.max(0, Number(r.matches) || 0);
    r.population = Math.max(0, Number(r.population) || 0);
    r.activeGames = Math.max(0, Number(r.activeGames) || 0);
    if (r.closed && r.closedUntil && r.closedUntil < Date.now()) { r.closed = false; r.closedUntil = 0; }
  }
  if (!L.economy) L.economy = freshLiving().economy;
  if (!Array.isArray(L.loans)) L.loans = [];
  if (!Array.isArray(L.incidents)) L.incidents = [];
  if (!Array.isArray(L.eventLog)) L.eventLog = [];
  if (!L.tendencies) L.tendencies = freshLiving().tendencies;
  if (!L.tendencies.games) L.tendencies.games = {};
  if (!L.story) L.story = freshLiving().story;
  if (!Array.isArray(L.story.clues)) L.story.clues = [];
  if (!L.story.flags) L.story.flags = freshLiving().story.flags;
  if (!L.story.owner) L.story.owner = { met: false, name: 'THE OWNER' };
  if (!Array.isArray(L.story.cases)) L.story.cases = freshLiving().story.cases;
  if (!L.reputation) L.reputation = { points: 0, knownBy: [], titles: [] };
  if (!Array.isArray(L.reputation.knownBy)) L.reputation.knownBy = [];
  if (!Array.isArray(L.achievements)) L.achievements = [];
  if (!Array.isArray(L.roomsVisited)) L.roomsVisited = [];
  if (!Array.isArray(L.notifications)) L.notifications = [];
  if (!Array.isArray(L.news)) L.news = [];
  if (!L.eventCooldowns) L.eventCooldowns = {};
  for (const n of L.npcs) {
    if (!n.memory) n.memory = { playerWins: 0, playerLosses: 0, lastGame: '', lastResult: '', encounters: 0, lastTalk: '', known: false, accused: false, remembers: false };
    if (!n.mood) n.mood = 'calm';
    if (typeof n.money !== 'number') n.money = 100;
    if (!Array.isArray(n.traits)) n.traits = ['Nervous', 'Friendly', 'Greedy'];
    if (!n.look) n.look = { coat: 0x3a2a24, trousers: 0x1e1a18, skin: 0xc7906a, hair: 0x1d130f, hat: 'none', female: false, accent: 0xd9a54c };
    if (typeof n.nextAt !== 'number') n.nextAt = 0;
    n.relationship = Math.max(-100, Math.min(100, Number(n.relationship) || 0));
  }
  return L;
}

export function persistLiving() {
  const sv = state.getSave();
  if (sv.living) sv.living.savedAt = Date.now();
  state.persist();
}

// ---------------------------------------------------------------------------
// Clues, achievements, events
// ---------------------------------------------------------------------------
export const CLUE_DEFS = [
  { id: 'guest_ledger', title: 'TORN GUEST LEDGER', where: 'The Bar', text: 'A page torn from the guest book. Four names are circled in red: Finch, Lux, March, Black. Three have no departure time.' },
  { id: 'dealer_rumor', title: "DEALER'S RUMOR", where: 'The Bar', text: 'A dealer whispers that the Owner watches the floor from a room that is not on the plans. The door only opens for someone the house respects.' },
  { id: 'surveillance_tape', title: 'SURVEILLANCE TAPE 04', where: 'Surveillance', text: 'Camera 04 shows a VIP guest walking through a door that is not there. The timestamp skips eleven minutes.' },
  { id: 'owner_letter', title: "OWNER'S LETTER", where: "Owner's Office", text: 'A letter in red ink: "You have seen the gaps in the ledger. Come down to the basement. Bring nothing you want to keep."' },
  { id: 'basement_key', title: 'BRASS BASEMENT KEY', where: "Owner's Office", text: 'A brass key stamped MAINTENANCE — SUBLEVEL 0. It opens the sealed maintenance door near the Medical Bay.' },
  { id: 'double_agent_note', title: 'DOUBLE AGENT NOTE', where: 'The Stranger', text: 'A folded note: "The Owner is not the only one counting wins. I watch him watch you. Ask me before the next event starts."' },
  { id: 'maintenance_log', title: 'MAINTENANCE LOG 1987', where: 'Maintenance Basement', text: 'An old log of abandoned tables, strange recordings and a table that only appears when the house is quiet. The last entry is signed by the Owner.' },
];

export const ACHIEVEMENTS = [
  { id: 'house-favorite', name: 'HOUSE FAVORITE', desc: 'Win 20 games.', secret: false },
  { id: 'unlucky', name: 'UNLUCKY', desc: 'Lose 10 games.', secret: false },
  { id: 'regular', name: 'REGULAR', desc: 'Visit every casino room.', secret: false },
  { id: 'high-roller', name: 'HIGH ROLLER', desc: 'Win a high-stakes championship or THE HOUSE.', secret: false },
  { id: 'ghost', name: 'GHOST', desc: 'Discover the abandoned basement.', secret: true },
  { id: 'observer', name: 'THE OBSERVER', desc: 'Watch 25 AI matches on the surveillance cameras.', secret: true },
  { id: 'no-easy-money', name: 'NO EASY MONEY', desc: 'Win a tournament without taking a loan.', secret: false },
  { id: 'known-face', name: 'KNOWN FACE', desc: 'Have 20 different people recognize you.', secret: false },
  { id: 'clue-hunter', name: 'CLUE HUNTER', desc: 'Collect 5 clues about the house.', secret: true },
  { id: 'debt-free', name: 'PAID IN FULL', desc: 'Repay a house loan in full.', secret: false },
  { id: 'double-life', name: 'DOUBLE LIFE', desc: 'Find the double agent.', secret: true },
  { id: 'returning-guest', name: 'RETURNING GUEST', desc: 'Enter the casino on 3 different visits.', secret: false },
];

const GAME_ROOM = { chess: 'chess', poker: 'poker', blackjack: 'blackjack', sniper: 'sniper', vipchampionship: 'vip', house: 'events' };

export function roomForGame(gameId) {
  if (GAME_ROOM[gameId]) return GAME_ROOM[gameId];
  if (['deathdice', 'liarsdice', 'armwrestling', 'lastmanstanding', 'pit', 'glasswalk', 'gauntlet', 'countdown', 'quickdraw', 'executionchess', 'wheelofmisfortune', 'doubleornothing', 'roulettewheel', 'fivecarddraw'].includes(gameId)) return 'expansion';
  if (['coinflip', 'coinslide', 'coinstack', 'cointoss', 'coincatch', 'coinmatch', 'coinmemory', 'highestcoin', 'coinrace', 'coindrop', 'cointower', 'threecoins', 'coinshuffle', 'coincollector', 'goldencoin'].includes(gameId)) return 'money';
  if (['combination', 'sliding', 'checkmate', 'wires', 'shapes', 'memorytest', 'labyrinth', 'decoder', 'gears', 'matchstick', 'safecracker', 'colorchaos', 'crossing', 'laser', 'finalriddle'].includes(gameId)) return 'mind';
  if (['puzzleduel', 'coinwars', 'brainvsbrain', 'vaultrace', 'doubleorsolve', 'survival'].includes(gameId)) return 'events';
  return 'bar';
}

export function reputationInfo(save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  let wins = 0, losses = 0;
  for (const st of Object.values(sv.stats || {})) { wins += st.wins || 0; losses += st.losses || 0; }
  const championships = (sv.vip?.championships || 0) + (sv.exp2?.tournamentsWon || 0) + (sv.exp2?.houseWins || 0);
  const points = Math.max(0, Math.round(wins * 3 + championships * 12 + L.story.clues.length * 4 - Math.floor(losses * 0.5)));
  const title = points >= 180 ? 'HOUSE LEGEND' : points >= 100 ? 'HIGH ROLLER' : points >= 50 ? 'SERIOUS GAMBLER' : points >= 18 ? 'REGULAR' : 'NEW FACE';
  const easyTarget = losses >= wins + 5;
  return { points, title, wins, losses, championships, easyTarget, known: L.reputation.knownBy.length };
}

function pushNews(L, type, title, text, station = '') {
  L.news.unshift({ id: `n-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4)}`, t: Date.now(), type, title, text, station });
  L.news = L.news.slice(0, 12);
}

function pushIncident(L, type, text, room = '') {
  L.incidents.unshift({ id: `i-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4)}`, t: Date.now(), type, text, room });
  L.incidents = L.incidents.slice(0, 24);
}

export function unlockAchievement(id, save) {
  const L = ensure(save);
  if (!ACHIEVEMENTS.some((a) => a.id === id) || L.achievements.some((a) => a.id === id)) return false;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  L.achievements.push({ id, t: Date.now() });
  L.notifications.push({ kind: 'achievement', title: 'ACHIEVEMENT UNLOCKED', text: `${a.name} — ${a.desc}` });
  persistLiving();
  return true;
}

export function checkAchievements(save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  let wins = 0, losses = 0;
  for (const st of Object.values(sv.stats || {})) { wins += st.wins || 0; losses += st.losses || 0; }
  if (wins >= 20) unlockAchievement('house-favorite', sv);
  if (losses >= 10) unlockAchievement('unlucky', sv);
  if (ROOM_IDS.every((r) => L.roomsVisited.includes(r))) unlockAchievement('regular', sv);
  if ((sv.stats?.vipchampionship?.wins || 0) > 0 || (sv.stats?.house?.wins || 0) > 0 || (sv.vip?.championships || 0) > 0) unlockAchievement('high-roller', sv);
  if (L.story.flags.basementUnlocked) unlockAchievement('ghost', sv);
  if (L.watchedMatches >= 25) unlockAchievement('observer', sv);
  const tourneyWon = ['puzzleduel', 'coinwars', 'brainvsbrain', 'vaultrace', 'doubleorsolve', 'survival'].some((g) => (sv.stats?.[g]?.wins || 0) > 0) || (sv.exp2?.tournamentsWon || 0) > 0;
  if (tourneyWon && (L.tendencies.loansTaken || 0) === 0) unlockAchievement('no-easy-money', sv);
  if (L.reputation.knownBy.length >= 20) unlockAchievement('known-face', sv);
  if (L.story.clues.length >= 5) unlockAchievement('clue-hunter', sv);
  if (L.tendencies.loansRepaid > 0 && debtInfo(sv).total <= 0) unlockAchievement('debt-free', sv);
  if (L.story.flags.doubleAgentFound) unlockAchievement('double-life', sv);
  if (L.visits >= 3) unlockAchievement('returning-guest', sv);
}

export function drainNotifications(save) {
  const L = ensure(save);
  const out = L.notifications.slice();
  L.notifications = [];
  return out;
}

// Track visible player actions at the table for adaptive AI (no hidden information).
export function notePlayerAction(type, save) {
  const L = ensure(save);
  const t = L.tendencies;
  if (type === 'raise' || type === 'allin') t.raises = (t.raises || 0) + 1;
  else if (type === 'fold') t.folds = (t.folds || 0) + 1;
  else if (type === 'call') t.calls = (t.calls || 0) + 1;
  else if (type === 'check') t.checks = (t.checks || 0) + 1;
}

// ---------------------------------------------------------------------------
// NPC simulation
// ---------------------------------------------------------------------------
function presentCount(L) { return L.npcs.filter((n) => n.present).length; }

function chooseActivity(L, npc, rnd, offline = false) {
  const role = npc.role;
  if (role === 'Security') return rnd() < 0.5 ? 'patrolling' : 'watching';
  if (role === 'Cleaner') return rnd() < 0.5 ? 'cleaning' : 'empty-glasses';
  if (role === 'Management') return rnd() < 0.5 ? 'supervising' : 'counting';
  if (role === 'Medical staff') return 'on-duty';
  if (role === 'Loan collector') return debtInfo().total > 0 ? 'collecting' : 'watching';
  if (role === 'Suspicious stranger') return rnd() < 0.55 ? 'watching' : 'leaving-note';
  if (npc.money < 40 && role !== 'VIP gambler') return rnd() < 0.5 ? 'bar' : 'spectating';
  const r = rnd();
  if (r < 0.48) return 'playing';
  if (r < 0.68) return 'spectating';
  if (r < 0.84) return 'bar';
  if (offline && r < 0.92) return 'cashier';
  return 'wandering';
}

function locForActivity(L, npc, activity) {
  switch (activity) {
    case 'playing': return npc.gameId && HUB_SPOTS[npc.gameId] ? npc.gameId : 'bar';
    case 'spectating': return rndPick(['chess', 'poker', 'blackjack', 'expansion', 'events', 'bar']);
    case 'bar': return 'barSpot';
    case 'cleaning': return rndPick(['hall', 'bar', 'medical', 'central']);
    case 'empty-glasses': return 'bar';
    case 'patrolling': return rndPick(['central', 'hall', 'corridor', 'vip', 'money']);
    case 'watching': return roleHome(npc);
    case 'collecting': return 'barSpot';
    case 'counting': return 'cashier';
    case 'supervising': return 'central';
    case 'on-duty': return 'medical';
    case 'leaving-note': return rndPick(['surveillance', 'hall']);
    case 'cashier': return 'cashier';
    default: return 'hall';
  }
}

function roleHome(npc) {
  return npc.role === 'Loan collector' ? 'barSpot' : npc.role === 'Medical staff' ? 'medical' : npc.role === 'Cleaner' ? 'hall' : npc.role === 'Security' ? 'central' : 'darkCorner';
}

let rndPickList = ['chess', 'poker', 'blackjack', 'expansion', 'events', 'bar'];
function rndPick(arr) { return arr[Math.floor(Math.random() * arr.length)] || arr[0]; }

function rndNow() { return Math.random(); }

function transitionNpc(L, npc, now, offline = false) {
  const rnd = offline ? Math.random : rndNow;
  if (!npc.present) {
    if (presentCount(L) >= MAX_PRESENT) { npc.nextAt = now + 20000 + rnd() * 30000; return; }
    if (rnd() < 0.35) {
      npc.present = true;
      npc.activity = chooseActivity(L, npc, rnd, offline);
      npc.loc = locForActivity(L, npc, npc.activity);
      npc.lastArrived = now;
      npc.nextAt = now + (25 + rnd() * 55) * 1000;
      if (!offline) pushIncident(L, 'arrival', `${npc.name} entered the casino and headed for ${ROOM_META[npc.loc]?.room || 'the floor'}.`, npc.loc);
      else npc.nextAt = now + (2 + rnd() * 8) * 60000;
      return;
    }
    npc.nextAt = now + 15000 + rnd() * 40000;
    return;
  }
  // Present: sometimes leave, sometimes change activity.
  const leaveChance = npc.role === 'Security' || npc.role === 'Cleaner' || npc.role === 'Management' ? 0.18 : 0.36;
  if (rnd() < leaveChance) {
    npc.activity = 'leaving';
    npc.loc = 'entrance';
    npc.present = false;
    npc.nextAt = now + (offline ? 8 : 25) * 1000 + rnd() * (offline ? 20 : 40) * 1000;
    if (!offline) pushIncident(L, 'departure', `${npc.name} cashed out and left through the entrance.`, 'entrance');
    return;
  }
  npc.activity = chooseActivity(L, npc, rnd, offline);
  npc.loc = locForActivity(L, npc, npc.activity);
  npc.nextAt = now + (offline ? (3 + rnd() * 12) * 60000 : (18 + rnd() * 42) * 1000);
  if (npc.activity === 'bar' && !offline) pushIncident(L, 'social', `${npc.name} moved to the bar.`, 'bar');
}

function simulateNpcMatch(L, npc, offline = false) {
  if (!npc.gameId || npc.money < 20) return;
  const room = roomForGame(npc.gameId);
  const stake = Math.max(10, Math.min(120, Math.round(npc.money * (0.04 + Math.random() * 0.1))));
  const won = Math.random() < 0.44 + npc.skill * 0.2;
  npc.matches += 1;
  if (won) {
    npc.wins += 1;
    npc.money += stake;
    L.economy.casinoRevenue = Math.max(0, (L.economy.casinoRevenue || 0) - Math.round(stake * 0.25));
    npc.mood = Math.random() < 0.7 ? 'eager' : 'calm';
  } else {
    npc.losses += 1;
    npc.money = Math.max(0, npc.money - stake);
    L.economy.casinoRevenue = (L.economy.casinoRevenue || 0) + stake;
    L.economy.tableTake = (L.economy.tableTake || 0) + Math.round(stake * 0.3);
    npc.mood = Math.random() < 0.5 ? 'tense' : 'tired';
  }
  L.economy.npcMatches = (L.economy.npcMatches || 0) + 1;
  if (L.rooms[room] && ROOM_IDS.includes(room)) {
    L.rooms[room].matches += 1;
    L.rooms[room].lastActivity = Date.now();
    if (won) L.rooms[room].cleanliness = Math.max(0, L.rooms[room].cleanliness - 1);
  }
  if (offline && Math.random() < 0.18) {
    const kinds = ['a spilled drink', 'scattered chips', 'a cracked chair', 'blood on the felt', 'a dropped card'];
    pushIncident(L, 'aftermath', `${npc.name} left ${kinds[Math.floor(Math.random() * kinds.length)]} at ${ROOM_META[room]?.name || room}.`, room);
    if (L.rooms[room]) L.rooms[room].condition = Math.max(0, L.rooms[room].condition - 2);
  }
}

function recomputeRooms(L) {
  for (const id of ROOM_IDS) {
    const r = L.rooms[id];
    r.population = 0;
    r.activeGames = 0;
  }
  for (const n of L.npcs) {
    if (!n.present) continue;
    const roomId = ROOM_IDS.includes(n.loc) ? n.loc : (n.loc === 'barSpot' ? 'bar' : n.loc === 'cashier' ? 'events' : '');
    if (roomId && L.rooms[roomId]) {
      L.rooms[roomId].population += 1;
      if (n.activity === 'playing') L.rooms[roomId].activeGames += 1;
    }
  }
  L.economy.npcMoneyTotal = L.npcs.reduce((a, n) => a + (n.money || 0), 0);
}

// ---------------------------------------------------------------------------
// Event director (narrative director with prerequisites and conflict rules)
// ---------------------------------------------------------------------------
export const EVENT_DEFS = [
  {
    id: 'power_outage', type: 'Power outage', title: 'POWER OUTAGE', station: '', duration: 26000,
    text: 'The emergency lights stutter. Somewhere below, a generator coughs and fails. Tables pause in the dark.',
    requires: (L) => L.visits >= 1,
    apply: (L) => { const ids = rndPickList.filter((r) => r !== 'bar'); const room = rndPick(ids); if (L.rooms[room]) { L.rooms[room].closed = true; L.rooms[room].closedUntil = Date.now() + 26000; } return { room }; },
  },
  {
    id: 'security_lockdown', type: 'Security lockdown', title: 'SECURITY LOCKDOWN', station: 'surveillance', duration: 24000,
    text: 'Kane seals the side doors. Two guards sweep the hallway and check every face.',
    requires: (L) => (L.rooms.surveillance ? true : true),
    apply: (L) => { const room = rndPick(['vip', 'money', 'events']); if (L.rooms[room]) { L.rooms[room].closed = true; L.rooms[room].closedUntil = Date.now() + 24000; } return { room }; },
  },
  {
    id: 'vip_arrival', type: 'VIP arrival', title: 'VIP ARRIVAL', station: 'vip', duration: 22000,
    text: 'A black car stops above the basement. Countess Lyra enters the VIP Lounge with two silent attendants.',
    requires: (L) => L.visits >= 1,
    apply: (L) => { const vip = L.npcs.find((n) => n.id === 'countess'); if (vip && !vip.present) { vip.present = true; vip.activity = 'playing'; vip.loc = 'vip'; vip.nextAt = Date.now() + 60000; } return { npc: 'countess' }; },
  },
  {
    id: 'gambler_dispute', type: 'Gambler dispute', title: 'DISPUTE OVER A DEBT', station: 'poker', duration: 20000,
    text: 'Two gamblers argue over an unpaid marker at the poker room. A chair scrapes back. Security moves closer.',
    requires: (L) => L.npcs.some((n) => n.present && n.role === 'Regular gambler'),
    apply: (L) => { const r = L.rooms.poker; if (r) { r.condition = Math.max(0, r.condition - 3); r.lastActivity = Date.now(); } return { room: 'poker' }; },
  },
  {
    id: 'tournament_announcement', type: 'Tournament announcement', title: 'TOURNAMENT ANNOUNCED', station: 'events', duration: 20000,
    text: 'Mr. Gault taps a glass. A new tournament bracket goes up on the wall of the Tournament Floor.',
    requires: (L) => L.npcs.some((n) => n.id === 'gault'),
    apply: () => ({ room: 'events' }),
  },
  {
    id: 'dealer_replacement', type: 'Dealer replacement', title: 'DEALER REPLACEMENT', station: 'blackjack', duration: 18000,
    text: 'A pale dealer replaces the blackjack table. Nobody sees the old dealer leave.',
    requires: (L) => L.visits >= 1,
    apply: (L) => { const r = L.rooms.blackjack; if (r) r.population += 1; return { room: 'blackjack' }; },
  },
  {
    id: 'missing_investigation', type: 'Missing NPC investigation', title: 'MISSING GUEST', station: 'surveillance', duration: 22000,
    text: 'Security opens a new missing-person file. The last camera frame shows an empty chair at a table that is still warm.',
    requires: (L) => L.story.clues.length >= 1,
    apply: () => ({ room: 'surveillance' }),
  },
  {
    id: 'secret_invitation', type: 'Secret game invitation', title: 'SECRET INVITATION', station: 'bar', duration: 20000,
    text: 'A folded card slides under your glass: "A table for people who notice things. Ask M. in the bar."',
    requires: (L) => L.story.clues.length >= 2 || L.story.flags.doubleAgentFound,
    apply: (L) => { L.story.flags.secretInvite = true; return {}; },
  },
  {
    id: 'maintenance_incident', type: 'Maintenance incident', title: 'MAINTENANCE ALERT', station: 'maintenance', duration: 19000,
    text: 'Pipes bang behind the sealed maintenance door. The lock rattles from the other side.',
    requires: (L) => L.story.chapter >= 2,
    apply: (L) => { if (L.rooms.maintenance) L.rooms.maintenance.lastActivity = Date.now(); return { room: 'maintenance' }; },
  },
  {
    id: 'mysterious_stranger', type: 'Mysterious visitor', title: 'A STRANGER LEAVES A NOTE', station: 'bar', duration: 18000,
    text: 'A hooded figure leaves a note on the bar and melts into the hallway shadows.',
    requires: (L) => L.story.clues.length >= 1,
    apply: (L) => { L.story.flags.strangerNote = true; return {}; },
  },
  {
    id: 'debt_collection', type: 'Loan collection', title: 'THE COLLECTOR IS LOOKING FOR YOU', station: 'bar', duration: 26000,
    text: 'Iva Sokol walks the floor with a ledger. She knows your name and the amount you owe.',
    requires: (L) => debtInfo().total > 0 && L.loans.some((l) => l.dueAt <= Date.now() || l.overdue),
    apply: (L) => { const iva = L.npcs.find((n) => n.id === 'iva'); if (iva) { iva.present = true; iva.activity = 'collecting'; iva.loc = 'barSpot'; iva.nextAt = Date.now() + 60000; } return { npc: 'iva' }; },
  },
  {
    id: 'room_failure', type: 'Emergency maintenance', title: 'SURVEILLANCE GLITCH', station: 'surveillance', duration: 16000,
    text: 'The monitor wall cuts to static. When it returns, one camera is aimed at a hallway that does not exist.',
    requires: (L) => L.story.flags.surveillanceSeen,
    apply: () => ({ room: 'surveillance' }),
  },
];

export function eventDef(id) { return EVENT_DEFS.find((e) => e.id === id); }

function eventAllowed(L, def, now) {
  if (L.activeEvent) return false;
  if (def.id === 'debt_collection' && !def.requires(L)) return false;
  if (def.id === 'security_lockdown' && L.eventCooldowns.power_outage && now - L.eventCooldowns.power_outage < 30000) return false;
  if (def.id === 'power_outage' && L.eventCooldowns.security_lockdown && now - L.eventCooldowns.security_lockdown < 30000) return false;
  if (!def.requires(L)) return false;
  const last = L.eventCooldowns[def.id] || 0;
  return now - last > (def.id === 'debt_collection' ? 25000 : 90000);
}

export function triggerEvent(id, save) {
  const L = ensure(save);
  const now = Date.now();
  const def = id ? eventDef(id) : null;
  if (!def) return null;
  if (id !== 'debt_collection' && !eventAllowed(L, def, now)) return null;
  // End old event cleanly.
  if (L.activeEvent) expireEvent(L, now);
  const info = def.apply ? def.apply(L, now) : {};
  const ev = {
    id: `ev-${def.id}-${now}`,
    defId: def.id,
    type: def.type,
    title: def.title,
    text: def.text,
    station: def.station,
    startedAt: now,
    endsAt: now + def.duration,
    extra: info || {},
    read: false,
  };
  L.activeEvent = ev;
  L.eventCooldowns[def.id] = now;
  L.eventLog.unshift({ id: ev.id, t: now, title: def.title, text: def.text, station: def.station });
  L.eventLog = L.eventLog.slice(0, 30);
  pushIncident(L, 'event', `${def.title}: ${def.text}`, def.station);
  pushNews(L, def.id, def.title, def.text, def.station);
  persistLiving();
  return ev;
}

function expireEvent(L, now) {
  const ev = L.activeEvent;
  if (!ev) return null;
  L.activeEvent = null;
  if (ev.extra?.room && L.rooms[ev.extra.room]) {
    L.rooms[ev.extra.room].closed = false;
    L.rooms[ev.extra.room].closedUntil = 0;
  }
  for (const id of ROOM_IDS) {
    if (L.rooms[id].closed && L.rooms[id].closedUntil && L.rooms[id].closedUntil <= now) {
      L.rooms[id].closed = false;
      L.rooms[id].closedUntil = 0;
    }
  }
  return ev;
}

function maybeEvent(L, now) {
  if (now < (L.nextEventAt || 0)) return null;
  L.nextEventAt = now + 42000 + Math.random() * 45000;
  // Debt collection has priority when overdue.
  const debt = debtInfo();
  const overdue = L.loans.some((l) => l.remaining > 0 && (l.overdue || l.dueAt <= now));
  if (debt.total > 0 && overdue) {
    const ev = triggerEvent('debt_collection');
    if (ev) { L.nextEventAt = now + 55000; return ev; }
  }
  const pool = EVENT_DEFS.filter((d) => eventAllowed(L, d, now));
  if (!pool.length) return null;
  const weights = pool.map((d) => {
    if (d.id === 'debt_collection') return 0.1;
    if (d.id === 'secret_invitation' && !L.story.flags.secretInvite) return 2.2;
    if (d.id === 'mysterious_stranger' && !L.story.flags.strangerNote) return 2;
    if (d.id === 'vip_arrival') return 1.4;
    if (d.id === 'missing_investigation') return 1.6;
    return 1;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  let pickDef = pool[0];
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { pickDef = pool[i]; break; } }
  return triggerEvent(pickDef.id);
}

// ---------------------------------------------------------------------------
// Economy and loans
// ---------------------------------------------------------------------------
export function debtInfo(save) {
  const L = ensure(save);
  const now = Date.now();
  let total = 0;
  for (const l of L.loans) {
    if (l.remaining > 0 && l.dueAt <= now && !l.overdue) { l.overdue = true; l.remaining = Math.round(l.remaining * 1.15); L.tendencies.loansTaken = L.tendencies.loansTaken || 0; }
    total += Math.max(0, l.remaining || 0);
  }
  return { total, loans: L.loans.filter((l) => l.remaining > 0), overdue: L.loans.some((l) => l.remaining > 0 && l.overdue) };
}

export function takeLoan(amount = 50, save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const value = Math.max(10, Math.min(150, Math.round(amount)));
  const active = L.loans.filter((l) => l.remaining > 0);
  if (active.length >= 3) return { ok: false, reason: 'The collector will not lend against three open markers.' };
  const fee = Math.round(value * 0.2);
  const loan = {
    id: `loan-${Date.now().toString(36)}`,
    principal: value,
    fee,
    remaining: value + fee,
    takenAt: Date.now(),
    dueAt: Date.now() + 5 * 60000,
    overdue: false,
  };
  L.loans.unshift(loan);
  L.tendencies.loansTaken = (L.tendencies.loansTaken || 0) + 1;
  state.addMoney(value, `House loan (+${value}, owe ${value + fee})`);
  pushNews(L, 'loan', 'HOUSE MARKER SIGNED', `You borrowed $${value}. You owe $${value + fee} in five minutes.`, 'bar');
  persistLiving();
  return { ok: true, loan };
}

export function repayLoan(amount = 25, save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const debt = debtInfo(sv);
  if (!debt.loans.length) return { ok: false, reason: 'You have no open markers.' };
  const pay = Math.min(Math.max(0, Math.round(amount)), sv.money, debt.total);
  if (pay <= 0) return { ok: false, reason: 'You do not have the cash.' };
  let left = pay;
  for (const l of L.loans) {
    if (left <= 0) break;
    if (l.remaining <= 0) continue;
    const take = Math.min(left, l.remaining);
    l.remaining -= take;
    if (l.remaining === 0) { l.paidAt = Date.now(); l.overdue = false; }
    left -= take;
  }
  state.addMoney(-pay, `House marker payment ($${pay})`);
  L.tendencies.loansRepaid = (L.tendencies.loansRepaid || 0) + pay;
  pushNews(L, 'loan', 'MARKER PAYMENT', `You paid $${pay} back to the house.`, 'bar');
  persistLiving();
  checkAchievements(sv);
  return { ok: true, paid: pay, remaining: debtInfo(sv).total };
}

// ---------------------------------------------------------------------------
// Player results, remnants and visits
// ---------------------------------------------------------------------------
export function onPlayerMatch(game, won, opts = {}, save) {
  const L = ensure(save);
  L.tendencies.wins += won ? 1 : 0;
  L.tendencies.losses += won ? 0 : 1;
  L.tendencies.streak = won ? L.tendencies.streak + 1 : 0;
  const g = L.tendencies.games[game] || { wins: 0, losses: 0 };
  g.wins += won ? 1 : 0;
  g.losses += won ? 0 : 1;
  L.tendencies.games[game] = g;
  const room = roomForGame(game);
  if (L.rooms[room] && ROOM_IDS.includes(room)) {
    L.rooms[room].matches += 1;
    L.rooms[room].lastActivity = Date.now();
    if (won) L.rooms[room].condition = Math.min(100, L.rooms[room].condition + 1);
  }
  if (L.economy) {
    const amt = Math.round(opts.amount || 0);
    if (won) L.economy.casinoRevenue = Math.max(0, (L.economy.casinoRevenue || 0) - amt);
    else L.economy.tableTake = (L.economy.tableTake || 0) + 10;
  }
  if (opts.wager > 0) {
    if (won) L.tendencies.wagersWon += 1;
    else L.tendencies.wagersLost += 1;
  }
  // Existing gamblers remember through state.memory; mirror that into their living identity.
  const gamblerId = opts.gamblerId;
  if (gamblerId) {
    const npc = L.npcs.find((n) => n.id === gamblerId);
    if (npc) {
      npc.memory.remembers = true;
      if (won) npc.memory.playerWins += 1; else npc.memory.playerLosses += 1;
      npc.memory.lastGame = game;
      npc.memory.lastResult = won ? 'player-win' : 'player-loss';
      npc.memory.known = true;
      if (won) npc.relationship = Math.max(-100, npc.relationship - 4); else npc.relationship = Math.min(100, npc.relationship + 2);
    }
  }
  checkAchievements(save);
  persistLiving();
}

export function onRemnant(gameId, kind, save) {
  const L = ensure(save);
  const room = roomForGame(gameId);
  if (room && L.rooms[room]) {
    const r = L.rooms[room];
    r.condition = Math.max(0, r.condition - 4);
    r.cleanliness = Math.max(0, r.cleanliness - 5);
    r.lastActivity = Date.now();
    pushIncident(L, 'aftermath', `Aftermath left at ${ROOM_META[room].name}: ${String(kind || 'damage').toUpperCase()}.`, room);
  }
  // NPC spectators and staff remember seeing the incident.
  const witness = L.npcs.filter((n) => n.present && (n.role === 'Spectator' || n.role === 'Regular gambler')).slice(0, 2);
  for (const w of witness) {
    w.mood = 'tense';
    w.memory.lastSaw = `${kind || 'incident'} at ${ROOM_META[room]?.name || room}`;
  }
  persistLiving();
}

export function visitStation(station, save) {
  const L = ensure(save);
  if (!ROOM_IDS.includes(station)) return;
  if (!L.roomsVisited.includes(station)) L.roomsVisited.push(station);
  if (L.rooms[station]) L.rooms[station].lastActivity = Date.now();
  checkAchievements(save);
  persistLiving();
}

export function beginVisit(save) {
  const L = ensure(save);
  L.visits = (L.visits || 0) + 1;
  L.lastVisit = Date.now();
  L.roomsVisited = L.roomsVisited || [];
  if (!L.roomsVisited.includes('bar')) { /* discovered when visited */ }
  pushNews(L, 'visit', `VISIT ${L.visits}`, 'You walked into the house again. The floor has changed since your last visit.');
  checkAchievements(save);
  persistLiving();
}

export function watchCameras(times = 1, save) {
  const L = ensure(save);
  const active = L.npcs.filter((n) => n.present && n.activity === 'playing').length;
  L.watchedMatches = (L.watchedMatches || 0) + Math.max(1, times);
  L.story.flags.surveillanceSeen = true;
  if (!L.story.clues.includes('surveillance_tape')) L.story.clues.push('surveillance_tape');
  pushIncident(L, 'surveillance', `You watched ${active} live AI table${active === 1 ? '' : 's'} on the monitor wall.`, 'surveillance');
  checkAchievements(save);
  persistLiving();
  return { active, watched: L.watchedMatches };
}

// ---------------------------------------------------------------------------
// Reputation, adaptation, conversation
// ---------------------------------------------------------------------------
const GAMBLER_ALIASES = {
  vera: 'vera', milo: 'milo', lola: 'lola', hex: 'hex', rook: 'rook', madame: 'madame',
  cipher: 'cipher', mint: 'mint', bruno: 'bruno', silas: 'odette', viper: 'kane', iron: 'gauntlet',
  nyx: 'juno', tick: 'gauntlet', dealer: 'stranger',
};
const GAMBLER_SHORT = {
  vera: 'VERA', milo: 'MILO', lola: 'LOLA', silas: 'SILAS', bruno: 'BRUNO', hex: 'HEX', rook: 'ROOK',
  viper: 'VIPER', iron: 'IRON', nyx: 'NYX', tick: 'TICK', madame: 'MADAME VEY', cipher: 'CIPHER',
  mint: 'MINT', dealer: 'THE HOUSE',
};

function gamblerNpc(L, gamblerId) {
  const id = GAMBLER_ALIASES[gamblerId] || gamblerId;
  return L.npcs.find((n) => n.id === gamblerId) || L.npcs.find((n) => n.id === id) || null;
}

export function recognitionLine(gamblerId, gameId, save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const npc = gamblerNpc(L, gamblerId);
  const mem = state.getMemory(gamblerId);
  const rep = reputationInfo(sv);
  if (!mem || !mem.met) {
    if (rep.easyTarget) return `${(npc?.short || String(gamblerId).toUpperCase())}: "I have heard your name. They say you are easy money."`;
    return null;
  }
  const short = GAMBLER_SHORT[gamblerId] || npc?.short || String(gamblerId).toUpperCase();
  const alive = mem.wins + mem.losses;
  if (mem.wins >= 3) {
    return `${short}: "You have taken ${mem.wins} matches from me. I want a serious rematch — no small bets this time."`;
  }
  if (mem.lastResult === 'player-win' && rep.title !== 'NEW FACE') {
    return `${short}: "You're the ${rep.title.toLowerCase()} everyone is talking about. I remember what you did at the ${state.GAME_INFO?.[mem.lastGame]?.name || mem.lastGame || 'table'}."`;
  }
  if (mem.losses >= 2) {
    return `${short}: "Back for more? I remember taking ${mem.losses} from you. I know how you play now."`;
  }
  if (alive > 0) return `${short}: "I remember you. ${mem.wins} win${mem.wins === 1 ? '' : 's'}, ${mem.losses} loss${mem.losses === 1 ? '' : 'es'}. Let's see what you learned."`;
  return null;
}

export function aiProfile(gamblerId, save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const npc = gamblerNpc(L, gamblerId);
  const mem = state.getMemory(gamblerId);
  const rep = reputationInfo(sv);
  const pw = (mem?.wins || 0) + (npc?.memory?.playerWins || 0);
  const pl = (mem?.losses || 0) + (npc?.memory?.playerLosses || 0);
  const tend = L.tendencies;
  const raises = tend.raises || 0;
  const folds = tend.folds || 0;
  const calls = tend.calls || 0;
  const aggressivePlayer = raises > Math.max(2, (folds + calls) * 0.6);
  const bluffy = raises > 6 && folds < raises * 0.3;
  // 1..5 adaptive intelligence from legitimate history and observed play, never hidden outcomes.
  let level = 1;
  if (pw + pl >= 1) level = 2;
  if (pw + pl >= 3 || rep.points >= 30) level = 3;
  if (pw >= 3 || rep.points >= 70) level = 4;
  if (pw >= 6 || rep.points >= 140 || rep.title === 'HOUSE LEGEND') level = 5;
  const label = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Legendary'][level - 1];
  const baseAggr = npc?.traits?.includes('Aggressive') ? 0.68 : npc?.traits?.includes('Nervous') ? 0.34 : 0.5;
  const baseBluff = npc?.traits?.includes('Manipulative') || npc?.traits?.includes('Unpredictable') ? 0.5 : 0.3;
  // Adaptation is modest and bounded so the game stays fair.
  const aggr = Math.max(0.18, Math.min(0.85, baseAggr + (level - 2) * 0.04 + (pw > pl ? 0.06 : 0) - (rep.easyTarget ? 0.08 : 0)));
  const bluff = Math.max(0.08, Math.min(0.7, baseBluff + (level - 2) * 0.03 + (bluffy ? 0.1 : 0) - (aggressivePlayer ? 0.05 : 0)));
  const tight = level >= 4 ? 0.36 : level === 3 ? 0.44 : 0.55;
  return { level, label, traits: { aggr, bluff, tight }, aggressivePlayer, bluffy, playerWins: pw, playerLosses: pl, challenge: pw >= 3 };
}

function addKnown(L, npcId) {
  if (!L.reputation.knownBy.includes(npcId)) {
    L.reputation.knownBy.push(npcId);
    return true;
  }
  return false;
}

export function talkTo(npcId, save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const npc = L.npcs.find((n) => n.id === npcId);
  if (!npc) return null;
  const rep = reputationInfo(sv);
  const first = !npc.memory.known;
  npc.memory.known = true;
  npc.memory.encounters += 1;
  npc.memory.lastTalk = Date.now();
  if (!npc.present && npc.role !== 'Suspicious stranger' && npc.role !== 'Loan collector') {
    npc.present = true;
    npc.activity = npc.role === 'Security' ? 'patrolling' : npc.role === 'Cleaner' ? 'cleaning' : npc.gameId ? 'playing' : 'watching';
    npc.loc = locForActivity(L, npc, npc.activity);
    npc.nextAt = Date.now() + 60000;
  }
  let line = '';
  if (npc.role === 'Suspicious stranger') {
    if (!L.story.flags.doubleAgentFound && L.story.clues.length >= 2) {
      L.story.flags.doubleAgentFound = true;
      if (!L.story.clues.includes('double_agent_note')) L.story.clues.push('double_agent_note');
      line = '"You found the gaps," M. says quietly. "I watch the Owner watch you. Next event is not random — he signs it." He slides a folded note across the bar.';
      L.story.chapter = Math.max(L.story.chapter, 3);
      pushNews(L, 'story', 'DOUBLE AGENT FOUND', 'M. gave you a note about the Owner\'s private schedule.', 'bar');
    } else if (L.story.clues.length < 2) {
      line = '"Not yet," M. says. "Find two pieces of the ledger first. Then ask me what the cameras miss."';
    } else {
      line = '"The Owner is below us," M. says. "Mostly. When the lights fail, he walks the floor."';
    }
  } else if (npc.role === 'Loan collector') {
    const debt = debtInfo(sv);
    line = debt.total > 0 ? `"You owe $${debt.total}. Pay at the bar or through the House panel before the clock runs out."` : '"No debt today. Keep it that way. I hate empty visits."';
  } else if (npc.role === 'Medical staff') {
    line = '"The Recovery Ward is open. We can heal the body. The debt is a separate wound."';
  } else if (npc.role === 'Security') {
    line = rep.easyTarget ? '"You lose a lot. Watch yourself. The house notices easy money."' : '"Stay out of closed rooms. I do not ask twice."';
  } else if (npc.role === 'Cleaner') {
    line = '"I clean what they leave. Some stains come back before my shift ends. The fingers never do."';
  } else if (npc.role === 'Management') {
    line = rep.points >= 100 ? '"High Roller. The Owner has an eye on you. That is not always good news."' : '"Keep playing. The house is patient. The house always gets its edge."';
  } else if (npc.memory.playerWins >= 3) {
    line = `"You beat me ${npc.memory.playerWins} times. I do not forget. Next time I raise the stakes."`;
  } else if (npc.memory.playerLosses >= 2) {
    line = `"I took ${npc.memory.playerLosses} off you already. Your tells have not changed."`;
  } else if (npc.memory.lastResult === 'player-win') {
    line = `"You got lucky at ${ROOM_META[npc.memory.lastGame]?.name || 'the table'}. I adjusted my game since then."`;
  } else if (npc.memory.lastResult === 'player-loss') {
    line = '"Last time you sat down, you left lighter. Want to try again?"';
  } else {
    const fav = ROOM_META[npc.gameId]?.name || 'the floor';
    const t = npc.traits.slice(0, 2).join(' and ').toLowerCase();
    line = `"${first ? 'New face. ' : ''}I am ${npc.short}. ${npc.role}. I like ${fav}. People call me ${t}. ${npc.temperament}."`;
  }
  const newKnown = addKnown(L, npc.id);
  npc.relationship = Math.min(100, npc.relationship + 1);
  pushNews(L, 'talk', `TALKED TO ${npc.short}`, line, 'floor');
  checkAchievements(sv);
  persistLiving();
  return { npc, line, newKnown, rep };
}

export function barRumor(save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  L.story.flags.barVisited = true;
  let clueFound = null;
  if (!L.story.clues.includes('guest_ledger')) {
    L.story.clues.push('guest_ledger');
    clueFound = 'guest_ledger';
  } else if (!L.story.clues.includes('dealer_rumor')) {
    L.story.clues.push('dealer_rumor');
    clueFound = 'dealer_rumor';
  }
  const rumors = [
    'The bartender leans in: "The blackjack dealer replaces his apron every night. He has never worn the same one twice."',
    'A gambler mumbles: "There is a room north-east of the sniper range. The door has no handle until the house likes you."',
    'A woman whispers: "M. in the corner knows who is going to disappear before they do."',
    'The bartender wipes a glass: "The Owner only comes out when the power fails. Watch the hallway then."',
    'A voice from the end of the bar: "Maintenance is sealed. The old log says there used to be a table below this floor."',
  ];
  const line = clueFound
    ? (CLUE_DEFS.find((c) => c.id === clueFound)?.text || rumors[Math.floor(Math.random() * rumors.length)])
    : rumors[Math.floor(Math.random() * rumors.length)];
  const npc = L.npcs.find((n) => n.role === 'Suspicious stranger');
  if (L.story.clues.length >= 2 && !L.story.flags.doubleAgentFound) L.story.flags.agentHint = true;
  pushNews(L, 'rumor', clueFound ? 'CLUE FOUND AT THE BAR' : 'RUMOR FROM THE BAR', line, 'bar');
  pushIncident(L, 'story', `Bar rumor: ${line}`, 'bar');
  L.story.chapter = Math.max(L.story.chapter, L.story.clues.length >= 4 ? 3 : L.story.clues.length >= 2 ? 2 : 1);
  checkAchievements(sv);
  persistLiving();
  return { line, clue: clueFound ? CLUE_DEFS.find((c) => c.id === clueFound) : null };
}

// ---------------------------------------------------------------------------
// Room interactions: surveillance, owner's office, maintenance, story
// ---------------------------------------------------------------------------
export function interact(roomId, action = 'look', save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const rep = reputationInfo(sv);
  if (roomId === 'surveillance') {
    if (action === 'watch') {
      const res = watchCameras(1, sv);
      return { ok: true, text: `You watch ${res.active} live AI table${res.active === 1 ? '' : 's'}. The cameras remember who sits where.`, watchers: res.watched };
    }
    if (action === 'tape') {
      if (!L.story.clues.includes('surveillance_tape')) L.story.clues.push('surveillance_tape');
      L.story.flags.surveillanceSeen = true;
      L.story.chapter = Math.max(L.story.chapter, 2);
      checkAchievements(sv);
      persistLiving();
      return { ok: true, text: 'You replay tape 04. Eleven seconds are missing. A guest walks through a door that is not on the plans.', clue: 'surveillance_tape' };
    }
  }
  if (roomId === 'owner') {
    const needed = 2;
    if (L.story.clues.length < needed && !L.story.flags.ownerMet) {
      return { ok: false, locked: true, text: `The office door is locked. The brass plate reads: "THE HOUSE SEES YOU WHEN YOU HAVE SEEN IT." Find ${needed - L.story.clues.length} more clue${needed - L.story.clues.length === 1 ? '' : 's'} first.` };
    }
    if (action === 'audience') {
      L.story.flags.ownerMet = true;
      L.story.owner.met = true;
      if (!L.story.clues.includes('owner_letter')) L.story.clues.push('owner_letter');
      if (!L.story.clues.includes('basement_key')) L.story.clues.push('basement_key');
      L.story.flags.basementUnlocked = true;
      L.story.chapter = Math.max(L.story.chapter, 3);
      pushIncident(L, 'story', 'You entered the Owner\'s Office. The Owner gave you a brass key stamped MAINTENANCE — SUBLEVEL 0.', 'owner');
      pushNews(L, 'story', 'THE OWNER', 'He was waiting behind the desk. "You have seen the gaps in the ledger. Go down to the basement."', 'owner');
      checkAchievements(sv);
      persistLiving();
      return { ok: true, text: 'The Owner sits in the dark behind a desk of locked drawers. He slides a brass key across the blotter. "The basement is open to you now. Do not touch the old tables."', clue: 'basement_key' };
    }
  }
  if (roomId === 'maintenance') {
    if (!L.story.flags.basementUnlocked) {
      return { ok: false, locked: true, text: 'The maintenance door is welded shut from the other side. A brass keyhole sits under the rust. It needs a key from the Owner\'s Office.' };
    }
    if (action === 'explore') {
      L.story.flags.basementFound = true;
      if (!L.story.clues.includes('maintenance_log')) L.story.clues.push('maintenance_log');
      L.story.chapter = Math.max(L.story.chapter, 4);
      L.rooms.maintenance.lastActivity = Date.now();
      pushIncident(L, 'story', 'You entered the Maintenance Basement. Abandoned tables, old equipment and a recording that repeats your name.', 'maintenance');
      pushNews(L, 'story', 'THE BASEMENT', 'Old tables wait in the dark. A reel-to-reel recording whispers: "The forgotten table opens when the house is quiet."', 'maintenance');
      checkAchievements(sv);
      persistLiving();
      return { ok: true, text: 'Dust, old felt tables and a reel-to-reel recorder. The recording repeats your name. You found the abandoned basement and the 1987 maintenance log.', clue: 'maintenance_log' };
    }
  }
  if (roomId === 'bar') {
    if (action === 'rumor') return { ok: true, ...barRumor(sv) };
    if (action === 'drink') {
      if (sv.money < 5) return { ok: false, text: 'A drink costs $5. You do not have it.' };
      state.addMoney(-5, 'Drink at the Bar');
      L.economy.tableTake = (L.economy.tableTake || 0) + 5;
      pushIncident(L, 'social', 'You ordered a drink at the Bar and listened to the room.', 'bar');
      persistLiving();
      return { ok: true, text: 'The glass smells of copper and bad ice. The conversations around you sharpen for a second.' };
    }
  }
  if (roomId === 'medical') {
    if (action === 'rest') {
      if (sv.money < 10) return { ok: false, text: 'The Recovery Ward asks $10 for a cot and clean bandages.' };
      state.addMoney(-10, 'Recovery Ward rest');
      state.restoreHealth(15);
      pushIncident(L, 'social', 'You rested in the Recovery Ward. Health restored by 15.', 'medical');
      persistLiving();
      return { ok: true, text: 'You rest on a narrow cot. Dr. Wren changes the bandage and says nothing. Health restored by 15.' };
    }
  }
  return { ok: false, text: 'Nothing happens.' };
}

export function ownerUnlocked(save) {
  const L = ensure(save);
  return L.story.clues.length >= 2 || L.story.flags.ownerMet;
}

// ---------------------------------------------------------------------------
// Live tick and offline simulation
// ---------------------------------------------------------------------------
export function liveTick(now = Date.now(), save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  let changed = false;
  if (L.activeEvent && L.activeEvent.endsAt <= now) {
    const ended = expireEvent(L, now);
    if (ended) {
      pushNews(L, 'event_end', `${ended.title} ENDED`, 'The floor slowly returns to normal.', ended.station || '');
      changed = true;
    }
  }
  for (const id of ROOM_IDS) {
    const r = L.rooms[id];
    if (r.closed && (!r.closedUntil || r.closedUntil <= now)) { r.closed = false; r.closedUntil = 0; changed = true; }
  }
  // Advance a bounded number of NPCs per live tick so population changes feel constant but light.
  let budget = 2;
  for (const npc of L.npcs) {
    if (npc.nextAt && npc.nextAt <= now) {
      transitionNpc(L, npc, now, false);
      changed = true;
      budget -= 1;
      if (budget <= 0) break;
    }
  }
  const ev = maybeEvent(L, now);
  if (ev) changed = true;
  if (changed || now - (L.lastUiSync || 0) > 4000) {
    recomputeRooms(L);
    L.lastUiSync = now;
    L.t = now;
    persistLiving();
  }
  return { changed, event: ev, activeEvent: L.activeEvent };
}

export function simulateOffline(now = Date.now(), save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const elapsed = now - (L.t || now);
  if (elapsed < 45000) return { changed: false, elapsed };
  // Background simulation: one step per 3 minutes away, up to 20 steps (capped at ~8 hours of change).
  const stepMs = 3 * 60 * 1000;
  const steps = Math.max(1, Math.min(20, Math.floor(Math.min(elapsed, 8 * 3600000) / stepMs)));
  let cursor = now - elapsed;
  const step = Math.min(elapsed, 8 * 3600000) / steps;
  for (let s = 0; s < steps; s++) {
    cursor += step;
    for (const npc of L.npcs) {
      // Only a subset is simulated per step, keeping save work bounded.
      if (Math.random() < 0.35) {
        if (Math.random() < 0.45) transitionNpc(L, npc, cursor, true);
        if (npc.activity === 'playing' || Math.random() < 0.25) simulateNpcMatch(L, npc, true);
      }
    }
    // Wages, rent and house edge.
    L.economy.dealerWages = (L.economy.dealerWages || 0) + 30;
    L.economy.casinoRevenue = Math.max(0, (L.economy.casinoRevenue || 0) + 45);
    L.economy.casinoRevenue -= 30;
    // Room wear and cleaner recovery.
    for (const id of ROOM_IDS) {
      const r = L.rooms[id];
      r.condition = Math.max(20, r.condition - (Math.random() < 0.25 ? 1 : 0));
      r.cleanliness = Math.max(10, Math.min(100, r.cleanliness + (id === 'bar' || id === 'medical' ? 2 : 0.5)));
    }
    // NPC finances drift with outcomes.
    for (const npc of L.npcs) {
      if (npc.present && npc.role !== 'Security' && npc.role !== 'Cleaner' && npc.role !== 'Management' && npc.role !== 'Medical staff') {
        npc.money = Math.max(0, Math.round(npc.money + (Math.random() < 0.48 ? 25 : -20)));
      }
    }
  }
  const hours = elapsed / 3600000;
  const npcCount = L.npcs.filter((n) => n.present).length;
  pushNews(L, 'return', 'THE HOUSE MOVED WHILE YOU WERE AWAY', `${steps} background step${steps === 1 ? '' : 's'} ran over ${hours < 1 ? Math.round(elapsed / 60000) + ' minutes' : hours.toFixed(1) + ' hours'}. ${npcCount} people are on the floor now.`);
  if (Math.random() < 0.7) {
    const types = ['power_outage', 'gambler_dispute', 'tournament_announcement', 'mysterious_stranger', 'vip_arrival', 'dealer_replacement', 'maintenance_incident'];
    for (const t of types) {
      const def = eventDef(t);
      if (def && def.requires(L)) {
        pushIncident(L, 'offline', `While you were away: ${def.title.toLowerCase()} — ${def.text}`, def.station || '');
        break;
      }
    }
  }
  L.t = now;
  L.lastVisit = now;
  recomputeRooms(L);
  // Expire old loans? Overdue stays overdue and grows once.
  debtInfo(sv);
  persistLiving();
  return { changed: true, elapsed, steps };
}

export function enterHouse(now = Date.now(), save) {
  const L = ensure(save);
  const res = simulateOffline(now, save);
  // Make sure enough people are present for a living floor.
  if (presentCount(L) < 6) {
    for (const npc of L.npcs) {
      if (!npc.present) {
        npc.present = true;
        npc.activity = chooseActivity(L, npc, Math.random, false);
        npc.loc = locForActivity(L, npc, npc.activity);
        npc.nextAt = now + (25000 + Math.random() * 40000);
        if (presentCount(L) >= 8) break;
      }
    }
  }
  recomputeRooms(L);
  persistLiving();
  return res;
}

// ---------------------------------------------------------------------------
// Summaries / HUD helpers
// ---------------------------------------------------------------------------
export function status(save) {
  const L = ensure(save);
  const sv = save || state.getSave();
  const rep = reputationInfo(sv);
  const debt = debtInfo(sv);
  const present = L.npcs.filter((n) => n.present);
  const activeGames = present.filter((n) => n.activity === 'playing').length;
  const roomsClosed = ROOM_IDS.filter((r) => L.rooms[r]?.closed);
  return {
    present: present.length,
    activeGames,
    reputation: rep,
    debt,
    event: L.activeEvent,
    roomsClosed,
    chapter: L.story.chapter,
    clues: L.story.clues.length,
    totalClues: CLUE_DEFS.length,
    achievements: L.achievements.length,
    totalAchievements: ACHIEVEMENTS.length,
    visits: L.visits,
    economy: L.economy,
    ownerUnlocked: ownerUnlocked(sv),
    basementUnlocked: Boolean(L.story.flags.basementUnlocked),
    doubleAgentFound: Boolean(L.story.flags.doubleAgentFound),
  };
}

export function npcsPresent(save) {
  const L = ensure(save);
  return L.npcs.filter((n) => n.present);
}

export function roomStatus(id, save) {
  const L = ensure(save);
  return L.rooms[id] || null;
}

export function clampText(s, n = 120) { return String(s || '').length > n ? String(s).slice(0, n - 1) + '…' : String(s || ''); }
