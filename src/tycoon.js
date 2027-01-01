// Tycoon mode: vaults, game prices and purchase order.
// The full casino mode opens every game. Tycoon mode starts with poker only.

import { MIND_ORDER, MONEY_ORDER, TOURNEY_ORDER, HOUSE_ID } from './exp2-data.js';

export const ORDER = ['chess', 'poker', 'blackjack', 'sniper'];

export const EXPANSION_ORDER = [
  'deathdice', 'roulettewheel', 'doubleornothing', 'fivecarddraw', 'wheelofmisfortune',
  'armwrestling', 'liarsdice', 'executionchess', 'lastmanstanding', 'quickdraw',
  'gauntlet', 'glasswalk', 'countdown', 'pit',
];

export const VAULTS = [
  {
    id: 'vault', name: 'THE VAULT', station: 'vault',
    games: ORDER, starter: 'poker',
    vaultPrice: 0, gamePrice: 100,
    gamePrices: { chess: 100, blackjack: 140, sniper: 180 },
    desc: 'The first floor. Poker is open. Buy the other three tables, then buy the next vault.',
  },
  {
    id: 'underground', name: 'UNDERGROUND WING', station: 'expansion',
    games: EXPANSION_ORDER, starter: 'deathdice',
    vaultPrice: 250, gamePrice: 120,
    desc: 'Fourteen deep rooms. Death Dice opens with the vault. Buy the rest, then buy the next vault.',
  },
  {
    id: 'mind', name: 'THE MIND ROOM', station: 'mind',
    games: MIND_ORDER, starter: 'combination',
    vaultPrice: 600, gamePrice: 200,
    desc: 'Fifteen puzzle tables. The Combination opens with the vault. Each next vault costs more.',
  },
  {
    id: 'money', name: 'THE MONEY ROOM', station: 'money',
    games: MONEY_ORDER, starter: 'coinflip',
    vaultPrice: 1200, gamePrice: 300,
    desc: 'Fifteen coin tables. Coin Flip opens with the vault. Each next vault costs more.',
  },
  {
    id: 'events', name: 'TOURNAMENT FLOOR', station: 'events',
    games: [...TOURNEY_ORDER, HOUSE_ID], starter: 'puzzleduel',
    vaultPrice: 2500, gamePrice: 500,
    gamePrices: { house: 1200 },
    desc: 'Six tournaments and THE HOUSE. Puzzle Duel opens with the vault. Buy every event to sell the last vault.',
  },
  {
    id: 'vip', name: 'VIP LOUNGE', station: 'vip',
    games: ['vipchampionship'], starter: 'vipchampionship',
    vaultPrice: 5000, gamePrice: 0,
    desc: 'The final vault. The VIP Championship opens as soon as you buy the lounge.',
  },
];

export const VAULT_BY_ID = Object.fromEntries(VAULTS.map((v) => [v.id, v]));

export const GAME_TO_VAULT = {};
for (const v of VAULTS) {
  for (const id of v.games) GAME_TO_VAULT[id] = v.id;
}

export function freshTycoon() {
  return { vaults: ['vault'], games: ['poker'], spent: 0 };
}

export function vaultStatusOf(tycoon, vaultId) {
  const idx = VAULTS.findIndex((v) => v.id === vaultId);
  if (idx < 0) return 'locked';
  const owned = tycoon.vaults || [];
  const games = tycoon.games || [];
  if (owned.includes(vaultId)) return 'owned';
  if (idx === 0) return 'available';
  const prev = VAULTS[idx - 1];
  if (!owned.includes(prev.id)) return 'locked';
  if (!prev.games.every((id) => games.includes(id))) return 'locked';
  return 'available';
}

export function priceOfGame(gameId) {
  const v = VAULT_BY_ID[GAME_TO_VAULT[gameId]];
  if (!v) return 0;
  if (gameId === v.starter) return 0;
  return v.gamePrices?.[gameId] ?? v.gamePrice;
}

export function sanitizeTycoon(raw, validGames) {
  const t = raw && typeof raw === 'object' ? raw : {};
  const valid = new Set(validGames || Object.keys(GAME_TO_VAULT));
  const vaults = Array.isArray(t.vaults) ? VAULTS.filter((v) => t.vaults.includes(v.id)).map((v) => v.id) : [];
  if (!vaults.includes('vault')) vaults.unshift('vault');
  const games = [];
  const addGame = (id) => { if (valid.has(id) && !games.includes(id)) games.push(id); };
  addGame('poker');
  if (Array.isArray(t.games)) t.games.forEach(addGame);
  for (const id of vaults) addGame(VAULT_BY_ID[id].starter);
  return { vaults, games, spent: Math.max(0, Math.round(Number(t.spent) || 0)) };
}
