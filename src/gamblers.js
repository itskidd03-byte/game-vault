// AI gamblers with distinct personalities, appearances and persistent memory.
// Memory is shared across every room: a gambler remembers wins and losses.

import * as state from './state.js';
import * as living from './living.js';

export const GAMBLERS = [
  {
    id: 'vera', name: "VERA 'ICE' KRUPIN", short: 'VERA', style: 'Aggressive shark', difficulty: 'experienced',
    color: '#b3262c', accent: '#ffb56b', glyph: '♠', game: 'Poker & Roulette',
    traits: { aggr: 0.72, caution: 0.25, bluff: 0.3, patience: 0.35, nerve: 0.8 },
    intro: 'Vera stacks her chips like teeth. She does not blink first.',
    winLine: 'Vera takes the pot and smiles with too many teeth.',
    loseLine: 'Vera shrugs. "Luck is a loan," she says.',
  },
  {
    id: 'milo', name: "MILO 'STACK' BARLOW", short: 'MILO', style: 'Cautious bluffer', difficulty: 'beginner',
    color: '#3f6b4f', accent: '#9fe0b0', glyph: '♦', game: 'Poker & Draw',
    traits: { aggr: 0.3, caution: 0.7, bluff: 0.5, patience: 0.6, nerve: 0.45 },
    intro: 'Milo counts his chips twice. Then he counts yours.',
    winLine: 'Milo exhales and rakes the pot in with both arms.',
    loseLine: 'Milo folds his cards small and quiet.',
  },
  {
    id: 'lola', name: "LOLA 'LUCKY' VANCE", short: 'LOLA', style: 'Dice showgirl', difficulty: 'beginner',
    color: '#7c2d5a', accent: '#ffb3d9', glyph: '🎲', game: 'Death Dice & Coin',
    traits: { aggr: 0.55, caution: 0.3, bluff: 0.6, patience: 0.25, nerve: 0.6 },
    intro: 'Lola blows on her dice and winks at the camera. The camera is a wall.',
    winLine: 'Lola blows on her dice. "The dice love me more."',
    loseLine: 'Lola pouts. "Beginner\'s luck."',
  },
  {
    id: 'silas', name: "SILAS 'SILK' MOREAU", short: 'SILAS', style: 'Wheel mystic', difficulty: 'experienced',
    color: '#3d5a80', accent: '#a8d4ff', glyph: '🎡', game: 'Roulette Wheel & Wheel of Misfortune',
    traits: { aggr: 0.45, caution: 0.45, bluff: 0.55, patience: 0.65, nerve: 0.7 },
    intro: 'Silas runs a gloved finger along the wheel rim. He whispers to it.',
    winLine: 'Silas taps the rim twice. The wheel pays him.',
    loseLine: 'Silas bows to the wheel. "It has moods."',
  },
  {
    id: 'bruno', name: "BRUNO 'ANVIL' KADE", short: 'BRUNO', style: 'Power brawler', difficulty: 'beginner',
    color: '#6b4a2c', accent: '#ffd08a', glyph: '💪', game: 'Arm Wrestling & The Pit',
    traits: { aggr: 0.8, caution: 0.15, bluff: 0.1, patience: 0.3, nerve: 0.85 },
    intro: 'Bruno cracks his knuckles. The table flinches.',
    winLine: 'Bruno slams the arm down and laughs from his boots.',
    loseLine: 'Bruno shakes out his hand. "Again. Later."',
  },
  {
    id: 'hex', name: 'HEX', short: 'HEX', style: 'Masked liar', difficulty: 'experienced',
    color: '#5a3d7a', accent: '#d6b3ff', glyph: '🎭', game: "Liar's Dice",
    traits: { aggr: 0.5, caution: 0.4, bluff: 0.85, patience: 0.5, nerve: 0.7 },
    intro: 'Hex wears a porcelain grin. The grin never moves.',
    winLine: 'Hex lifts six fingers off the cup. "Liar," says the mask.',
    loseLine: 'Hex lifts the cup and goes still as a statue.',
  },
  {
    id: 'rook', name: "ROOK 'THE EXECUTIONER'", short: 'ROOK', style: 'Cold tactician', difficulty: 'expert',
    color: '#4a1f1f', accent: '#ff8a73', glyph: '♜', game: 'Execution Chess',
    traits: { aggr: 0.4, caution: 0.6, bluff: 0.2, patience: 0.9, nerve: 0.95 },
    intro: 'Rook sets a black king on the board. He does not set a clock.',
    winLine: 'Rook lays the king down. The lights dim.',
    loseLine: 'Rook tips his king. He does not look away.',
  },
  {
    id: 'viper', name: 'VIPER', short: 'VIPER', style: 'Quick-draw specialist', difficulty: 'experienced',
    color: '#2f6b5b', accent: '#7dffd0', glyph: '🔫', game: 'Quick Draw & The Pit',
    traits: { aggr: 0.65, caution: 0.3, bluff: 0.4, patience: 0.2, nerve: 0.8 },
    intro: 'Viper rests two arcade pistols on his hips. His eyes never leave yours.',
    winLine: 'Viper blows smoke off the arcade barrel. "Too slow."',
    loseLine: 'Viper stares at his hands. "First time in years."',
  },
  {
    id: 'iron', name: "IRON 'GAUNTLET' MOSS", short: 'IRON', style: 'Endurance runner', difficulty: 'experienced',
    color: '#3d4a2c', accent: '#c8e88a', glyph: '⛓️', game: 'The Gauntlet',
    traits: { aggr: 0.5, caution: 0.55, bluff: 0.2, patience: 0.8, nerve: 0.8 },
    intro: 'Iron wraps his wrists in tape. He is already breathing the course.',
    winLine: 'Iron crosses the line first and taps his watch.',
    loseLine: 'Iron limps in behind you. "You move well."',
  },
  {
    id: 'nyx', name: 'NYX', short: 'NYX', style: 'Glass-walk survivor', difficulty: 'experienced',
    color: '#3b3b6b', accent: '#a3a3ff', glyph: '🪞', game: 'The Glass Walk',
    traits: { aggr: 0.3, caution: 0.8, bluff: 0.3, patience: 0.9, nerve: 0.75 },
    intro: 'Nyx walks the glass on the balls of her feet. She has done this before.',
    winLine: 'Nyx steps off the last panel and taps her temple.',
    loseLine: 'Nyx looks at the cracked panel and shrugs.',
  },
  {
    id: 'tick', name: "TICK 'TOCK'", short: 'TICK', style: 'Clockwork riddle master', difficulty: 'expert',
    color: '#6b5a1f', accent: '#ffe27a', glyph: '⏱️', game: 'The Countdown',
    traits: { aggr: 0.35, caution: 0.7, bluff: 0.3, patience: 0.95, nerve: 0.85 },
    intro: 'Tick winds a brass timer. It clicks like a small animal.',
    winLine: 'Tick taps his timer. "Time, as always, was on my side."',
    loseLine: 'Tick holds the dead timer to his ear. He frowns.',
  },
  {
    id: 'madame', name: 'MADAME VEY', short: 'MADAME VEY', style: 'Legendary house master', difficulty: 'legendary',
    color: '#4a0f2f', accent: '#ffd27a', glyph: '♛', game: 'VIP Championship',
    traits: { aggr: 0.7, caution: 0.6, bluff: 0.7, patience: 0.85, nerve: 0.98 },
    intro: 'Madame Vey sits in the velvet dark. "The house always wins," she says. "Unless you are interesting."',
    winLine: 'Madame Vey closes her fan. The room loses its light.',
    loseLine: 'Madame Vey lifts one eyebrow. "You are interesting."',
  },
  {
    id: 'cipher', name: "CIPHER 'THE ARCHIVIST'", short: 'CIPHER', style: 'Mind-room logic machine', difficulty: 'expert',
    color: '#214a5a', accent: '#8fe6ff', glyph: '🧠', game: 'The Mind Room',
    traits: { aggr: 0.2, caution: 0.85, bluff: 0.15, patience: 0.95, nerve: 0.9 },
    intro: 'Cipher lays out a row of blank cards. The order is never blank to him.',
    winLine: 'Cipher turns a card face down. "The pattern was always there."',
    loseLine: 'Cipher studies the solved lock and nods once.',
  },
  {
    id: 'mint', name: "MINT 'HEADS' CALLOWAY", short: 'MINT', style: 'Coin-room shark', difficulty: 'experienced',
    color: '#3f5a2a', accent: '#ffe27a', glyph: '🪙', game: 'The Money Room',
    traits: { aggr: 0.6, caution: 0.45, bluff: 0.5, patience: 0.5, nerve: 0.8 },
    intro: 'Mint flips a brass coin across his knuckles. It never hits the floor.',
    winLine: 'Mint catches the coin and closes his fist. "The house mints its own luck."',
    loseLine: 'Mint opens his palm. "Call it again."',
  },
  {
    id: 'dealer', name: 'THE HOUSE', short: 'THE HOUSE', style: 'Hidden dealer', difficulty: 'legendary',
    color: '#3a0a0a', accent: '#ffb56b', glyph: '🚪', game: 'THE HOUSE',
    traits: { aggr: 0.8, caution: 0.7, bluff: 0.9, patience: 0.9, nerve: 0.99 },
    intro: 'A brass door with no handle hums on the other side. Something is shuffling.',
    winLine: 'The door closes. The lights go low.',
    loseLine: 'The door opens a crack. "Interesting," says the dark.',
  },
];

export const GAME_GAMBLER = {
  poker: 'vera', blackjack: 'milo', chess: 'rook', sniper: 'viper',
  deathdice: 'lola', roulettewheel: 'silas', doubleornothing: 'lola', fivecarddraw: 'milo',
  wheelofmisfortune: 'silas', armwrestling: 'bruno', liarsdice: 'hex', executionchess: 'rook',
  lastmanstanding: 'bruno', quickdraw: 'viper', gauntlet: 'iron', glasswalk: 'nyx',
  countdown: 'tick', pit: 'bruno', vipchampionship: 'madame',
  combination: 'cipher', sliding: 'cipher', checkmate: 'rook', wires: 'cipher', shapes: 'cipher',
  memorytest: 'cipher', labyrinth: 'nyx', decoder: 'cipher', gears: 'tick', matchstick: 'tick',
  safecracker: 'cipher', colorchaos: 'cipher', crossing: 'cipher', laser: 'cipher', finalriddle: 'tick',
  coinflip: 'mint', coinslide: 'mint', coinstack: 'mint', cointoss: 'mint', coincatch: 'mint',
  coinmatch: 'mint', coinmemory: 'mint', highestcoin: 'mint', coinrace: 'mint', coindrop: 'mint',
  cointower: 'mint', threecoins: 'mint', coinshuffle: 'mint', coincollector: 'mint', goldencoin: 'mint',
  puzzleduel: 'cipher', coinwars: 'mint', brainvsbrain: 'cipher', vaultrace: 'mint',
  doubleorsolve: 'mint', survival: 'dealer', house: 'dealer',
};

export function getGambler(id) {
  return GAMBLERS.find((g) => g.id === id) || GAMBLERS[0];
}

export function gamblerFor(gameId) {
  return getGambler(GAME_GAMBLER[gameId] || 'lola');
}

// A line that references what this gambler remembers about you.
export function memoryLine(gamblerId, gameId = '') {
  // Expansion 3: adaptive memory and reputation lines take priority when a gambler recognizes you.
  const adaptive = living.recognitionLine(gamblerId, gameId);
  if (adaptive) return adaptive;
  const g = getGambler(gamblerId);
  const m = state.getMemory(gamblerId);
  const stats = state.getSave().stats;
  const other = m && m.lastGame && m.lastGame !== gameId ? state.GAME_INFO?.[m.lastGame]?.name || m.lastGame : '';
  if (!m || !m.met) {
    const byGame = stats?.[gameId]?.wins > 0 ? `I heard you win at ${state.GAME_INFO?.[gameId]?.name || gameId}. Let us see it up close.` : g.intro;
    return byGame;
  }
  const rec = m.wins + m.losses;
  if (m.lastResult === 'player-win') {
    if (other) return `${g.short}: "You took a match from me at ${other}. I do not forget a face. I am ready this time."`;
    if (rec <= 1) return `${g.short}: "You got lucky at ${g.game.split(' & ')[0]}. That does not happen twice."`;
    return `${g.short}: "You have beaten me ${m.wins} time${m.wins > 1 ? 's' : ''}. I keep count of every one."`;
  }
  if (other) return `${g.short}: "Last time you sat down at ${other}, you left lighter. Let us see if the dice remember you."`;
  if (m.losses <= 1) return `${g.short}: "Back again? I still have the chips I took off you."`;
  return `${g.short}: "I have beaten you ${m.losses} time${m.losses > 1 ? 's' : ''}. Your seat is still warm."`;
}

export function recordMeeting(gamblerId, win, gameId) {
  return state.recordMemory(gamblerId, win, gameId);
}

// Convenience: pick a dialogue line for a reaction.
export function reactionLine(gamblerId, playerWon) {
  const g = getGambler(gamblerId);
  return playerWon ? g.loseLine : g.winLine;
}

export function gamblerBadgeHtml(g, extra = '') {
  const m = state.getMemory(g.id);
  const tag = m && m.met ? `REMEMBERS YOU · ${m.wins}W-${m.losses}L` : 'FIRST MEETING';
  return `
    <div class="xbar" style="--g:${g.color};--ga:${g.accent}">
      <div class="xbar-avatar">${g.glyph}</div>
      <div class="xbar-info">
        <div class="xbar-name">${g.name}</div>
        <div class="xbar-sub">${g.style} · ${g.difficulty.toUpperCase()} · ${tag}</div>
      </div>
      ${extra ? `<div class="xbar-extra">${extra}</div>` : ''}
    </div>
  `;
}
