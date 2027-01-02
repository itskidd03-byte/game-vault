import './style.css';
import './expansion.css';
import './exp2.css';
import './roomstage.css';
import './immersion.css';
import './living.css';
import { attachRoomStage, cleanupRoomStage } from './roomstage.js';
import * as world from './world.js';
import * as living from './living.js';
import { createLivingUI } from './living-ui.js';
import { preloadHumans } from './humans.js';
import * as orientation from './orientation.js';
import { armsHtml } from './fp-arms.js';
import * as state from './state.js';
import {
  GAME_INFO, ORDER, EXPANSION_ORDER, ALL_GAMES, COSMETICS, VIP_WINS_REQUIRED,
  formatMoney, topWinners, isVipUnlocked, totalWins, bestStreakAny, winsDistinctGames,
  VAULTS, VAULT_BY_ID, GAME_TO_VAULT,
} from './state.js';
import * as consequences from './consequences.js';
import { GAMBLERS, gamblerFor } from './gamblers.js';
import * as audio from './audio.js';
import { createHub } from './hub.js';
import { mountChess } from './chess.js';
import { mountPoker } from './poker.js';
import { mountBlackjack } from './blackjack.js';
import { mountSniper } from './sniper.js';
import { mountDeathDice } from './deathdice.js';
import { mountRouletteWheel } from './roulettewheel.js';
import { mountDoubleOrNothing } from './doubleornothing.js';
import { mountFiveCardDraw } from './fivecarddraw.js';
import { mountWheelOfMisfortune } from './wheelofmisfortune.js';
import { mountArmWrestling } from './armwrestling.js';
import { mountLiarsDice } from './liarsdice.js';
import { mountExecutionChess } from './executionchess.js';
import { mountLastManStanding } from './lastmanstanding.js';
import { mountQuickDraw } from './quickdraw.js';
import { mountGauntlet } from './gauntlet.js';
import { mountGlassWalk } from './glasswalk.js';
import { mountCountdown } from './countdown.js';
import { mountPit } from './pit.js';
import { mountVipChampionship } from './vip.js';
import { mountMindGame } from './mind.js';
import { mountMoneyGame } from './money.js';
import { mountTournament } from './tournaments.js';
import { mountHouse } from './house.js';
import {
  MIND_ORDER, MONEY_ORDER, TOURNEY_ORDER, EXP2_ORDER, HOUSE_ID,
  COIN_DESIGNS, TABLES, EXP2_ACHIEVEMENTS, DAILY_REWARD, TOURNAMENT_SEEDS,
} from './state.js';

const MODULES = {
  chess: mountChess, poker: mountPoker, blackjack: mountBlackjack, sniper: mountSniper,
  deathdice: mountDeathDice, roulettewheel: mountRouletteWheel, doubleornothing: mountDoubleOrNothing,
  fivecarddraw: mountFiveCardDraw, wheelofmisfortune: mountWheelOfMisfortune, armwrestling: mountArmWrestling,
  liarsdice: mountLiarsDice, executionchess: mountExecutionChess, lastmanstanding: mountLastManStanding,
  quickdraw: mountQuickDraw, gauntlet: mountGauntlet, glasswalk: mountGlassWalk, countdown: mountCountdown,
  pit: mountPit, vipchampionship: mountVipChampionship,
};

for (const id of MIND_ORDER) MODULES[id] = (stage, ctx) => mountMindGame(stage, ctx, id);
for (const id of MONEY_ORDER) MODULES[id] = (stage, ctx) => mountMoneyGame(stage, ctx, id);
for (const id of TOURNEY_ORDER) MODULES[id] = (stage, ctx) => mountTournament(stage, ctx, id);
MODULES[HOUSE_ID] = mountHouse;

const $ = (id) => document.getElementById(id);
const els = {
  start: $('start-screen'),
  startSave: $('start-save'),
  casino: $('btn-casino'),
  tycoon: $('btn-tycoon'),
  menu: $('btn-menu'),
  hub: $('hub'),
  hubHud: $('hub-hud'),
  hubTags: $('hub-tags'),
  labels: $('labels'),
  select: $('select-screen'),
  tabs: $('sel-tabs'),
  cols: $('select-cols'),
  cards: $('game-cards'),
  selKicker: document.querySelector('#select-screen .select-head .kicker'),
  selTitle: document.querySelector('#select-screen .select-head h2'),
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
  inspect: $('btn-inspect'),
  gameArms: $('game-arms'),
  settings: $('settings-screen'),
  settingsStart: $('btn-start-settings'),
  settingsHub: $('btn-settings'),
  settingsClose: $('btn-settings-close'),
  orientOpts: $('orientation-options'),
  orientStatus: $('orientation-status'),
  updateBtn: $('btn-update'),
  updateStatus: $('update-status'),
  installBtn: $('btn-install'),
  installStart: $('btn-start-install'),
  installStatus: $('install-status'),
};
const APP_VERSION = '1.9.0';

let hub = null;
let selectHighlight = null;
let activeTab = 'vault';
let resetArmed = false;
let resetTimer = null;
let toastTimer = null;
let currentGame = null;
let currentCleanup = null;
let inGame = false;
let entered = false;
let wager = { stake: 0, armed: false };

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

function syncHubTags() {
  if (!els.hubTags) return;
  const save = state.getSave();
  const tags = [];
  if (state.isTycoon()) {
    const ts = state.tycoonSummary();
    tags.push(`<span class="htag tycoon">TYCOON · ${ts.vaults}/${ts.totalVaults} VAULTS · ${ts.games}/${ts.totalGames} GAMES</span>`);
  } else {
    tags.push('<span class="htag">CASINO · ALL GAMES OPEN</span>');
  }
  if (isVipUnlocked()) tags.push('<span class="htag vip">VIP</span>');
  const inj = consequences.summary();
  if (inj.length) tags.push(`<span class="htag hurt">INJURIES ${consequences.injuryCount()} · HP ${save.health}</span>`);
  if (save.vip.equipped && save.vip.equipped !== 'none') {
    const c = COSMETICS.find((x) => x.id === save.vip.equipped);
    if (c) tags.push(`<span class="htag gold">${c.name}</span>`);
  }
  els.hubTags.innerHTML = tags.join('');
}

function syncGameArms() {
  if (!els.gameArms) return;
  const hidden = currentGame === 'executionchess' || currentGame === 'sniper';
  els.gameArms.classList.toggle('hidden', hidden);
  if (!hidden) els.gameArms.innerHTML = armsHtml(state.getSave());
}

function syncInspect() {
  if (!els.inspect) return;
  const on = Boolean(hub?.isInspecting?.());
  els.inspect.textContent = on ? 'FIRST PERSON' : 'INSPECT';
  els.inspect.classList.toggle('active', on);
}

const TAB_VAULT = { vault: 'vault', expansion: 'underground', mind: 'mind', money: 'money', events: 'events', vip: 'vip' };
const TAB_LABELS = {
  vault: 'THE VAULT', expansion: 'UNDERGROUND · 14 GAMES', mind: 'MIND ROOM · 15',
  money: 'MONEY ROOM · 15', events: 'TOURNAMENTS + HOUSE', vip: 'VIP LOUNGE', medical: 'MEDICAL BAY',
};
const TAB_META = {
  vault: { kicker: 'CHOOSE YOUR GAME', title: 'THE VAULT FLOOR' },
  expansion: { kicker: 'UNDERGROUND WING · EXPANSION PACK', title: 'THE HOUSE ALWAYS WINS' },
  mind: { kicker: 'THE MIND ROOM · 15 PUZZLES', title: 'MIND GAMES' },
  money: { kicker: 'THE MONEY ROOM · 15 COIN GAMES', title: 'MONEY GAMES' },
  events: { kicker: 'TOURNAMENTS & THE HOUSE', title: 'HIGH STAKES EVENTS' },
  vip: { kicker: 'SECRET VIP SECTION', title: 'VIP LOUNGE' },
  medical: { kicker: 'RECOVERY ROOM', title: 'MEDICAL BAY' },
};

function syncAll() {
  const save = state.getSave();
  document.body.dataset.table = save.exp2?.table || 'standard';
  document.body.dataset.mode = save.mode || 'casino';
  state.checkAutoCosmetics();
  syncWallet();
  syncSound();
  syncHubTags();
  if (hub) {
    hub.setBuilt(save.built);
    hub.refreshLabels(save.built, save.money);
    hub.refreshBoard(topWinners(5));
    hub.refreshImmersion?.();
    hub.refreshLiving?.();
  }
  syncGameArms();
  syncInspect();
  paintTabs();
  renderCards();
  renderLeaderboard();
  renderCareer();
}

// Apply the saved screen orientation (auto, portrait or landscape) before the first frame.
orientation.initOrientation();

// Real human models load once before the hub or any table is built.
await preloadHumans();

hub = createHub({
  canvas: $('hub-canvas'),
  audio,
  onStation: (id) => onStation(id),
  onVault: () => hub.toggleVault(),
  onWhisper: (text, ms = 2600) => toast(text, ms),
});
window.hubStandUp = () => hub?.standUp?.();
const livingUI = createLivingUI({
  toast,
  sync: () => { hub?.refreshLiving?.(); syncAll(); },
});

hub.setVaultListener((open) => {
  if (open) {
    toast('VAULT DOOR OPEN — every room is free. Step out a legend.', 2800);
  } else {
    toast('VAULT DOOR CLOSED.', 1500);
  }
});

audio.setMuted(state.getSave().muted);
syncAll();

// ---------------- Start screen ----------------
function renderStartSave() {
  const save = state.getSave();
  const casino = state.profileSummary('casino');
  const tycoon = state.profileSummary('tycoon');
  const ts = state.tycoonSummary();
  const saved = save.entered
    ? `SAVED · CASINO ${formatMoney(casino.money)} · ${casino.wins} WINS · ${casino.achievements} ACHIEVEMENTS · VIP ${casino.vipUnlocked ? 'OPEN' : `${Math.min(casino.wins, VIP_WINS_REQUIRED)}/${VIP_WINS_REQUIRED}`}  |  TYCOON ${formatMoney(tycoon.money)} · ${tycoon.wins} WINS · ${tycoon.achievements} ACHIEVEMENTS · ${ts.vaults}/${ts.totalVaults} VAULTS, ${ts.games}/${ts.totalGames} GAMES`
    : 'CASINO starts with $50 and every game open. TYCOON starts with poker only and $0. Stats, achievements and VIP progress stay separate.';
  els.startSave.textContent = saved;
  document.body.dataset.mode = save.mode || 'casino';
}
renderStartSave();

function enterMode(mode) {
  audio.unlock();
  audio.setMuted(state.getSave().muted);
  audio.sfx.build();
  audio.startAmbient();
  state.setMode(mode);
  state.setEntered();
  entered = true;
  activeTab = 'vault';
  els.start.classList.add('hidden');
  els.overlay.classList.add('hidden');
  els.hubHud.classList.remove('hidden');
  els.labels.classList.remove('hidden');
  hub.resize();
  hub.enter();
  hub.refreshBoard(topWinners(5));
  living.beginVisit();
  const enterRes = living.enterHouse();
  hub.refreshLiving?.();
  hub.refreshImmersion?.();
  livingUI.update();
  syncAll();
  if (state.isTycoon()) {
    toast('TYCOON MODE — POKER IS OPEN. WIN CASH AND PRESS GAMES TO BUY TABLES AND VAULTS.', 4200);
  } else {
    toast(enterRes && enterRes.changed
      ? 'WELCOME BACK TO THE HOUSE — THE FLOOR CHANGED WHILE YOU WERE AWAY. OPEN HOUSE TO SEE WHO IS HERE.'
      : 'WELCOME TO THE HOUSE — ALL GAMES FREE · OPTIONAL WAGERS · THE CASINO IS ALIVE. OPEN HOUSE TO WATCH IT.', 3600);
  }
}
els.casino.addEventListener('click', () => enterMode('casino'));
els.tycoon.addEventListener('click', () => enterMode('tycoon'));

function returnToMenu() {
  if (inGame) return;
  audio.sfx.click();
  closeSelect();
  hub.leave();
  entered = false;
  livingUI.close?.();
  els.hubHud.classList.add('hidden');
  els.labels.classList.add('hidden');
  els.overlay.classList.add('hidden');
  els.start.classList.remove('hidden');
  renderStartSave();
}
els.menu?.addEventListener('click', () => returnToMenu());

// ---------------- Settings: orientation and app update ----------------
let updateChecking = false;

function orientationLabel() {
  const pref = orientation.getOrientationPref();
  const phone = window.innerHeight >= window.innerWidth ? 'PORTRAIT' : 'LANDSCAPE';
  if (pref === 'auto') return `PHONE: ${phone} · AUTO FOLLOWS PHONE ROTATION.`;
  const rotated = orientation.isAppRotated();
  return `PHONE: ${phone} · PLAYING IN ${pref.toUpperCase()}${rotated ? ' · SCREEN ROTATED TO FIT.' : ' · MATCHES PHONE.'}`;
}

function paintSettings() {
  const pref = orientation.getOrientationPref();
  els.orientOpts?.querySelectorAll('[data-orientation]').forEach((b) => {
    const on = b.dataset.orientation === pref;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (els.orientStatus) els.orientStatus.textContent = orientationLabel();
}

async function checkForUpdate() {
  if (!els.updateStatus || updateChecking) return;
  const current = [...document.scripts].map((s) => s.getAttribute('src') || '').find((src) => src.includes('/assets/index-'));
  if (!current) {
    els.updateStatus.textContent = `VERSION ${APP_VERSION} · DEV PREVIEW. UPDATE RELOADS THE APP.`;
    return;
  }
  updateChecking = true;
  els.updateStatus.textContent = `VERSION ${APP_VERSION} · CHECKING FOR UPDATES…`;
  try {
    const res = await fetch(`./?update-check=${Date.now()}`, { cache: 'no-store' });
    const html = await res.text();
    const match = html.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
    const latest = match ? match[0].split('/').pop() : '';
    const cur = current.split('/').pop().split('?')[0];
    els.updateStatus.textContent = latest && latest !== cur
      ? `VERSION ${APP_VERSION} · NEW VERSION FOUND. PRESS UPDATE TO LOAD IT.`
      : `VERSION ${APP_VERSION} · YOU HAVE THE LATEST VERSION.`;
  } catch {
    els.updateStatus.textContent = `VERSION ${APP_VERSION} · CANNOT CHECK NOW. PRESS UPDATE TO RELOAD.`;
  } finally {
    updateChecking = false;
  }
}

async function updateToLatest() {
  if (!els.updateBtn) return;
  els.updateBtn.disabled = true;
  els.updateStatus.textContent = 'UPDATING… CLEARING OLD FILES AND LOADING THE LATEST VERSION.';
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch { /* ignore */ }
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch { /* ignore */ }
  try { state.persist(); } catch { /* ignore */ }
  const url = new URL(location.href);
  url.searchParams.set('v', String(Date.now()));
  setTimeout(() => location.replace(url.toString()), 300);
}

function openSettings() {
  audio.sfx.click();
  paintSettings();
  els.settings.classList.remove('hidden');
  if (els.updateStatus) els.updateStatus.textContent = `VERSION ${APP_VERSION} · PRESS UPDATE TO CHECK AND LOAD THE LATEST VERSION.`;
  checkForUpdate();
}

function closeSettings() {
  els.settings.classList.add('hidden');
}

els.settingsStart?.addEventListener('click', openSettings);
els.settingsHub?.addEventListener('click', openSettings);
els.settingsClose?.addEventListener('click', () => { audio.sfx.click(); closeSettings(); });
els.settings?.addEventListener('click', (e) => { if (e.target === els.settings) closeSettings(); });
els.orientOpts?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-orientation]');
  if (!btn) return;
  audio.sfx.click();
  orientation.setOrientationPref(btn.dataset.orientation);
  paintSettings();
  toast(`SCREEN ORIENTATION: ${btn.dataset.orientation.toUpperCase()}`, 1900);
});
els.updateBtn?.addEventListener('click', () => { audio.sfx.click(); updateToLatest(); });
window.addEventListener('resize', () => { if (!els.settings?.classList.contains('hidden')) paintSettings(); });

// ---------------- Install app (download to device, works offline) ----------------
let deferredInstall = null;
let installChecking = false;

function isStandaloneApp() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true,
  );
}

function paintInstall() {
  const standalone = isStandaloneApp();
  const canPrompt = Boolean(deferredInstall);
  if (els.installStart) els.installStart.classList.toggle('hidden', standalone || !canPrompt);
  if (els.installBtn) {
    els.installBtn.disabled = standalone || !canPrompt;
    els.installBtn.textContent = standalone ? 'APP INSTALLED' : 'INSTALL APP';
  }
  if (!els.installStatus) return;
  if (standalone) {
    els.installStatus.textContent = 'APP IS INSTALLED. IT OPENS FROM YOUR HOME SCREEN OR APP LIST AND WORKS OFFLINE.';
  } else if (canPrompt) {
    els.installStatus.textContent = 'READY TO DOWNLOAD. PRESS INSTALL APP. THE APP WORKS OFFLINE AFTER INSTALL.';
  } else if (installChecking) {
    els.installStatus.textContent = 'CHECKING INSTALL SUPPORT…';
  } else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    els.installStatus.textContent = 'ON IPHONE OR IPAD: TAP SHARE, THEN ADD TO HOME SCREEN. THE APP THEN WORKS OFFLINE.';
  } else {
    els.installStatus.textContent = 'OPEN THE BROWSER MENU AND CHOOSE INSTALL APP OR ADD TO HOME SCREEN. THE APP THEN WORKS OFFLINE.';
  }
}

async function installApp() {
  audio.sfx.click();
  if (isStandaloneApp()) { paintInstall(); return; }
  if (!deferredInstall) {
    toast(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'TAP SHARE, THEN ADD TO HOME SCREEN' : 'BROWSER MENU: INSTALL APP OR ADD TO HOME SCREEN', 3000);
    paintInstall();
    return;
  }
  const prompt = deferredInstall;
  deferredInstall = null;
  try {
    prompt.prompt();
    const choice = await prompt.userChoice;
    toast(choice?.outcome === 'accepted' ? 'INSTALLING GAME VAULT' : 'INSTALL CANCELLED', 2200);
  } catch { /* ignore */ }
  paintInstall();
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
  paintInstall();
});
window.addEventListener('appinstalled', () => {
  deferredInstall = null;
  paintInstall();
  toast('GAME VAULT INSTALLED', 2600);
});
window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', paintInstall);
els.installBtn?.addEventListener('click', () => { installApp(); });
els.installStart?.addEventListener('click', () => { installApp(); });

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) { paintInstall(); return; }
  if (!import.meta.env.PROD) { paintInstall(); return; }
  navigator.serviceWorker.register('./sw.js').then(() => paintInstall()).catch((err) => {
    console.warn('Service worker registration failed', err);
    paintInstall();
  });
}

registerServiceWorker();
setTimeout(() => { installChecking = false; paintInstall(); }, 2500);
installChecking = true;
paintInstall();

// ---------------- Select / build panel ----------------
function paintTabs() {
  if (!els.tabs) return;
  const ty = state.isTycoon();
  els.tabs.querySelectorAll('.sel-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === activeTab);
    const base = TAB_LABELS[b.dataset.tab] || b.textContent;
    if (!ty || b.dataset.tab === 'medical') { b.textContent = base; return; }
    const v = VAULT_BY_ID[TAB_VAULT[b.dataset.tab]];
    if (!v) { b.textContent = base; return; }
    if (state.vaultOwned(v.id)) {
      const owned = v.games.filter((id) => state.isOpen(id)).length;
      b.innerHTML = `${base}<span class="tab-lock">${owned}/${v.games.length} OPEN</span>`;
    } else if (state.vaultStatus(v.id) === 'available') {
      b.innerHTML = `${base}<span class="tab-lock">FOR SALE ${formatMoney(v.vaultPrice)}</span>`;
    } else {
      b.innerHTML = `${base}<span class="tab-lock">LOCKED</span>`;
    }
  });
  const meta = TAB_META[activeTab] || TAB_META.vault;
  els.selKicker.textContent = meta.kicker;
  els.selTitle.textContent = meta.title;
}

function setTab(tab) {
  activeTab = tab;
  selectHighlight = null;
  paintTabs();
  syncAll();
  els.select.querySelector('.select-card')?.scrollTo({ top: 0, behavior: 'smooth' });
}

function statLine(id) {
  const st = state.getSave().stats[id] || { wins: 0, losses: 0, bestStreak: 0, earned: 0 };
  return `W ${st.wins} · L ${st.losses} · BEST STREAK ${st.bestStreak} · EARNED ${formatMoney(st.earned)}`;
}

function exp2DailyHtml() {
  const daily = state.getDaily();
  const sum = state.exp2Summary();
  const rows = daily.games.map((g) => `<div class="exp2-daily ${g.done ? 'done' : ''}">
      <b>${g.name}</b>
      <small>${g.difficulty.toUpperCase()} OR HARDER · ${g.done ? 'DONE' : 'OPEN'}</small>
      <button type="button" class="btn-outline gold small" data-daily="${g.id}" ${g.done ? 'disabled' : ''}>${g.done ? 'DONE' : 'PLAY'}</button>
    </div>`).join('');
  return `<div class="exp2-box daily">
    <h3>DAILY CHALLENGE · ${daily.date}</h3>
    <div class="exp2-daily-list">${rows}</div>
    <div class="exp2-reward">${daily.rewarded ? `REWARD PAID · +${formatMoney(daily.reward)}` : `CLEAR ALL 3 · +${formatMoney(daily.reward)}`} · DAILY SETS COMPLETED ${sum.dailyCompleted}</div>
  </div>`;
}

function exp2RecordsHtml() {
  const save = state.getSave();
  const exp2 = save.exp2;
  const sum = state.exp2Summary();
  const ach = EXP2_ACHIEVEMENTS.map((a) => `<span class="exp2-achtag ${exp2.achievements.includes(a.id) ? 'got' : ''}" title="${a.desc}">${a.name}</span>`).join('');
  return `<div class="exp2-box">
    <h3>MIND & MONEY RECORDS</h3>
    <div class="exp2-sum">
      <span>MIND WINS <b>${sum.mindWins}</b></span>
      <span>MONEY WINS <b>${sum.moneyWins}</b></span>
      <span>TOURNAMENT WINS <b>${sum.tourneyWins}</b></span>
      <span>HOUSE WINS <b>${sum.houseWins}</b></span>
      <span>PERSONAL BESTS <b>${sum.bestCount}</b></span>
    </div>
    <div class="exp2-ach">${ach}</div>
  </div>`;
}

function exp2PickerHtml(tab, exp2) {
  if (tab === 'mind' || tab === 'money') {
    const isMind = tab === 'mind';
    const list = isMind ? TABLES : COIN_DESIGNS;
    const ownedList = isMind ? exp2.tables : exp2.coinDesigns;
    const current = isMind ? exp2.table : exp2.coinDesign;
    const attr = isMind ? 'data-pick-table' : 'data-pick-coin';
    const title = isMind ? 'GAME TABLES' : 'COIN DESIGNS';
    const items = list.map((it) => {
      const owned = ownedList.includes(it.id);
      const active = current === it.id;
      return `<button type="button" class="exp2-pick ${owned ? 'owned' : 'locked'} ${active ? 'active' : ''}" ${attr}="${it.id}" ${owned ? '' : 'disabled'}>
        <b>${it.name}</b><small>${owned ? (active ? 'IN USE' : it.desc) : 'LOCKED · ' + it.hint}</small>
      </button>`;
    }).join('');
    return `<div class="exp2-box"><h3>${title}</h3><div class="exp2-picks">${items}</div></div>`;
  }
  const save = state.getSave();
  const rows = TOURNEY_ORDER.map((id) => `<span>${GAME_INFO[id].name} · POOL <b>${formatMoney(state.tournamentPool(id))}</b> · WINS <b>${save.stats[id]?.wins || 0}</b></span>`).join('');
  return `<div class="exp2-box">
    <h3>EVENT LEDGER</h3>
    <div class="exp2-sum">${rows}</div>
    <p class="exp2-small">Free entry to every event. A win takes the pool and resets it to the seed. THE HOUSE forces INSANE on a random Mind or Money room and pays 8× the room payout + ${formatMoney(4000)}.</p>
  </div>`;
}

function buildExp2Header(tab) {
  const save = state.getSave();
  const wrap = document.createElement('div');
  wrap.className = 'exp2-head';
  wrap.innerHTML = `<div class="exp2-head-grid">${exp2DailyHtml()}${exp2RecordsHtml()}${exp2PickerHtml(tab, save.exp2)}</div>`;
  wrap.querySelectorAll('[data-daily]').forEach((b) => b.addEventListener('click', () => {
    audio.sfx.click(); closeSelect(); openGame(b.dataset.daily);
  }));
  wrap.querySelectorAll('[data-pick-coin]').forEach((b) => b.addEventListener('click', () => {
    audio.sfx.click();
    if (state.selectCoinDesign(b.dataset.pickCoin)) { syncAll(); toast(`${COIN_DESIGNS.find((c) => c.id === b.dataset.pickCoin)?.name} COIN DESIGN SELECTED.`, 2000); }
  }));
  wrap.querySelectorAll('[data-pick-table]').forEach((b) => b.addEventListener('click', () => {
    audio.sfx.click();
    if (state.selectTable(b.dataset.pickTable)) { syncAll(); toast(`${TABLES.find((c) => c.id === b.dataset.pickTable)?.name} TABLE SELECTED.`, 2000); }
  }));
  return wrap;
}

function buildTycoonVaultPanel(vaultId) {
  const v = VAULT_BY_ID[vaultId];
  const save = state.getSave();
  const owned = state.vaultOwned(vaultId);
  const status = state.vaultStatus(vaultId);
  const ownedGames = v.games.filter((id) => state.isOpen(id)).length;
  const wrap = document.createElement('div');
  wrap.className = `tycoon-vault${owned ? '' : ' locked'}`;
  let right = '';
  if (owned) {
    right = `<span class="tv-progress">VAULT OWNED · ${ownedGames}/${v.games.length} GAMES OPEN</span>`;
  } else if (status === 'available') {
    right = `<button type="button" class="btn-primary" data-buy-vault="${v.id}">BUY VAULT — ${formatMoney(v.vaultPrice)}</button>
      <span class="tv-progress">${v.games.length} GAMES · ${GAME_INFO[v.starter].name} OPENS FIRST</span>`;
  } else {
    const idx = VAULTS.findIndex((x) => x.id === v.id);
    const prev = VAULTS[Math.max(0, idx - 1)];
    right = `<button type="button" class="btn-outline" disabled>VAULT LOCKED</button>
      <span class="tv-progress">BUY EVERY GAME IN ${prev.name} FIRST</span>`;
  }
  wrap.innerHTML = `
    <div>
      <div class="tv-kicker">TYCOON VAULT</div>
      <h3>${v.name}${owned ? ' · OWNED' : ''}</h3>
      <p>${v.desc}</p>
    </div>
    <div class="tv-right">
      <div class="tv-progress">${ownedGames}/${v.games.length} GAMES OWNED · CASH ${formatMoney(save.money)}</div>
      ${right}
    </div>`;
  const buy = wrap.querySelector('[data-buy-vault]');
  if (buy) buy.addEventListener('click', () => {
    audio.sfx.click();
    const res = state.buyVault(v.id);
    if (res.ok) {
      audio.sfx.build();
      flashScreen(150);
      toast(`${v.name} BOUGHT! ${GAME_INFO[res.starter].name} IS NOW OPEN.`, 3000);
      syncAll();
    } else if (res.reason === 'cash') {
      toast(`NEED ${formatMoney(res.need)} MORE TO BUY ${v.name}.`, 2800);
    } else {
      toast(`BUY EVERY GAME IN THE PREVIOUS VAULT FIRST.`, 2800);
    }
  });
  return wrap;
}

function renderTycoonVaultOnly(vaultId) {
  els.cols.classList.remove('hidden');
  els.cards.innerHTML = '';
  els.cards.appendChild(buildTycoonVaultPanel(vaultId));
}

function renderCards() {
  if (!els.cards) return;
  const ty = state.isTycoon();
  if (activeTab === 'vip') {
    if (ty && !state.vaultOwned('vip')) { renderTycoonVaultOnly('vip'); return; }
    renderVipPanel();
    return;
  }
  if (activeTab === 'medical') { renderMedicalPanel(); return; }
  els.cols.classList.remove('hidden');
  const save = state.getSave();
  const isExp2Tab = ['mind', 'money', 'events'].includes(activeTab);
  const ids = activeTab === 'mind' ? MIND_ORDER : activeTab === 'money' ? MONEY_ORDER
    : activeTab === 'events' ? [...TOURNEY_ORDER, HOUSE_ID]
    : activeTab === 'expansion' ? EXPANSION_ORDER : ORDER;
  els.cards.innerHTML = '';
  if (ty) els.cards.appendChild(buildTycoonVaultPanel(TAB_VAULT[activeTab]));
  else if (isExp2Tab) els.cards.appendChild(buildExp2Header(activeTab));
  for (const id of ids) {
    const info = GAME_INFO[id];
    const card = document.createElement('div');
    card.className = `gcard${selectHighlight === id ? ' highlight' : ''}`;
    card.style.borderColor = selectHighlight === id ? 'rgba(217,165,76,.85)' : '';
    card.style.boxShadow = selectHighlight === id ? '0 0 0 2px rgba(217,165,76,.55), 0 12px 30px rgba(0,0,0,.45)' : '';
    card.dataset.game = id;
    const g = gamblerFor(id);
    const isExpansion = EXPANSION_ORDER.includes(id);
    const isExp2 = EXP2_ORDER.includes(id);
    const isTourney = TOURNEY_ORDER.includes(id);
    const isHouse = id === HOUSE_ID;
    const best = isExp2 ? state.getBest(id) : null;
    let tag;
    if (isHouse) tag = 'MYSTERY · 16TH GAME · MASSIVE JACKPOT';
    else if (isTourney) tag = `TOURNAMENT · FREE ENTRY · POOL ${formatMoney(state.tournamentPool(id))}`;
    else if (isExp2) tag = `${MIND_ORDER.includes(id) ? 'MIND ROOM' : 'MONEY ROOM'} · ${g.short} · FREE TO PLAY`;
    else if (isExpansion) tag = `FREE TO PLAY · UNDERGROUND ROOM · ${g.short}`;
    else tag = 'FREE TO PLAY · OPTIONAL WAGER';
    if (ty) {
      const vaultId = GAME_TO_VAULT[id];
      if (state.isOpen(id)) tag = 'TYCOON · OWNED · PLAY FREE';
      else if (state.vaultOwned(vaultId)) tag = `TYCOON · FOR SALE · ${formatMoney(state.gamePriceOf(id))}`;
      else tag = `TYCOON · ${VAULT_BY_ID[vaultId]?.name || 'VAULT'} LOCKED`;
    }
    let req;
    if (isExp2) req = `${info.earn}${best ? ` · BEST ${best.score} (${String(best.difficulty).toUpperCase()})` : ' · NO RECORD YET'}${isHouse ? ' · FORCED INSANE · RANDOM ROOM' : ''}`;
    else req = `${info.earn} · OPTIONAL WAGER`;
    if (isExp2) card.classList.add('exp2-card');
    card.innerHTML = `
      <div class="g-tag">${tag}</div>
      <h3>${info.name}</h3>
      <p>${info.desc}</p>
      <div class="g-req">${req}</div>
      <div class="g-stat">${statLine(id)}${isTourney ? ` · POOL ${formatMoney(state.tournamentPool(id))}` : ''}${isHouse ? ` · HOUSE WINS ${save.exp2.houseWins || 0}` : ''}</div>
      <div class="g-actions"></div>
    `;
    const actions = card.querySelector('.g-actions');
    if (ty && !state.isOpen(id)) {
      const vaultId = GAME_TO_VAULT[id];
      const v = VAULT_BY_ID[vaultId];
      const vOwned = state.vaultOwned(vaultId);
      card.classList.add('ty-locked');
      const buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'btn-primary ty-buy';
      if (vOwned) {
        const price = state.gamePriceOf(id);
        buy.textContent = `BUY — ${formatMoney(price)}`;
        buy.dataset.action = 'buy-game';
        buy.dataset.game = id;
        buy.addEventListener('click', () => {
          audio.sfx.click();
          const res = state.buyGame(id);
          if (res.ok) {
            audio.sfx.build();
            flashScreen(140);
            toast(`${info.name} UNLOCKED!`, 2400);
            syncAll();
          } else if (res.reason === 'cash') {
            toast(`NEED ${formatMoney(res.need)} MORE TO BUY ${info.name}.`, 2600);
          } else {
            toast('THIS GAME IS STILL LOCKED.', 2000);
          }
        });
      } else {
        buy.textContent = `LOCKED · ${v?.name || 'VAULT'}`;
        buy.disabled = true;
      }
      actions.appendChild(buy);
    } else {
      const play = document.createElement('button');
      play.type = 'button';
      play.className = 'btn-primary';
      play.textContent = isHouse ? 'ENTER THE HOUSE' : 'PLAY';
      play.dataset.action = 'play';
      play.dataset.game = id;
      play.addEventListener('click', () => { audio.sfx.click(); closeSelect(); openGame(id); });
      actions.appendChild(play);
    }
    if (id === 'chess') {
      actions.appendChild(helpBtn('How chess pays: win +$150, draw +$20. No consequence at this table. Add an optional wager before you start.'));
    } else if (isHouse) {
      actions.appendChild(helpBtn('THE HOUSE picks a random Mind or Money room, forces INSANE difficulty and pays 8× the room payout + $4,000. Free to enter. Add an optional wager before the doors open.'));
    } else if (isTourney) {
      actions.appendChild(helpBtn(info.desc + ` Free entry. Optional wager at the table. Current pool: ${formatMoney(state.tournamentPool(id))}.`));
    } else {
      actions.appendChild(helpBtn(info.desc + ' Win payout: ' + formatMoney(info.payout) + ' (scaled by difficulty). Free to play. Add an optional wager before you start. The gambler remembers you after the match.'));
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

// ---------------- VIP panel ----------------
function renderVipPanel() {
  els.cols.classList.add('hidden');
  const save = state.getSave();
  const wins = totalWins();
  const board = topWinners(8);
  const legends = GAMBLERS.filter((g) => g.difficulty === 'legendary' || ['rook', 'hex', 'viper'].includes(g.id));
  const cosHtml = COSMETICS.map((c) => {
    const owned = save.vip.cosmetics.includes(c.id);
    const equipped = save.vip.equipped === c.id;
    return `<div class="vip-cos ${owned ? 'owned' : 'locked'}">
      <div class="vip-cos-name">${c.name}</div>
      <div class="vip-cos-desc">${c.desc}</div>
      <div class="vip-cos-req">${owned ? (equipped ? 'EQUIPPED' : 'IN YOUR WARDROBE') : 'LOCKED · ' + c.hint.toUpperCase()}</div>
      ${owned ? `<button type="button" class="btn-outline gold" data-cos="${c.id}" ${equipped ? 'disabled' : ''}>${equipped ? 'EQUIPPED' : 'EQUIP'}</button>` : `<button type="button" class="btn-outline" disabled>LOCKED</button>`}
    </div>`;
  }).join('');
  const boardHtml = board.length
    ? board.map((r, i) => `<div class="leader-row"><span>${i + 1}. ${r.vip ? '♛ ' : ''}${r.name} · ${r.wins} win${r.wins > 1 ? 's' : ''} · best streak ${r.best}</span><span>${formatMoney(r.earned)}</span></div>`).join('')
    : '<div class="leader-empty">No VIP winners yet. The velvet rope is still closed.</div>';
  els.cards.innerHTML = `
    <div class="vip-panel">
      <div class="vip-hero open">
        <div class="vip-hero-left">
          <div class="kicker">OPEN TO ALL · LEGENDARY CIRCUIT</div>
          <h3>WELCOME TO THE VIP LOUNGE</h3>
          <p>Every game is free to play. Sit at the private championship table against Madame Vey and add an optional wager before the first round. Legendary opponents, rare cosmetics, a VIP leaderboard and the multi-game championship are open to you.</p>
          <div class="vip-progress"><i style="width:${Math.min(100, (wins / VIP_WINS_REQUIRED) * 100)}%"></i></div>
          <div class="vip-hero-actions">
            <button type="button" class="btn-primary" id="vip-play">ENTER VIP CHAMPIONSHIP · +$1,000</button>
            <span class="vip-tag">FREE PLAY · LEGENDARY AI · PRIVATE TABLE · 3 ROUNDS · ONE LOSS ENDS THE RUN</span>
          </div>
        </div>
        <div class="vip-crest-big">♛</div>
      </div>
      <div class="vip-grid">
        <div class="panel-box">
          <h3>LEGENDARY OPPONENTS</h3>
          <div class="vip-legends">${legends.map((g) => `<div class="vip-legend" style="--g:${g.color};--ga:${g.accent}"><span class="vip-legend-glyph">${g.glyph}</span><div><b>${g.name}</b><small>${g.style} · ${g.difficulty.toUpperCase()}</small></div></div>`).join('')}</div>
          <p class="vip-small">Private tournaments and hidden challenge rooms unlock with your VIP pass. The championship is the hidden room behind the red rope.</p>
        </div>
        <div class="panel-box">
          <h3>VIP LEADERBOARD</h3>
          <div class="leader-list">${boardHtml}</div>
          <div class="vip-small">Multi-game championship titles: ${save.vip.championships || 0} · Distinct games won: ${winsDistinctGames()} / ${ALL_GAMES.length} · Best streak: ${bestStreakAny()}</div>
        </div>
        <div class="panel-box vip-cos-box">
          <h3>RARE COSMETIC REWARDS</h3>
          <div class="vip-cos-grid">${cosHtml}</div>
        </div>
      </div>
    </div>
  `;
  const play = els.cards.querySelector('#vip-play');
  if (play) play.addEventListener('click', () => {
    audio.sfx.click(); closeSelect(); openGame('vipchampionship');
  });
  els.cards.querySelectorAll('[data-cos]').forEach((b) => b.addEventListener('click', () => {
    audio.sfx.click();
    state.equipCosmetic(b.dataset.cos);
    syncAll();
    toast(`${COSMETICS.find((c) => c.id === b.dataset.cos)?.name || 'COSMETIC'} EQUIPPED.`, 2000);
  }));
}

// ---------------- Medical bay panel ----------------
function renderMedicalPanel() {
  els.cols.classList.add('hidden');
  const save = state.getSave();
  const rows = consequences.summary();
  const cost = consequences.healCost();
  const fx = consequences.effects();
  const clean = rows.length === 0;
  const canHeal = !clean && save.money >= cost;
  const injuriesHtml = clean
    ? '<div class="med-clean">NO INJURIES. STEADY HANDS. FULL HEALTH.</div>'
    : rows.map((r) => `<div class="med-row" style="--c:${r.color}"><span class="med-ico">${r.icon}</span><div><b>${r.label}${r.count > 1 ? ' ×' + r.count : ''}</b><small>${r.effect}${r.id === 'health' ? ` · ${save.health} / ${save.maxHealth} health` : ''}</small><p>${r.detail}</p></div></div>`).join('');
  els.cards.innerHTML = `
    <div class="med-panel">
      <div class="med-left">
        <div class="kicker">MEDICAL BAY · RECOVERY ROOM</div>
        <h3>${clean ? 'FIT FOR THE FLOOR' : 'TREAT YOUR CONSEQUENCES'}</h3>
        <p>Every room shares one injury engine. Hand injuries slow timed inputs. Arm injuries reduce stability. Leg injuries slow your walk. Head injuries blur your vision. Health loss lowers your survival capacity.</p>
        <div class="med-health">
          <div class="xlabel">HEALTH <b>${save.health} / ${save.maxHealth}</b></div>
          <div class="xhp big"><i style="width:${Math.max(0, (save.health / save.maxHealth) * 100)}%"></i></div>
        </div>
        <div class="med-fx">
          <span>INTERACTION ${Math.round(fx.timeFactor * 100)}%</span>
          <span>AIM ${Math.round(fx.aimFactor * 100)}%</span>
          <span>MOVE ${Math.round(fx.moveFactor * 100)}%</span>
        </div>
        <div class="med-actions">
          <button type="button" class="btn-primary big" id="med-heal" ${canHeal ? '' : 'disabled'}>${clean ? 'NO TREATMENT NEEDED' : canHeal ? `TREAT ALL INJURIES — ${formatMoney(cost)}` : `NEED ${formatMoney(Math.max(0, cost - save.money))} MORE`}</button>
          <button type="button" class="btn-outline" id="med-exp">GO TO UNDERGROUND GAMES</button>
          <button type="button" class="btn-outline" id="med-rest">REST IN RECOVERY WARD — $10 (+15 HEALTH)</button>
        </div>
        <div class="vip-small">The medical bay restores all injuries, full health and all five fingers. Cost: ${formatMoney(cost)}.</div>
      </div>
      <div class="med-right">
        <div class="xlabel">CURRENT CONDITION</div>
        ${injuriesHtml}
      </div>
    </div>
  `;
  const heal = els.cards.querySelector('#med-heal');
  if (heal) heal.addEventListener('click', () => {
    if (heal.disabled) return;
    if (consequences.healInMedicalBay()) {
      audio.sfx.win();
      flashScreen(150);
      syncAll();
      renderMedicalPanel();
      toast('TREATMENT COMPLETE — INJURIES HEALED, HEALTH RESTORED.', 2600);
    } else {
      toast('NOT ENOUGH CASH FOR TREATMENT.', 2000);
    }
  });
  const exp = els.cards.querySelector('#med-exp');
  if (exp) exp.addEventListener('click', () => { audio.sfx.click(); setTab('expansion'); });
  const rest = els.cards.querySelector('#med-rest');
  if (rest) rest.addEventListener('click', () => {
    audio.sfx.click();
    const res = living.interact('medical', 'rest');
    toast(res.text, 2600);
    if (res.ok) { syncAll(); renderMedicalPanel(); }
  });
}

function renderLeaderboard() {
  const rows = topWinners(5);
  if (!rows.length) {
    els.leaderboard.innerHTML = '<div class="leader-empty">No winners yet. Sit at the chess table and take the house\'s cash.</div>';
    return;
  }
  els.leaderboard.innerHTML = rows
    .map((r, i) => `<div class="leader-row"><span>${i + 1}. ${r.vip ? '♛ ' : ''}${r.name} · ${r.wins} win${r.wins > 1 ? 's' : ''} · best streak ${r.best}</span><span>${formatMoney(r.earned)}</span></div>`)
    .join('');
}

function renderCareer() {
  const save = state.getSave();
  const all = ALL_GAMES.map((id) => save.stats[id] || { played: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, earned: 0 });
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
    <div class="career-cell">ROOMS OPEN<b>3 / 3</b></div>
    <div class="career-cell">INJURIES<b>${consequences.injuryCount()}</b></div>
    <div class="career-cell">HEALTH<b>${save.health} / ${save.maxHealth}</b></div>
  `;
}

function openSelect(highlightId = null, tab = null) {
  if (tab) activeTab = tab;
  selectHighlight = highlightId;
  paintTabs();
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
  hub?.standUp?.();
  syncInspect();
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

function tycoonVaultText(vaultId, normalText) {
  if (!state.isTycoon()) return normalText;
  const v = VAULT_BY_ID[vaultId];
  const status = state.vaultStatus(vaultId);
  if (status === 'owned') {
    const owned = v.games.filter((id) => state.isOpen(id)).length;
    return `${v.name} — ${owned}/${v.games.length} games open. Buy the rest inside.`;
  }
  if (status === 'available') return `${v.name} — FOR SALE ${formatMoney(v.vaultPrice)}. Buy the vault to open ${GAME_INFO[v.starter].name}.`;
  return `${v.name} — LOCKED. Buy every game in the previous vault first.`;
}

function tycoonStationLocked(id) {
  if (!state.isTycoon()) return false;
  if (!['chess', 'blackjack', 'sniper'].includes(id) || state.isOpen(id)) return false;
  const v = VAULT_BY_ID[GAME_TO_VAULT[id]];
  hub.standUp?.();
  openSelect(id, 'vault');
  if (!state.vaultOwned(v.id)) toast(`${GAME_INFO[id].name} — LOCKED IN ${v.name}. BUY THE VAULT FIRST.`, 2800);
  else toast(`${GAME_INFO[id].name} — LOCKED. BUY ${formatMoney(state.gamePriceOf(id))} IN GAMES.`, 2800);
  return true;
}

function onStation(id) {
  if (!entered) return;
  if (living.ROOM_IDS.includes(id)) living.visitStation(id);
  if (id === 'bar' || id === 'surveillance' || id === 'owner' || id === 'maintenance') {
    els.select.classList.add('hidden');
    livingUI.open(id);
    if (id === 'owner' && !living.ownerUnlocked()) toast("OWNER'S OFFICE — LOCKED. FIND MORE CLUES AT THE BAR OR SURVEILLANCE.", 2800);
    else if (id === 'maintenance' && !living.ensure().story.flags.basementUnlocked) toast('MAINTENANCE — SEALED. A BRASS KEY IS NEEDED.', 2600);
    else toast(`${living.ROOM_META[id].name} — ${living.ROOM_META[id].room}.`, 2400);
    return;
  }
  if (id === 'expansion') { openSelect(null, 'expansion'); toast(tycoonVaultText('underground', 'UNDERGROUND WING — 14 free rooms. Pick a door. Wagers are optional.'), 3200); return; }
  if (id === 'medical') { openSelect(null, 'medical'); return; }
  if (id === 'mind') { openSelect(null, 'mind'); toast(tycoonVaultText('mind', 'THE MIND ROOM — 15 free puzzle tables, four difficulties and personal bests.'), 3200); return; }
  if (id === 'money') { openSelect(null, 'money'); toast(tycoonVaultText('money', 'THE MONEY ROOM — 15 free coin tables. Win to unlock rare coin designs.'), 3200); return; }
  if (id === 'events') { openSelect(null, 'events'); toast(tycoonVaultText('events', 'TOURNAMENT FLOOR — free entry. Optional wager. THE HOUSE waits behind the last door.'), 3200); return; }
  if (id === 'vip') {
    openSelect(null, 'vip');
    toast(tycoonVaultText('vip', 'VIP LOUNGE OPEN — the championship is free to play.'), 3200);
    return;
  }
  if (tycoonStationLocked(id)) return;
  closeSelect();
  openGame(id);
}

$('btn-living')?.addEventListener('click', () => {
  audio.sfx.click();
  if (inGame) return;
  els.select.classList.add('hidden');
  hub.standUp?.();
  livingUI.open('overview');
});
$('btn-games').addEventListener('click', () => { audio.sfx.click(); openSelect(); });
$('btn-inspect')?.addEventListener('click', () => {
  audio.sfx.click();
  if (inGame) return;
  hub.toggleInspect?.();
  syncInspect();
  toast(hub.isInspecting?.() ? 'INSPECTION MODE — CHECK YOUR INJURIES AND CLOTHES. PRESS V OR INSPECT TO RETURN.' : 'FIRST-PERSON VIEW RESTORED.', 2200);
});
$('btn-vault').addEventListener('click', () => { audio.unlock(); hub.toggleVault(); });
$('btn-sound').addEventListener('click', () => {
  audio.unlock();
  audio.setMuted(!audio.isMuted());
  state.setMuted(audio.isMuted());
  syncSound();
  audio.sfx.click();
});
$('btn-sel-close').addEventListener('click', () => { audio.sfx.click(); closeSelect(); });
els.tabs.addEventListener('click', (e) => {
  const b = e.target.closest('.sel-tab');
  if (!b) return;
  audio.sfx.click();
  setTab(b.dataset.tab);
});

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
  activeTab = 'vault';
  closeSelect();
  livingUI.close?.();
  hub.refreshLiving?.();
  hub.refreshWorld?.();
  syncAll();
  renderStartSave();
  toast(state.isTycoon() ? 'TYCOON RESET — YOU START AGAIN WITH POKER AND $0.' : 'PROGRESS RESET — YOU START AGAIN WITH $50. ALL GAMES FREE.', 2400);
});

// ---------------- Game overlay + optional wager ----------------
function wagerOptions() {
  const money = state.getSave().money;
  const opts = [0, 5, 10, 25, 50, 100, 250].filter((v) => v === 0 || v <= money);
  if (money > 0 && !opts.includes(money)) opts.push(money);
  return opts;
}

function renderWagerScreen(id) {
  const money = state.getSave().money;
  const info = GAME_INFO[id];
  const opts = wagerOptions();
  let selected = 0;
  els.stage.innerHTML = `
    <div class="wager-screen">
      <div class="wager-card">
        <div class="kicker">${info.name} · FREE PLAY</div>
        <h2>PLACE A WAGER?</h2>
        <p>Every game is free to play. Add an optional wager before you sit down.</p>
        <div class="wager-balance"><span>YOUR CASH</span><b id="wager-cash">${formatMoney(money)}</b></div>
        <div class="wager-opts" id="wager-opts">
          ${opts.map((v) => `<button type="button" class="wager-opt${v === 0 ? ' active' : ''}" data-wager="${v}"><b>${v === 0 ? 'FREE PLAY' : formatMoney(v)}</b><small>${v === 0 ? 'no stake' : `win +${formatMoney(v)}`}</small></button>`).join('')}
        </div>
        <div class="wager-info" id="wager-info">Free entry. Keep the full prize. You can still add a wager.</div>
        <div class="wager-actions">
          <button type="button" class="btn-primary big" id="wager-start">PLAY FREE</button>
          <button type="button" class="btn-outline" id="wager-cancel">BACK TO VAULT</button>
        </div>
        <div class="xdisclaimer">Fictional, stylized consequences. No real harm.</div>
      </div>
    </div>`;
  const infoEl = $('wager-info');
  const startBtn = $('wager-start');
  const paint = () => {
    els.stage.querySelectorAll('.wager-opt').forEach((b) => b.classList.toggle('active', Number(b.dataset.wager) === selected));
    if (selected === 0) {
      infoEl.textContent = 'Free entry. Keep the full prize. Add a wager any time.';
      startBtn.textContent = 'PLAY FREE';
    } else {
      infoEl.textContent = `Wager ${formatMoney(selected)}: win and get your stake back plus ${formatMoney(selected)} extra. Lose and the stake is gone.`;
      startBtn.textContent = `PLAY — WAGER ${formatMoney(selected)}`;
    }
  };
  els.stage.querySelectorAll('.wager-opt').forEach((b) => b.addEventListener('click', () => {
    audio.sfx.click();
    selected = Number(b.dataset.wager) || 0;
    paint();
  }));
  startBtn.addEventListener('click', () => {
    audio.sfx.click();
    launchGame(id, selected);
  });
  $('wager-cancel').addEventListener('click', () => exitGame());
  paint();
}

// After a result, put the same stake back on the table for a possible replay.
// The unspent stake is always refunded when the player leaves the table.
function rearmWager() {
  if (wager.stake > 0 && state.getSave().money >= wager.stake) {
    state.addMoney(-wager.stake, 'Wager placed');
    wager.armed = true;
  } else {
    wager = { stake: 0, armed: false };
  }
}

function launchGame(id, stake) {
  if (stake > 0) {
    if (state.getSave().money < stake) { toast('NOT ENOUGH CASH FOR THAT WAGER.', 2200); return; }
    state.addMoney(-stake, `Wager: ${GAME_INFO[id]?.name || id}`);
    wager = { stake, armed: true };
  } else {
    wager = { stake: 0, armed: false };
  }
  currentGame = id;
  entered = true;
  hub.leave();
  cleanupRoomStage(els.stage);
  els.labels.classList.add('hidden');
  els.select.classList.add('hidden');
  els.overlay.classList.remove('hidden');
  els.gameTitle.textContent = GAME_INFO[id].title;
  els.stage.innerHTML = '';
  syncGameArms();
  syncAll();
  const ctx = {
    audio,
    toast,
    consequences,
    addMoney(amount, reason = '') {
      state.addMoney(amount, reason);
      syncWallet();
      if (amount > 0) toast(`+${formatMoney(amount)}${reason ? ' · ' + reason : ''}`);
      syncAll();
    },
    mountModule(id, c) {
      if (!MODULES[id]) return () => {};
      return MODULES[id](els.stage, c);
    },
    record(game, win, amount = 0) {
      let profit = 0;
      if (win === null) {
        state.recordResult(game, null, 0);
        if (amount > 0) state.addMoney(amount, `${GAME_INFO[game]?.name || game} — draw`);
        if (wager.armed && wager.stake > 0) {
          state.addMoney(wager.stake, 'Wager returned');
          wager.armed = false;
          rearmWager();
        }
        profit = amount;
      } else {
        const stakePlayed = wager.armed ? wager.stake : 0;
        state.recordResult(game, win, amount);
        world.recordHistory(game, win, { amount });
        try {
          living.onPlayerMatch(game, win, { amount, wager: stakePlayed, gamblerId: gamblerFor(game)?.id || '' }, state.getSave());
        } catch (err) { console.warn('living match record failed', err); }
        hub.reactAt?.(world.stationForGame(game), win ? 0.4 : 1.6);
        if (wager.armed && wager.stake > 0) {
          const stake = wager.stake;
          wager.armed = false;
          if (win) {
            state.addMoney(stake * 2, 'Wager returned + won');
            profit = amount + stake;
          }
          rearmWager();
        } else if (win) {
          profit = amount;
        }
      }
      state.checkAutoCosmetics();
      syncWallet();
      hub.refreshBoard(topWinners(5));
      syncAll();
      if (profit > 0) toast(`+${formatMoney(profit)} EARNED`);
    },
    exit() {
      exitGame();
    },
  };
  try {
    currentCleanup = MODULES[id](els.stage, ctx);
    if (['chess', 'poker', 'blackjack'].includes(id)) attachRoomStage(els.stage, id);
  } catch (err) {
    console.error('Game failed to start', err);
    els.stage.innerHTML = `<div class="mg"><div class="result-card lose"><h2>TABLE ERROR</h2><p>${String(err && err.message ? err.message : err)}</p><div class="mg-actions"><button class="btn-primary" id="err-back">BACK TO VAULT</button></div></div></div>`;
    $('err-back').onclick = () => exitGame();
  }
}

function openGame(id) {
  if (!state.isOpen(id)) {
    if (state.isTycoon() && GAME_INFO[id]) toast(`${GAME_INFO[id].name} IS LOCKED. BUY IT IN GAMES.`, 2400);
    return;
  }
  if (inGame) return;
  audio.unlock();
  inGame = true;
  currentGame = id;
  currentCleanup = null;
  entered = true;
  hub.leave();
  els.labels.classList.add('hidden');
  els.select.classList.add('hidden');
  els.overlay.classList.remove('hidden');
  els.gameTitle.textContent = GAME_INFO[id].title;
  els.stage.innerHTML = '';
  wager = { stake: 0, armed: false };
  syncWallet();
  syncGameArms();
  renderWagerScreen(id);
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
  const refund = wager.armed && wager.stake > 0 ? wager.stake : 0;
  wager = { stake: 0, armed: false };
  if (refund > 0) {
    state.addMoney(refund, 'Wager returned');
    toast(`WAGER RETURNED · ${formatMoney(refund)}`, 1800);
  }
  cleanupRoomStage(els.stage);
  els.overlay.classList.add('hidden');
  els.stage.innerHTML = '';
  els.labels.classList.remove('hidden');
  hub.enter();
  hub.refreshLiving?.();
  hub.refreshLiving?.();
  hub.refreshImmersion?.();
  syncInspect();
  syncAll();
}

$('btn-game-back').addEventListener('click', () => exitGame());

// The house keeps moving while the player is in the hub.
let lastLivingEventId = '';
setInterval(() => {
  if (!entered) return;
  try {
    const res = living.liveTick(Date.now());
    for (const n of living.drainNotifications()) toast(`${n.title}: ${n.text}`, 3800);
    if (res.event) {
      toast(`${res.event.title}: ${res.event.text}`, 4200);
      audio.sfx.heartbeat?.();
      flashScreen(90);
    }
    const evId = res.activeEvent?.id || '';
    if (evId !== lastLivingEventId) lastLivingEventId = evId;
    if (res.changed || res.activeEvent) hub?.refreshLiving?.();
    if (!inGame && livingUI.isOpen()) livingUI.update();
  } catch (err) { console.warn('living tick', err); }
}, 1500);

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
