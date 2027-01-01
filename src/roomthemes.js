// Room identity: every game room gets its own name, tagline, palette, floor style and 3D set.
const shade = (hex, f) => {
  let r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  r = Math.max(0, Math.min(255, Math.round(r * f)));
  g = Math.max(0, Math.min(255, Math.round(g * f)));
  b = Math.max(0, Math.min(255, Math.round(b * f)));
  return (r << 16) | (g << 8) | b;
};
const th = (name, tag, accent, wall, floor, kind, set) => ({ name, tag, accent, wall, wall2: shade(wall, 0.45), floor, kind, set });

export const ROOM_THEMES = {
  // ---------------- Base vault ----------------
  chess: th('THE CHESS TABLE', 'DEADLY GAMBIT · IVORY AGAINST CRIMSON', 0xd9a54c, 0x2c1810, 0x3a2418, 'wood', 'club'),
  poker: th('THE POKER ROOM', "TEXAS HOLD'EM · ONE REVOLVER ON THE FELT", 0x4fc78a, 0x14281f, 0x1a3a2a, 'felt', 'club'),
  blackjack: th('THE BLACKJACK DEN', 'TWENTY-ONE · FIVE FINGERS ON THE LINE', 0xe6c15a, 0x281a12, 0x34261a, 'tiles', 'club'),
  sniper: th('THE SNIPER RANGE', 'ONE SHOT · ONE PRICE', 0xff8452, 0x241511, 0x2c211a, 'concrete', 'range'),

  // ---------------- Underground Wing ----------------
  deathdice: th('DEATH DICE CELLAR', "LOLA'S TABLE · THE BONES NEVER LIE", 0xff8a3c, 0x2e1a10, 0x3a2214, 'wood', 'cellar'),
  roulettewheel: th('THE ROULETTE VAULT', 'TWELVE CHAMBERS · ONE RED BULLET', 0x9a6cff, 0x201636, 0x181226, 'metal', 'vault'),
  doubleornothing: th('THE COIN PEDESTAL', 'CALL IT · CASH OUT OR DOUBLE', 0xffd24a, 0x2a2614, 0x241f12, 'wood', 'vault'),
  fivecarddraw: th('THE FELT ROOM', 'FIVE CARDS · ONE EXCHANGE · MILO WAITS', 0x4fc78a, 0x103024, 0x143c2c, 'felt', 'club'),
  wheelofmisfortune: th('THE IRON WHEEL', 'EVERY SPIN REMEMBERS A NAME', 0xff4fa3, 0x281436, 0x1c1026, 'metal', 'foundry'),
  armwrestling: th('THE GRIP TABLE', "ARMAGEDDON · BRUNO'S ARM NEVER BENDS", 0xff7b3c, 0x30170d, 0x28160f, 'wood', 'foundry'),
  liarsdice: th("THE LIAR'S ROOM", 'FIVE HIDDEN DICE · CALL THE BLUFF', 0x4fd7c0, 0x0e2a28, 0x10322f, 'tiles', 'cellar'),
  executionchess: th('THE EXECUTION BOARD', 'EVERY CAPTURE IS A FIREFIGHT', 0xff4a3a, 0x260c0e, 0x1c0c0e, 'tiles', 'range'),
  lastmanstanding: th('THE KNOCKOUT HALL', 'EIGHT ENTER · ONE LEAVES', 0xffb24a, 0x2a200e, 0x2a2114, 'tiles', 'arena'),
  quickdraw: th('THE DUEL STREET', 'DRAW AT THE SIGNAL · NOT BEFORE', 0xff6a3a, 0x321810, 0x3a2a1c, 'sand', 'street'),
  gauntlet: th('THE GAUNTLET COURSE', 'SIX HAZARDS · THREE LIVES · IRON BEHIND YOU', 0xffd24a, 0x26220c, 0x2a2614, 'concrete', 'foundry'),
  glasswalk: th('THE GLASS CHASM', 'MEMORIZE THE GREEN PATH · THEN TRUST IT', 0x5ad8ff, 0x101c30, 0x14223a, 'glass', 'void'),
  countdown: th('THE CLOCK ROOM', 'SOLVE IT BEFORE THE CLOCK DIES', 0xffca3c, 0x2a220c, 0x282012, 'metal', 'lab'),
  pit: th('THE PIT', 'BOX · GRAPPLE · SURVIVE THE CROWD', 0xff5a3a, 0x2c140c, 0x24120c, 'sand', 'arena'),
  vipchampionship: th('THE VELVET TABLE', "MADAME VEY'S PRIVATE TABLE", 0xff7ab8, 0x360b24, 0x28101e, 'velvet', 'club'),

  // ---------------- The Mind Room ----------------
  combination: th('THE LOCK TABLE', 'CRACK THE COMBINATION', 0x8fa8ff, 0x121832, 0x161e3a, 'grid', 'archive'),
  sliding: th('THE TILE ARCHIVE', 'SLIDE EVERY NUMBER HOME', 0x6fd6ff, 0x101a30, 0x142038, 'blueprint', 'archive'),
  checkmate: th('THE MATE STUDY', 'MATE IN ONE · READ THE BOARD', 0xb48cff, 0x181432, 0x1c1838, 'tiles', 'archive'),
  wires: th('THE WIRE BENCH', 'CONNECT MATCHING TERMINALS', 0x7dffd0, 0x0e2430, 0x102c38, 'grid', 'lab'),
  shapes: th('THE SHAPE ROOM', 'REBUILD THE SILHOUETTE', 0xffb86c, 0x201a2c, 0x262034, 'grid', 'archive'),
  memorytest: th('THE MEMORY RING', 'REPEAT THE GROWING SEQUENCE', 0xff8ad8, 0x1c1630, 0x221a38, 'tiles', 'lab'),
  labyrinth: th('THE MAZE FLOOR', 'GUIDE THE BALL · AVOID THE SKULL', 0x7de8a0, 0x102418, 0x142c1e, 'grid', 'archive'),
  decoder: th('THE CIPHER WHEEL', 'DECODE EVERY SYMBOL', 0x9ad0ff, 0x141a30, 0x182038, 'blueprint', 'archive'),
  gears: th('THE GEAR WORKS', 'TURN THE GEARS · SEND THE POWER', 0xffc46c, 0x1c1a26, 0x22202e, 'metal', 'foundry'),
  matchstick: th('THE MATCH BOARD', 'MOVE THE MATCHES · MAKE IT TRUE', 0xff9a5c, 0x241810, 0x2a1c14, 'wood', 'archive'),
  safecracker: th('THE SAFE ROOM', 'READ THE CLUES · OPEN THE VAULT', 0xffd27a, 0x201c14, 0x282216, 'metal', 'vault'),
  colorchaos: th('THE COLOR LAB', 'POUR EVERY COLOR INTO ITS TUBE', 0x8ff0ff, 0x101e30, 0x142638, 'glass', 'lab'),
  crossing: th('THE RIVER CROSSING', 'FERRY ALL THREE · BREAK NO RULE', 0x8ad8ff, 0x102026, 0x142c30, 'wood', 'archive'),
  laser: th('THE LASER GRID', 'LIGHT EVERY CRYSTAL', 0xff6c7a, 0x1c1224, 0x22162c, 'grid', 'lab'),
  finalriddle: th('THE LAST DOOR', 'THREE STAGES · ONE WAY OUT', 0xd0a8ff, 0x1a102c, 0x201434, 'tiles', 'archive'),

  // ---------------- The Money Room ----------------
  coinflip: th('THE COIN TABLE', 'CALL HEADS OR TAILS AGAINST MINT', 0xffd24a, 0x261c0e, 0x2c2010, 'wood', 'mint'),
  coinslide: th('THE SLIDE RAMP', 'STOP CLOSE TO THE LINE · NEVER OVER', 0xffc45a, 0x261c10, 0x2c2214, 'metal', 'mint'),
  coinstack: th('THE STACK TABLE', 'BUILD THE SWEET SPOT · NO COLLAPSE', 0xffe07a, 0x221a0e, 0x2a2012, 'wood', 'mint'),
  cointoss: th('THE TOSS PIT', 'LAND THE COIN IN THE RINGS', 0xffd27a, 0x241c12, 0x2c2418, 'felt', 'mint'),
  coincatch: th('THE CATCH TRAY', 'CATCH MORE THAN MINT', 0xffcf6c, 0x201a12, 0x282116, 'metal', 'mint'),
  coinmatch: th('THE MATCH BOARD', 'PICK COINS THAT HIT THE TOTAL', 0xffd86c, 0x241c10, 0x2c2314, 'wood', 'mint'),
  coinmemory: th('THE COIN GRID', 'REMEMBER EVERY VALUE', 0xffe08a, 0x1e1a14, 0x282216, 'tiles', 'mint'),
  highestcoin: th('THE HIGH COIN TABLE', 'PICK THE BIGGER COIN', 0xffc24a, 0x261c10, 0x2e2214, 'wood', 'mint'),
  coinrace: th('THE COIN TRACK', 'TIME YOUR BOOSTS · ROLL TO WIN', 0x8cffb4, 0x1a2414, 0x202c18, 'metal', 'mint'),
  coindrop: th('THE DROP BOARD', 'AIM FOR THE CENTER SLOT', 0xffd27a, 0x221a10, 0x2a2014, 'wood', 'mint'),
  cointower: th('THE WIND TOWER', 'BALANCE HIGHER THAN MINT', 0xffd87a, 0x1e1c16, 0x262218, 'metal', 'mint'),
  threecoins: th('THE THREE-FLIP HALL', 'CALL THREE FLIPS · OUTSCORE MINT', 0xffd64a, 0x261c0e, 0x2e2212, 'tiles', 'mint'),
  coinshuffle: th('THE CUP SHUFFLE', 'FOLLOW THE MARKED COIN', 0xffc86c, 0x201a12, 0x282014, 'felt', 'mint'),
  coincollector: th('THE COIN CELLAR', 'COLLECT MORE BEFORE THE CLOCK ENDS', 0xffd24a, 0x241a0e, 0x2c2012, 'wood', 'mint'),
  goldencoin: th('THE GOLDEN VAULT', 'ONE GOLDEN COIN · TWO CURSED · FIVE BLANK', 0xffe66a, 0x2a200c, 0x302410, 'velvet', 'vault'),

  // ---------------- Tournaments ----------------
  puzzleduel: th('THE PUZZLE DUEL TABLE', 'FIRST CORRECT ANSWER TAKES THE ROUND', 0xb9a0ff, 0x161630, 0x1a1c38, 'grid', 'arena'),
  coinwars: th('THE COIN WARS ARENA', 'FOUR PLAYERS · FOUR ROUNDS', 0xffd24a, 0x221c10, 0x2a2416, 'tiles', 'arena'),
  brainvsbrain: th('THE BRAIN DUEL HALL', 'FIVE LOGIC ROUNDS AGAINST CIPHER', 0x9ad0ff, 0x141c30, 0x182238, 'grid', 'arena'),
  vaultrace: th('THE VAULT RACE', 'FIVE LOCKS · ONE SHARED PRIZE', 0xffb86c, 0x201a14, 0x282016, 'metal', 'vault'),
  doubleorsolve: th('THE DOUBLE OR SOLVE STAGE', 'ONE HARD PUZZLE · DOUBLE THE STAKE', 0xffd27a, 0x221a14, 0x2a2018, 'wood', 'arena'),
  survival: th('THE SURVIVAL CAGE', 'EIGHT CONTESTANTS · ONE SURVIVOR', 0xff7a6a, 0x241416, 0x2a1a1c, 'metal', 'arena'),
  house: th('THE HOUSE', 'THE DOORS PICK THE GAME', 0xff5a3a, 0x1a0808, 0x18090a, 'tiles', 'house'),
};

export function themeFor(id) {
  return ROOM_THEMES[id] || th(String(id || 'GAME').toUpperCase(), 'GAME VAULT ROOM', 0xd9a54c, 0x1c1512, 0x241a16, 'tiles', 'club');
}
