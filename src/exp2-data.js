// Expansion 2 catalog: The Mind Room, The Money Room, tournaments and THE HOUSE.

const info = (id, name, payout, desc, extra = {}) => ({
  id, name, title: name, cost: 0, payout, desc, earn: extra.earn || `Win: up to +$${payout}`, ...extra,
});

export const MIND_ORDER = [
  'combination', 'sliding', 'checkmate', 'wires', 'shapes', 'memorytest', 'labyrinth', 'decoder',
  'gears', 'matchstick', 'safecracker', 'colorchaos', 'crossing', 'laser', 'finalriddle',
];
export const MONEY_ORDER = [
  'coinflip', 'coinslide', 'coinstack', 'cointoss', 'coincatch', 'coinmatch', 'coinmemory', 'highestcoin',
  'coinrace', 'coindrop', 'cointower', 'threecoins', 'coinshuffle', 'coincollector', 'goldencoin',
];
export const TOURNEY_ORDER = ['puzzleduel', 'coinwars', 'brainvsbrain', 'vaultrace', 'doubleorsolve', 'survival'];
export const HOUSE_ID = 'house';
export const EXP2_ORDER = [...MIND_ORDER, ...MONEY_ORDER, ...TOURNEY_ORDER, HOUSE_ID];

export const EXP2_GAME_INFO = {
  // ---------------- THE MIND ROOM ----------------
  combination: info('combination', 'THE COMBINATION', 120, 'Crack a random combination lock with number clues and limited attempts.'),
  sliding: info('sliding', 'SLIDING NUMBERS', 130, 'Slide numbered tiles into order before the AI finishes its own grid.'),
  checkmate: info('checkmate', 'CHECKMATE CHALLENGE', 200, 'Find the checkmate against the Executioner within the move limit.'),
  wires: info('wires', 'WIRE MASTER', 130, 'Connect matching terminals with non-crossing wires.'),
  shapes: info('shapes', 'SHAPE SHIFTER', 140, 'Rebuild the silhouette from geometric pieces before the clock dies.'),
  memorytest: info('memorytest', 'MEMORY TEST', 120, 'Memorize a growing symbol sequence and repeat it exactly.'),
  labyrinth: info('labyrinth', 'THE LABYRINTH', 150, 'Guide the ball through a moving maze and outrun the trap.'),
  decoder: info('decoder', 'SYMBOL DECODER', 120, 'Decode secret symbol values from the clues around the room.'),
  gears: info('gears', 'GEAR GRINDER', 140, 'Rotate gears to carry power from the mechanism to the target.'),
  matchstick: info('matchstick', 'MATCHSTICK MADNESS', 130, 'Move a limited number of matchsticks to make the equation true.'),
  safecracker: info('safecracker', 'SAFE CRACKER', 180, 'Use logic clues to open a safe with two attempts and a random prize.'),
  colorchaos: info('colorchaos', 'COLOR CHAOS', 140, 'Pour colored liquids into matching tubes in limited moves.'),
  crossing: info('crossing', 'IMPOSSIBLE CROSSING', 130, 'Ferry three passengers across the river without breaking the rules.'),
  laser: info('laser', 'LASER LOGIC', 160, 'Rotate mirrors to guide the beam through every crystal.'),
  finalriddle: info('finalriddle', 'THE FINAL RIDDLE', 300, 'Three escape stages: sequence, memory lock and the last riddle.'),

  // ---------------- THE MONEY ROOM ----------------
  coinflip: info('coinflip', 'COIN FLIP', 80, 'Call heads or tails against the Mint in a best-of series.'),
  coinslide: info('coinslide', 'COIN SLIDE', 100, 'Stop the power bar and slide your coin closest to the line without going over.'),
  coinstack: info('coinstack', 'COIN STACK', 110, 'Place coins in the sweet spot and stack higher than the Mint without a collapse.'),
  cointoss: info('cointoss', 'COIN TOSS', 110, 'Time your toss to land coins in the cups. Perfect rings score three.'),
  coincatch: info('coincatch', 'COIN CATCH', 100, 'Move the tray and catch falling coins. The Mint catches its own.'),
  coinmatch: info('coinmatch', 'COIN MATCH', 100, 'Pick coins that add up to the target total before the Mint solves it.'),
  coinmemory: info('coinmemory', 'COIN MEMORY', 110, 'Memorize a grid of coin values and rebuild it from memory.'),
  highestcoin: info('highestcoin', 'HIGHEST COIN', 90, 'Pick a hidden coin. The higher value takes the round.'),
  coinrace: info('coinrace', 'COIN RACE', 110, 'Time each boost to roll your coin down the winding track first.'),
  coindrop: info('coindrop', 'COIN DROP', 120, 'Drop coins into prize slots against the Mint. Center slots pay most.'),
  cointower: info('cointower', 'COIN TOWER', 110, 'Balance your coin tower against wind and beat the Mint to the top.'),
  threecoins: info('threecoins', 'THREE COIN CHALLENGE', 100, 'Predict the result of three coin flips and outscore the Mint.'),
  coinshuffle: info('coinshuffle', 'COIN SHUFFLE', 100, 'Follow the marked coin through rapid swaps and pick its cup.'),
  coincollector: info('coincollector', 'COIN COLLECTOR', 100, 'Collect more coins than the Mint before the timer runs out.'),
  goldencoin: info('goldencoin', 'THE GOLDEN COIN', 350, 'Pick coins against the Mint. Find the one golden coin for the jackpot.'),

  // ---------------- TOURNAMENTS ----------------
  puzzleduel: info('puzzleduel', 'PUZZLE DUEL', 250, 'Best of three quick puzzles. The first correct answer takes the round.', { fee: 30, pool: 180, earn: 'Entry $30 · winner takes the pool' }),
  coinwars: info('coinwars', 'COIN WARS', 260, 'Four-player coin series: flips, high coin and drops. Most points wins.', { fee: 30, pool: 200, earn: 'Entry $30 · winner takes the pool' }),
  brainvsbrain: info('brainvsbrain', 'BRAIN VS. BRAIN', 300, 'Five logic rounds against Cipher. Every correct answer scores.', { fee: 35, pool: 240, earn: 'Entry $35 · winner takes the pool' }),
  vaultrace: info('vaultrace', 'THE VAULT RACE', 350, 'Race the Mint through five puzzles to unlock the shared prize vault.', { fee: 40, pool: 300, earn: 'Entry $40 · winner takes the pool' }),
  doubleorsolve: info('doubleorsolve', 'DOUBLE OR SOLVE', 250, 'Wager your cash on a hard puzzle. Solve it and double the stake.', { fee: 0, pool: 160, earn: 'Pick a wager · solve to double it' }),
  survival: info('survival', 'SURVIVAL TOURNAMENT', 500, 'Eight contestants, randomized puzzle and coin rounds, one survivor.', { fee: 50, pool: 420, earn: 'Entry $50 · winner takes the pool' }),
  house: info('house', 'THE HOUSE', 5000, 'A mystery 16th game. It picks a random vault game, raises it to INSANE and pays a hidden jackpot.', { earn: 'Win: massive hidden jackpot' }),
};

export const TOURNAMENT_SEEDS = {
  puzzleduel: 180, coinwars: 200, brainvsbrain: 240, vaultrace: 300, doubleorsolve: 160, survival: 420,
};

export const COIN_DESIGNS = [
  { id: 'classic', name: 'CLASSIC BRASS', desc: 'Warm brass with a vault crown.', hint: 'Default design' },
  { id: 'obsidian', name: 'OBSIDIAN', desc: 'Black metal with a silver rim.', hint: 'Win 3 Money Room games' },
  { id: 'crimson', name: 'CRIMSON', desc: 'Red enamel and dark gold.', hint: 'Win 6 Money Room games' },
  { id: 'royal', name: 'ROYAL GOLD', desc: 'Bright royal gold with a crown.', hint: 'Win 10 Money Room games' },
  { id: 'neon', name: 'NEON MINT', desc: 'Green glow from the hidden mint.', hint: 'Win THE HOUSE' },
];

export const TABLES = [
  { id: 'standard', name: 'CONCRETE TABLE', desc: 'The original cold vault slab.', hint: 'Default table' },
  { id: 'mind', name: 'ARCHIVE TABLE', desc: 'Blueprints, lamps and green felt.', hint: 'Win 8 Mind Room games' },
  { id: 'money', name: 'MINT TABLE', desc: 'Polished brass, scales and coin trays.', hint: 'Win 8 Money Room games' },
  { id: 'velvet', name: 'VELVET TABLE', desc: 'VIP velvet with gold inlay.', hint: 'Win a tournament or THE HOUSE' },
];

export const EXP2_ACHIEVEMENTS = [
  { id: 'mind-reader', name: 'MIND READER', desc: 'Win one Mind Room game.' },
  { id: 'coin-keeper', name: 'COIN KEEPER', desc: 'Win one Money Room game.' },
  { id: 'all-rounder', name: 'ALL ROUNDER', desc: 'Win in 5 different new rooms.' },
  { id: 'daily-devotee', name: 'DAILY DEVOTEE', desc: 'Finish all three daily challenges.' },
  { id: 'insane-win', name: 'INSANE WIN', desc: 'Win any new game on INSANE.' },
  { id: 'tournament-ace', name: 'TOURNAMENT ACE', desc: 'Win a tournament.' },
  { id: 'house-breaker', name: 'HOUSE BREAKER', desc: 'Beat THE HOUSE.' },
];

export const DAILY_REWARD = 150;
