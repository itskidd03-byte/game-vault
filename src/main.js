import './style.css';
import * as state from './state.js';
import { GAME_INFO, ORDER, formatMoney, topWinners } from './state.js';
import * as audio from './audio.js';
import { createHub } from './hub.js';
import { mountChess } from './chess.js';
import { mountPoker } from './poker.js';
import { mountBlackjack } from './blackjack.js';
import { mountSniper } from './sniper.js';

const MODULES = { chess: mountChess, poker: mountPoker, blackjack: mountBlackjack, sniper: mountSniper };

const $ = (id) => document.getElementById(id);
const els = {
  start: $('start-screen'),
  startSave: $('start-save'),
  enter: $('btn-enter'),
  hub: $('hub'),
  hubHud: $('hub-hud'),
  labels: $('labels'),
  select: $('select-screen'),
  cards: $('game-cards'),
  overlay: $('game-overlay'),
  stage: $('game-stage'),
  gameTitle: $('game-title'),
  hubMoney: $('hub-money'),
  selMoney: $('sel-money'),
  gameMoney: $('game-money'),
  soundHub: $('btn-sound'),
  leaderboard: $('leaderboard'),
  career: $('career'),
  toast: $('toast'),
  flash: $('flash'),
};

let hub = null;
let selectHighlight = null;
let resetArmed = false;
let resetTimer = null;
let toastTimer = null;
let currentGame = null;
let currentCleanup = null;
let inGame = false;
let entered = false;

function toast(text, ms = 2100) {
  els.toast.textContent = text;
  els.toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('show');
    toastTimer = null;
  }, ms);
}

function flashScreen(ms = 160) {
  els.flash.classList.add('on');
  setTimeout(() => els.flash.classList.remove('on'), ms);
}

function syncSound() {
  const muted = audio.isMuted();
  els.soundHub.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  els.soundHub.classList.toggle('gold', !muted);
}

function syncWallet() {
  const save = state.getSave();
  const txt = formatMoney(save.money);
  els.hubMoney.textContent = txt;
  els.selMoney.textContent = txt;
  els.gameMoney.textContent = txt;
}

function syncAll() {
  const save = state.getSave();
  syncWallet();
  syncSound();
  if (hub) {
    hub.setBuilt(save.built);
    hub.refreshLabels(save.built, save.money);
    hub.refreshBoard(topWinners(5));
  }
  renderCards();
  renderLeaderboard();
  renderCareer();
}

hub = createHub({
  canvas: $('hub-canvas'),
  audio,
  onStation: (id) => onStation(id),
  onVault: () => hub.toggleVault(),
});
hub.setVaultListener((open) => {
  if (open) {
    const save = state.getSave();
    const all = save.built.poker && save.built.blackjack && save.built.sniper;
    toast(all ? 'VAULT DOOR OPEN — the whole floor is built. Step out a legend.' : 'VAULT DOOR OPEN — keep your cash, or build more rooms.', 2800);
  } else {
    toast('VAULT DOOR CLOSED.', 1500);
  }
});

audio.setMuted(state.getSave().muted);
syncAll();

// ---------------- Start screen ----------------
function renderStartSave() {
  const save = state.getSave();
  if (save.entered) {
    const built = ['poker', 'blackjack', 'sniper'].filter((id) => save.built[id]).length;
    els.startSave.textContent = `SAVED PROGRESS: ${formatMoney(save.money)} cash · ${built}/3 rooms built`;
  } else {
    els.startSave.textContent = 'Progress saves in this browser.';
  }
}
renderStartSave();

els.enter.addEventListener('click', () => {
  audio.unlock();
  audio.setMuted(state.getSave().muted);
  audio.sfx.build();
  audio.startAmbient();
  state.setEntered();
  entered = true;
  els.start.classList.add('hidden');
  els.overlay.classList.add('hidden');
  els.hubHud.classList.remove('hidden');
  els.labels.classList.remove('hidden');
  hub.resize();
  hub.enter();
  hub.refreshBoard(topWinners(5));
  syncAll();
  const save = state.getSave();
  const noneBuilt = !save.built.poker && !save.built.blackjack && !save.built.sniper;
  toast(noneBuilt ? 'EMPTY VAULT FLOOR — sit at the CHESS TABLE and earn your first cash.' : 'WELCOME BACK TO THE VAULT.', 3000);
});

// ---------------- Select / build panel ----------------
function renderCards() {
  const save = state.getSave();
  els.cards.innerHTML = '';
  for (const id of ORDER) {
    const info = GAME_INFO[id];
    const open = state.isOpen(id);
    const cost = info.cost;
    const st = save.stats[id] || { wins: 0, losses: 0, bestStreak: 0, earned: 0 };
    const card = document.createElement('div');
    card.className = `gcard ${open ? '' : 'locked'}${selectHighlight === id ? ' highlight' : ''}`;
    card.style.borderColor = selectHighlight === id ? 'rgba(217,165,76,.85)' : '';
    card.style.boxShadow = selectHighlight === id ? '0 0 0 2px rgba(217,165,76,.55), 0 12px 30px rgba(0,0,0,.45)' : '';
    card.dataset.game = id;
    const can = state.canBuild(id);
    const shortfall = Math.max(0, cost - save.money);
    card.innerHTML = `
      <div class="g-tag">${open ? 'OPEN · CLICK TO PLAY' : id === 'chess' ? '' : can ? 'READY TO BUILD' : 'LOCKED ROOM'}</div>
      <h3>${info.name}</h3>
      <p>${info.desc}</p>
      <div class="g-req">${open ? info.earn : `BUILD COST: ${formatMoney(cost)}${shortfall > 0 ? ` · NEED ${formatMoney(shortfall)} MORE` : ' · YOU CAN BUILD IT'}`}</div>
      <div class="g-stat">W ${st.wins} · L ${st.losses} · BEST STREAK ${st.bestStreak} · EARNED ${formatMoney(st.earned)}</div>
      <div class="g-actions"></div>
    `;
    const actions = card.querySelector('.g-actions');
    if (open) {
      const play = document.createElement('button');
      play.type = 'button';
      play.className = 'btn-primary';
      play.textContent = 'PLAY';
      play.dataset.action = 'play';
      play.dataset.game = id;
      play.addEventListener('click', () => { audio.sfx.click(); closeSelect(); openGame(id); });
      actions.appendChild(play);
      if (id === 'chess') {
        actions.appendChild(helpBtn('How chess pays: win +$150, draw +$20. No consequence at this table.'));
      }
    } else {
      const build = document.createElement('button');
      build.type = 'button';
      build.className = can ? 'btn-primary' : 'btn-outline';
      build.textContent = can ? `BUILD ROOM — ${formatMoney(cost)}` : `NEED ${formatMoney(shortfall)} MORE`;
      build.disabled = !can;
      build.dataset.action = 'build';
      build.dataset.game = id;
      build.addEventListener('click', () => tryBuild(id));
      actions.appendChild(build);
      actions.appendChild(helpBtn(info.desc + ' Win payout: ' + formatMoney(info.payout) + '.'));
    }
    els.cards.appendChild(card);
  }
}

function helpBtn(text) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn-outline';
  b.textContent = 'INFO';
  b.addEventListener('click', (e) => { e.stopPropagation(); toast(text, 3200); });
  return b;
}

function renderLeaderboard() {
  const rows = topWinners(5);
  if (!rows.length) {
    els.leaderboard.innerHTML = '<div class="leader-empty">No winners yet. Sit at the chess table and take the house\'s cash.</div>';
    return;
  }
  els.leaderboard.innerHTML = rows
    .map((r, i) => `<div class="leader-row"><span>${i + 1}. ${r.name} · ${r.wins} win${r.wins > 1 ? 's' : ''} · best streak ${r.best}</span><span>${formatMoney(r.earned)}</span></div>`)
    .join('');
}

function renderCareer() {
  const save = state.getSave();
  const all = ORDER.map((id) => save.stats[id] || { played: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, earned: 0 });
  const wins = all.reduce((a, s) => a + s.wins, 0);
  const losses = all.reduce((a, s) => a + s.losses, 0);
  const best = Math.max(...all.map((s) => s.bestStreak), 0);
  const streak = Math.max(...all.map((s) => s.streak), 0);
  const earned = all.reduce((a, s) => a + s.earned, 0);
  els.career.innerHTML = `
    <div class="career-cell">WINS<b>${wins}</b></div>
    <div class="career-cell">LOSSES<b>${losses}</b></div>
    <div class="career-cell">CURRENT STREAK<b>${streak}</b></div>
    <div class="career-cell">BEST STREAK<b>${best}</b></div>
    <div class="career-cell">TOTAL EARNED<b>${formatMoney(earned)}</b></div>
    <div class="career-cell">ROOMS BUILT<b>${['poker', 'blackjack', 'sniper'].filter((id) => save.built[id]).length} / 3</b></div>
  `;
}

function openSelect(highlightId = null) {
  selectHighlight = highlightId;
  els.select.classList.remove('hidden');
  syncAll();
  if (highlightId) {
    const card = els.cards.querySelector(`[data-game="${highlightId}"]`);
    if (card) setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }
}
function closeSelect() {
  selectHighlight = null;
  els.select.classList.add('hidden');
}

function tryBuild(id) {
  const info = GAME_INFO[id];
  const save = state.getSave();
  if (state.isOpen(id)) { closeSelect(); openGame(id); return; }
  if (!state.canBuild(id)) {
    audio.sfx.click();
    toast(`NEED ${formatMoney(info.cost - save.money)} MORE — win at the CHESS TABLE.`, 2500);
    return;
  }
  const ok = state.buildRoom(id);
  if (!ok) return;
  audio.sfx.build();
  flashScreen(140);
  hub.setBuilt(save.built);
  syncAll();
  toast(`${info.name} BUILT! Click PLAY to sit down.`, 2600);
}

function onStation(id) {
  if (!entered) return;
  if (state.isOpen(id)) {
    closeSelect();
    openGame(id);
    return;
  }
  const info = GAME_INFO[id];
  const save = state.getSave();
  if (state.canBuild(id)) {
    openSelect(id);
    toast(`${info.name}: you have ${formatMoney(save.money)}. Confirm BUILD to spend ${formatMoney(info.cost)}.`, 3000);
  } else {
    openSelect(id);
    toast(`${info.name} costs ${formatMoney(info.cost)}. You have ${formatMoney(save.money)}. Win at CHESS to earn cash.`, 3200);
  }
}

$('btn-games').addEventListener('click', () => { audio.sfx.click(); openSelect(); });
$('btn-vault').addEventListener('click', () => { audio.unlock(); hub.toggleVault(); });
$('btn-sound').addEventListener('click', () => {
  audio.unlock();
  audio.setMuted(!audio.isMuted());
  state.setMuted(audio.isMuted());
  syncSound();
  audio.sfx.click();
});
$('btn-sel-close').addEventListener('click', () => { audio.sfx.click(); closeSelect(); });

$('btn-reset').addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true;
    $('btn-reset').textContent = 'SURE? CLICK AGAIN TO WIPE EVERYTHING';
    resetTimer = setTimeout(() => { resetArmed = false; $('btn-reset').textContent = 'RESET PROGRESS'; }, 3500);
    return;
  }
  clearTimeout(resetTimer);
  resetArmed = false;
  $('btn-reset').textContent = 'RESET PROGRESS';
  state.resetProgress();
  audio.setMuted(state.getSave().muted);
  hub.setBuilt(state.getSave().built);
  closeSelect();
  syncAll();
  renderStartSave();
  toast('PROGRESS RESET — EMPTY ROOM, ONE CHESS TABLE.', 2400);
});

// ---------------- Game overlay ----------------
function openGame(id) {
  if (!state.isOpen(id) || inGame) return;
  audio.unlock();
  inGame = true;
  currentGame = id;
  entered = true;
  hub.leave();
  els.labels.classList.add('hidden');
  els.select.classList.add('hidden');
  els.overlay.classList.remove('hidden');
  els.gameTitle.textContent = GAME_INFO[id].title;
  els.stage.innerHTML = '';
  syncWallet();
  const ctx = {
    audio,
    toast,
    addMoney(amount, reason = '') {
      state.addMoney(amount, reason);
      syncWallet();
      if (amount > 0) toast(`+${formatMoney(amount)}${reason ? ' · ' + reason : ''}`);
      syncAll();
    },
    record(game, win, amount = 0) {
      state.recordResult(game, win, amount);
      syncWallet();
      hub.refreshBoard(topWinners(5));
      syncAll();
      if (win) toast(`+${formatMoney(amount)} EARNED`);
    },
    exit() {
      exitGame();
    },
  };
  try {
    currentCleanup = MODULES[id](els.stage, ctx);
  } catch (err) {
    console.error('Game failed to start', err);
    els.stage.innerHTML = `<div class="mg"><div class="result-card lose"><h2>TABLE ERROR</h2><p>${String(err && err.message ? err.message : err)}</p><div class="mg-actions"><button class="btn-primary" id="err-back">BACK TO VAULT</button></div></div></div>`;
    $('err-back').onclick = () => exitGame();
  }
}

function exitGame() {
  if (!inGame) return;
  audio.sfx.click();
  if (typeof currentCleanup === 'function') {
    try { currentCleanup(); } catch {}
  }
  currentCleanup = null;
  currentGame = null;
  inGame = false;
  els.overlay.classList.add('hidden');
  els.stage.innerHTML = '';
  els.labels.classList.remove('hidden');
  syncAll();
  hub.enter();
}

$('btn-game-back').addEventListener('click', () => exitGame());

// Touch detection for joystick visibility
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) document.body.classList.add('is-touch');
window.addEventListener('touchstart', () => document.body.classList.add('is-touch'), { once: true, passive: true });

// Escape closes the select panel
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !els.select.classList.contains('hidden')) closeSelect();
});

// Prevent scroll bounce on mobile
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1) e.preventDefault();
}, { passive: false });

void currentGame;
