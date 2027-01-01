// Shared helpers for the expansion rooms: room frame, dialogs, dice and small effects.

import * as state from './state.js';
import { effects, applyRandomConsequence, applyElimination, consequenceHtml, blurSeconds } from './consequences.js';
import { gamblerFor, gamblerBadgeHtml, memoryLine, recordMeeting } from './gamblers.js';
import { attachRoomStage } from './roomstage.js';
import { playConsequence } from './consequence-theater.js';

export { effects, consequenceHtml, state };

export function el(stage, id) {
  return stage.querySelector('#' + id);
}

// Build the visual shell of a room and return references to the main parts.
export function frame(stage, gameId, bodyHtml, opts = {}) {
  const info = state.GAME_INFO[gameId];
  const g = opts.gambler || gamblerFor(gameId);
  stage.innerHTML = `
    <div class="xgame x-${gameId} ${opts.cls || ''}">
      <div class="xroom-bg"></div>
      <div class="xroom-inner">
        <div class="xhead">
          <div>
            <div class="kicker">${opts.kicker || 'UNDERGROUND WING · EXPANSION ROOM'}</div>
            <h2 class="xtitle">${opts.heading || info.name}</h2>
          </div>
          <div class="xhead-right">
            <div class="xstatus" id="x-status">READY</div>
            ${opts.backButton ? `<button class="btn-outline" id="x-back" type="button">LEAVE ROOM</button>` : ''}
          </div>
        </div>
        ${opts.hideGambler ? '' : gamblerBadgeHtml(g, opts.badge || '')}
        <div class="xmemory" id="x-memory">${memoryLine(g.id, gameId)}</div>
        <div class="xbody">${bodyHtml}</div>
      </div>
      <div class="xoverlay hidden" id="x-overlay"></div>
    </div>
  `;
  attachRoomStage(stage, gameId);
  const overlay = el(stage, 'x-overlay');
  const rootEl = stage.querySelector('.xgame');
  const blurSec = blurSeconds();
  if (blurSec > 0 && rootEl) {
    rootEl.classList.add('xblurred');
    setTimeout(() => rootEl.classList.remove('xblurred'), blurSec * 1000);
  }
  return {
    root: stage.querySelector('.xgame'),
    overlay,
    gambler: g,
    statusEl: el(stage, 'x-status'),
    setStatus(text) { const s = el(stage, 'x-status'); if (s) s.textContent = text; },
    setMemory(text) { const m = el(stage, 'x-memory'); if (m) m.textContent = text; },
    showOverlay(html) { overlay.innerHTML = html; overlay.classList.remove('hidden'); },
    hideOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; },
  };
}

export function difficultyRow(diffs, activeId) {
  return `<div class="xdiff-row" id="x-diffs">${diffs.map((d) =>
    `<button type="button" class="xdiff ${d.id === activeId ? 'active' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}</div>`;
}

export function wireDifficulty(stage, diffs, initial, onChange) {
  let current = initial;
  const row = el(stage, 'x-diffs');
  if (!row) return { get: () => current };
  const paint = () => row.querySelectorAll('.xdiff').forEach((b) => b.classList.toggle('active', b.dataset.diff === current));
  row.addEventListener('click', (e) => {
    const b = e.target.closest('.xdiff');
    if (!b) return;
    current = b.dataset.diff;
    paint();
    onChange?.(current);
  });
  return { get: () => current };
}

// Intro overlay with rules, gambler memory and BEGIN button.
export function intro(stage, ui, { gameId, text, diffs, initialDiff, onDiff, onStart, startLabel = 'BEGIN', rules = '' }) {
  const g = ui.gambler;
  const mem = memoryLine(g.id, gameId);
  ui.showOverlay(`
    <div class="xcard">
      <div class="kicker">${state.GAME_INFO[gameId].name} · ROOM BRIEF</div>
      <h2>${g.name} IS WAITING</h2>
      <p class="xline">“${mem.replace(/^[^:]+:\s*/, '').replace(/^"|"$/g, '')}”</p>
      <p>${text}</p>
      ${rules ? `<div class="xrules">${rules}</div>` : ''}
      ${diffs ? `<div class="xlabel">CHOOSE DIFFICULTY</div>${difficultyRow(diffs, initialDiff)}` : ''}
      <div class="xcard-actions">
        <button type="button" class="btn-primary" id="x-start">${startLabel}</button>
        <button type="button" class="btn-outline" id="x-close">LEAVE ROOM</button>
      </div>
      <div class="xdisclaimer">Fictional, stylized consequences. No real harm.</div>
    </div>
  `);
  if (diffs) wireDifficulty(stage, diffs, initialDiff, onDiff);
  el(stage, 'x-start').onclick = () => { ui.hideOverlay(); onStart?.(); };
  el(stage, 'x-close').onclick = () => { ui.hideOverlay(); };
  return mem;
}

// Result overlay. Applies no consequence itself; pass `consequence` or `eliminated`.
// On a loss the in-world consequence sequence plays first, then the result card.
export async function result(stage, ui, { gameId, won, heading, text, payout = 0, consequence = null, eliminated = false, onAgain, extraHtml = '' }) {
  const g = ui.gambler;
  recordMeeting(g.id, won, gameId);
  if (!won) {
    ui.hideOverlay?.();
    await playConsequence(stage, gameId, consequence || { label: 'THE HOUSE COLLECTS' }, { eliminated });
  }
  ui.showOverlay(`
    <div class="xcard xresult ${won ? 'win' : 'lose'}">
      <div class="kicker">${won ? 'VICTORY' : 'DEFEAT'} · ${state.GAME_INFO[gameId].name}</div>
      <h2>${heading}</h2>
      <p>${text}</p>
      <div class="xpayout">${won ? `+${state.formatMoney(payout)} EARNED` : 'NO PAYOUT'}</div>
      ${extraHtml}
      ${consequence ? consequenceHtml(consequence) : ''}
      ${eliminated ? '<div class="xelim">ELIMINATED FROM THIS RUN — THE HOUSE KEEPS ITS CHAIRS WARM</div>' : ''}
      <div class="xcard-actions">
        <button type="button" class="btn-primary" id="x-again">${won ? 'PLAY AGAIN' : 'TRY AGAIN'}</button>
        <button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button>
      </div>
      <div class="xmem-note">${g.short} will remember this match.</div>
    </div>
  `);
  const again = el(stage, 'x-again');
  if (again) again.onclick = () => { ui.hideOverlay(); onAgain?.(); };
  const leave = el(stage, 'x-leave');
  if (leave) leave.onclick = () => {
    // top bar back button is owned by main.js; click it for one consistent exit path
    document.getElementById('btn-game-back')?.click();
  };
  if (eliminated) {
    const fl = document.getElementById('flash');
    if (fl) { fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 260); }
  }
}

// Apply the standard random consequence for a loss and return its display data.
export function loseConsequence(gameId, severity = 1) {
  return applyRandomConsequence(gameId, severity);
}

export function eliminationConsequence() {
  return applyElimination();
}

export function flashEl(node, cls = 'hit', ms = 400) {
  if (!node) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
  setTimeout(() => node.classList.remove(cls), ms);
}

export function shake(stage, ms = 320) {
  const root = stage.querySelector('.xgame');
  if (!root) return;
  root.classList.remove('xshake');
  void root.offsetWidth;
  root.classList.add('xshake');
  setTimeout(() => root.classList.remove('xshake'), ms);
}

export function diceHtml(value, cls = '') {
  const faces = { 1: ['c'], 2: ['tl', 'br'], 3: ['tl', 'c', 'br'], 4: ['tl', 'tr', 'bl', 'br'], 5: ['tl', 'tr', 'c', 'bl', 'br'], 6: ['tl', 'tr', 'ml', 'bl', 'br', 'mr'] };
  const pips = (faces[value] || faces[1]).map((p) => `<i class="pip ${p}"></i>`).join('');
  return `<div class="xdie ${cls}" data-v="${value}">${pips}</div>`;
}

export function weightedPick(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function hostLine(gameId, playerWon) {
  const g = gamblerFor(gameId);
  return playerWon ? g.loseLine : g.winLine;
}
