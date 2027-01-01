// The Glass Walk — memorize the safe glass panels, then cross before you forget.
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, consequenceHtml, flashEl, shake, randInt } from './exp-common.js';

const ROUNDS = [
  { cols: 5, rows: 4, preview: 3200 },
  { cols: 4, rows: 5, preview: 2400 },
  { cols: 4, rows: 6, preview: 1700 },
];

export function mountGlassWalk(stage, ctx) {
  const gameId = 'glasswalk';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xglass-layout">
      <div class="xglass-head">
        <div class="xlabel" id="gl-round">ROUND 1 / 3 · MEMORIZE THE SAFE GLASS</div>
        <div class="xtimer"><i id="gl-preview" style="width:100%"></i></div>
      </div>
      <div class="xglass-board" id="gl-board"></div>
      <div class="xbanner" id="gl-banner">Watch the green path. When it vanishes, cross row by row.</div>
      <div class="xcon-slot" id="gl-consequence"></div>
    </div>
  `);

  let active = false, roundIdx = 0, phase = 'idle', path = [], step = 0, previewTimer = null, previewId = null;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  function banner(t) { el(stage, 'gl-banner').textContent = t; }

  function round() { return ROUNDS[Math.min(roundIdx, ROUNDS.length - 1)]; }

  function paint(showPath, cracked = []) {
    const { cols, rows } = round();
    const host = el(stage, 'gl-board');
    host.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    let html = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isPath = path[r] === c;
        const isStep = r < step;
        const isCracked = cracked.some((x) => x.r === r && x.c === c);
        const show = showPath && isPath;
        html += `<button type="button" class="xglass-cell ${show ? 'safe' : ''} ${isCracked ? 'cracked' : ''} ${isStep ? 'crossed' : ''}" data-r="${r}" data-c="${c}" ${phase !== 'cross' ? 'disabled' : ''}>${isCracked ? '✕' : isStep ? '✓' : ''}</button>`;
      }
    }
    host.innerHTML = html;
  }

  function start() {
    active = true; roundIdx = 0;
    el(stage, 'gl-consequence').innerHTML = '';
    startRound();
  }

  function startRound() {
    const cfg = round();
    phase = 'preview';
    step = 0;
    path = Array.from({ length: cfg.rows }, () => randInt(0, cfg.cols - 1));
    el(stage, 'gl-round').textContent = `ROUND ${roundIdx + 1} / 3 · MEMORIZE THE SAFE GLASS (${cfg.rows} ROWS)`;
    banner('Watch the green path. Its light will go out.');
    ui.setStatus(`ROUND ${roundIdx + 1} · MEMORIZE`);
    paint(true);
    const bar = el(stage, 'gl-preview');
    bar.style.width = '100%';
    const started = performance.now();
    clearInterval(previewId);
    previewId = setInterval(() => {
      if (!active || phase !== 'preview') return;
      const left = cfg.preview - (performance.now() - started);
      bar.style.width = Math.max(0, (left / cfg.preview) * 100) + '%';
    }, 50);
    previewTimer = setTimeout(() => {
      if (!active || phase !== 'preview') return;
      clearInterval(previewId);
      phase = 'cross';
      bar.style.width = '0%';
      paint(false);
      banner(`Cross now. Tap the safe panel in row 1 of ${cfg.rows}.`);
      ui.setStatus(`ROUND ${roundIdx + 1} · CROSS`);
    }, cfg.preview);
  }

  function clickCell(r, c) {
    if (!active || phase !== 'cross') return;
    const cfg = round();
    // Determine which row the player is on; clicking out of order is ignored with a hint.
    if (r !== step) {
      banner(`Row by row. Cross row ${step + 1} next.`);
      return;
    }
    ctx.audio.sfx.click();
    if (path[r] === c) {
      step++;
      paint(false);
      ctx.audio.sfx.card();
      if (step >= cfg.rows) {
        phase = 'done';
        if (roundIdx >= ROUNDS.length - 1) return finishWin();
        roundIdx++;
        banner(`Round ${roundIdx} cleared! Next: ${round().rows} rows with less time to memorize.`);
        ui.setStatus(`ROUND ${roundIdx} CLEARED`);
        later(startRound, 1100);
      } else {
        banner(`Safe. ${cfg.rows - step} row${cfg.rows - step === 1 ? '' : 's'} to go.`);
      }
    } else {
      // Wrong panel: crack, fall and consequence.
      phase = 'failed';
      active = false;
      clearTimeout(previewTimer); clearInterval(previewId);
      ctx.audio.sfx.cut?.();
      ctx.audio.sfx.lose?.();
      shake(stage, 300);
      paint(false, [{ r, c }]);
      flashEl(stage.querySelector(`.xglass-cell[data-r="${r}"][data-c="${c}"]`), 'fall', 500);
      banner('CRACK! The panel gives way and you drop through the glass.');
      const severity = 1 + roundIdx;
      const cons = loseConsequence(gameId, severity);
      el(stage, 'gl-consequence').innerHTML = consequenceHtml(cons);
      ctx.record(gameId, false, 0);
      ui.setStatus('FELL THROUGH');
      later(() => result(stage, ui, {
        gameId, won: false, heading: 'THE GLASS BREAKS',
        text: `Round ${roundIdx + 1}, row ${r + 1}. The safe panel was in column ${path[r] + 1}. ${ui.gambler.winLine}`,
        consequence: cons, onAgain: () => start(),
      }), 1100);
    }
  }

  function finishWin() {
    active = false;
    ctx.audio.sfx.win();
    ctx.record(gameId, true, PAYOUT);
    banner('You step off the last panel onto solid stone.');
    ui.setStatus('CROSSED ALL THREE');
    later(() => result(stage, ui, {
      gameId, won: true, heading: 'GLASS WALK SURVIVED', payout: PAYOUT,
      text: `Three rounds, shorter memory time each run. ${ui.gambler.loseLine}`, onAgain: () => start(),
    }), 800);
  }

  el(stage, 'gl-board').addEventListener('click', (e) => {
    const b = e.target.closest('.xglass-cell');
    if (b) clickCell(Number(b.dataset.r), Number(b.dataset.c));
  });

  intro(stage, ui, {
    gameId,
    text: 'Each round shows a safe path across the glass panels for a few seconds. When the light goes out, cross row by row by tapping the safe panel. Three rounds: 4 rows, then 5, then 6, with less time to memorize each time. One wrong panel and you fall through.',
    rules: '<b>Win run:</b> +$200 · <b>Wrong panel:</b> fictional injury + health loss (heavier each round)',
    onStart: () => start(),
  });

  return () => { active = false; clearTimeout(previewTimer); clearInterval(previewId); timers.forEach(clearTimeout); };
}
