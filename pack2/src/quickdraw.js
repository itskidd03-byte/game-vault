// Quick Draw — wait for the signal, then react faster than the AI with arcade pistols.
import * as state from './state.js';
import { effects, frame, el, intro, result, loseConsequence, consequenceHtml, flashEl, shake } from './exp-common.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const AI_RANGE = { beginner: [720, 980], experienced: [470, 680], expert: [320, 470] };

export function mountQuickDraw(stage, ctx) {
  const gameId = 'quickdraw';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xqd-layout">
      <div class="xqd-lanes">
        <div class="xqd-lane" id="qd-lane-ai">
          <div class="xqd-name" id="qd-ai-name">VIPER</div>
          <div class="xqd-figure ai"><span class="xqd-gun">🔫</span></div>
          <div class="xqd-time" id="qd-ai-time">— ms</div>
        </div>
        <div class="xqd-signal" id="qd-signal">DON'T MOVE</div>
        <div class="xqd-lane" id="qd-lane-p">
          <div class="xqd-name">YOU</div>
          <div class="xqd-figure you"><span class="xqd-gun">🔫</span></div>
          <div class="xqd-time" id="qd-p-time">— ms</div>
        </div>
      </div>
      <div class="xbanner" id="qd-banner">Wait for the signal. An early draw is an automatic loss.</div>
      <div class="xcon-slot" id="qd-consequence"></div>
      <div class="xactions"><button type="button" class="btn-primary big" id="qd-draw" disabled>WAIT…</button></div>
      <div class="xsmall">Desktop: SPACE or click DRAW. Hand and arm injuries slow your draw time.</div>
    </div>
  `);
  el(stage, 'qd-ai-name').textContent = ui.gambler.short;

  let diff = 'experienced';
  let active = false, phase = 'idle', armedAt = 0, goAt = 0, aiTime = 0, signalTimer = null, aiTimer = null, settled = false;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  function banner(t) { el(stage, 'qd-banner').textContent = t; }
  function signal(t, cls = '') { const s = el(stage, 'qd-signal'); s.textContent = t; s.className = 'xqd-signal ' + cls; }

  function start() {
    active = true; phase = 'wait'; settled = false;
    el(stage, 'qd-consequence').innerHTML = '';
    el(stage, 'qd-p-time').textContent = '— ms';
    el(stage, 'qd-ai-time').textContent = '— ms';
    const btn = el(stage, 'qd-draw');
    btn.disabled = false; btn.textContent = 'WAIT…';
    signal("DON'T MOVE", 'wait');
    banner('Wait for the signal. An early draw is an automatic loss.');
    ui.setStatus("DON'T MOVE");
    const range = AI_RANGE[diff] || AI_RANGE.experienced;
    aiTime = Math.round(range[0] + Math.random() * (range[1] - range[0]));
    const delay = 1500 + Math.random() * 3200;
    signalTimer = setTimeout(fireSignal, delay);
  }

  function fireSignal() {
    if (!active) return;
    phase = 'go';
    goAt = performance.now();
    signal('DRAW!', 'go');
    el(stage, 'qd-draw').textContent = 'DRAW!';
    banner('DRAW!');
    ctx.audio.sfx.shot?.() || ctx.audio.sfx.click();
    flashEl(el(stage, 'qd-signal'), 'pulse', 300);
    ui.setStatus('DRAW NOW');
    aiTimer = setTimeout(() => {
      if (!active || settled) return;
      // AI fires first because the player has not clicked yet
      playerDrawed = true;
      finishLoss(`You froze. ${ui.gambler.short} fired in ${aiTime} ms.`, { aiTime, playerTime: null });
    }, aiTime);
  }

  let playerDrawed = false;
  function onDraw() {
    if (!active || settled) return;
    if (phase === 'wait') {
      // Early draw: automatic loss
      settled = true;
      ctx.audio.sfx.lose?.();
      finishLoss(`You drew early, before the signal. Automatic loss. ${ui.gambler.short} did not even move.`, { early: true });
      return;
    }
    if (phase !== 'go' || settled) return;
    settled = true;
    clearTimeout(aiTimer);
    const fx = effects();
    const raw = performance.now() - goAt;
    const playerTime = Math.round(raw + fx.reactionPenalty);
    el(stage, 'qd-p-time').textContent = `${playerTime} ms${fx.reactionPenalty ? ` (injury +${fx.reactionPenalty})` : ''}`;
    if (playerTime <= aiTime) {
      active = false;
      ctx.audio.sfx.win();
      signal('HIT!', 'win');
      banner(`You drew in ${playerTime} ms. ${ui.gambler.short} needed ${aiTime} ms.`);
      el(stage, 'qd-draw').disabled = true;
      ctx.record(gameId, true, PAYOUT);
      ui.setStatus('FASTEST HAND');
      later(() => result(stage, ui, {
        gameId, won: true, heading: 'QUICKEST DRAW', payout: PAYOUT,
        text: `Your ${playerTime} ms beat Viper's ${aiTime} ms. ${ui.gambler.loseLine}`, onAgain: () => start(),
      }), 900);
    } else {
      active = false;
      signal('TOO SLOW', 'lose');
      banner(`You drew in ${playerTime} ms. ${ui.gambler.short} fired in ${aiTime} ms.`);
      ctx.audio.sfx.lose?.();
      ctx.record(gameId, false, 0);
      el(stage, 'qd-draw').disabled = true;
      finishLoss(`You drew in ${playerTime} ms. ${ui.gambler.short} beat you with ${aiTime} ms.`, { playerTime, aiTime });
    }
  }

  function finishLoss(text, meta) {
    active = false; phase = 'over';
    clearTimeout(signalTimer); clearTimeout(aiTimer);
    ctx.record(gameId, false, 0);
    const c = loseConsequence(gameId, 1);
    el(stage, 'qd-ai-time').textContent = meta.aiTime ? `${meta.aiTime} ms` : '— ms';
    signal(meta.early ? 'FOUL' : 'TOO SLOW', 'lose');
    el(stage, 'qd-draw').disabled = true;
    ctx.audio.sfx.cut?.();
    shake(stage, 280);
    el(stage, 'qd-consequence').innerHTML = consequenceHtml(c);
    ui.setStatus(meta.early ? 'EARLY DRAW' : 'TOO SLOW');
    later(() => result(stage, ui, {
      gameId, won: false, heading: meta.early ? 'EARLY DRAW' : 'TOO SLOW',
      text: `${text} ${ui.gambler.winLine}`, consequence: c, onAgain: () => start(),
    }), 1000);
  }

  el(stage, 'qd-draw').onclick = () => { ctx.audio.sfx.click(); onDraw(); };
  const onKey = (e) => {
    if (!stage.isConnected) { window.removeEventListener('keydown', onKey); return; }
    if (e.code === 'Space' && active) { e.preventDefault(); onDraw(); }
  };
  window.addEventListener('keydown', onKey);

  intro(stage, ui, {
    gameId,
    text: 'Keep your hands off the arcade pistol until the signal flashes DRAW. Then react faster than Viper. Draw early and you lose at once. Your hand and arm injuries add delay to your draw time.',
    rules: '<b>Win duel:</b> +$100 · <b>Lose or draw early:</b> fictional injury',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; clearTimeout(signalTimer); clearTimeout(aiTimer); timers.forEach(clearTimeout); window.removeEventListener('keydown', onKey); };
}
