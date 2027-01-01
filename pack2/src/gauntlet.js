// The Gauntlet — six hazards, three lives, one AI runner on your heels.
import * as state from './state.js';
import { effects, frame, el, intro, result, loseConsequence, consequenceHtml, flashEl, shake, randInt, pick } from './exp-common.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const HAZARDS = [
  { id: 'beam', prompt: 'LOW BEAM', icon: '🚧', action: 'DUCK', choices: ['JUMP', 'DUCK', 'SLIDE'] },
  { id: 'gap', prompt: 'FLOOR GAP', icon: '🕳️', action: 'JUMP', choices: ['JUMP', 'DUCK', 'SLIDE'] },
  { id: 'blade', prompt: 'SPINNING BLADE', icon: '⚙️', action: 'SLIDE', choices: ['JUMP', 'DUCK', 'SLIDE'] },
  { id: 'fire-left', prompt: 'FIRE PIT · LEFT OPEN', icon: '🔥', action: 'RIGHT', choices: ['LEFT', 'RIGHT'] },
  { id: 'fire-right', prompt: 'FIRE PIT · RIGHT OPEN', icon: '🔥', action: 'LEFT', choices: ['LEFT', 'RIGHT'] },
  { id: 'hammer', prompt: 'SWINGING HAMMER', icon: '🔨', action: 'DODGE', choices: ['JUMP', 'DODGE', 'BLOCK'] },
];

export function mountGauntlet(stage, ctx) {
  const gameId = 'gauntlet';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xgauntlet-layout">
      <div class="xrun-track">
        <div class="xrun-lane">
          <div class="xrun-name">YOU</div>
          <div class="xrun-rail"><i id="gt-pos-you" class="xrun-dot you" style="left:0%">🏃</i></div>
        </div>
        <div class="xrun-lane">
          <div class="xrun-name" id="gt-ai-name">IRON</div>
          <div class="xrun-rail"><i id="gt-pos-ai" class="xrun-dot ai" style="left:0%">🏃</i></div>
        </div>
        <div class="xrun-lives" id="gt-lives">LIVES ♥♥♥</div>
      </div>
      <div class="xgauntlet-stage">
        <div class="xgauntlet-hazard" id="gt-icon">🚧</div>
        <div class="xgauntlet-prompt" id="gt-prompt">LOW BEAM</div>
        <div class="xtimer"><i id="gt-timer" style="width:100%"></i></div>
        <div class="xgauntlet-choices" id="gt-choices"></div>
      </div>
      <div class="xbanner" id="gt-banner">Pick the right move before the timer runs out. A miss costs a life and health.</div>
      <div class="xcon-slot" id="gt-consequence"></div>
    </div>
  `);
  el(stage, 'gt-ai-name').textContent = ui.gambler.short;

  let diff = 'experienced';
  let active = false, stageIdx = 0, lives = 3, playerPos = 0, aiPos = 0, sequence = [], stageLive = false;
  let timerId = null, stageDeadline = 0, stageWindow = 0;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const AI_SPEED = { beginner: 0.5, experienced: 0.74, expert: 0.95 };

  function banner(t) { el(stage, 'gt-banner').textContent = t; }
  function paintLives() { el(stage, 'gt-lives').textContent = 'LIVES ' + '♥'.repeat(lives) + '♡'.repeat(3 - lives); }
  function paintPositions() {
    el(stage, 'gt-pos-you').style.left = `${Math.min(100, (playerPos / 6) * 100)}%`;
    el(stage, 'gt-pos-ai').style.left = `${Math.min(100, (aiPos / 6) * 100)}%`;
  }

  function start() {
    active = true; stageIdx = 0; lives = 3; playerPos = 0; aiPos = 0; stageLive = false;
    sequence = HAZARDS.map((h) => ({ ...h })).sort(() => Math.random() - 0.5).slice(0, 6);
    el(stage, 'gt-consequence').innerHTML = '';
    paintLives(); paintPositions();
    ui.setStatus('ON YOUR MARKS');
    nextStage();
  }

  function nextStage() {
    if (!active) return;
    clearInterval(timerId);
    if (stageIdx >= 6) return finishWin();
    if (aiPos >= 6) return finishLoss('Iron crossed the line first.', 1);
    const hz = sequence[stageIdx];
    el(stage, 'gt-icon').textContent = hz.icon;
    el(stage, 'gt-prompt').textContent = `${hz.prompt} — CHOOSE FAST`;
    el(stage, 'gt-choices').innerHTML = hz.choices.map((c) => `<button type="button" class="xmove" data-act="${c}">${c}</button>`).join('');
    stageLive = true;
    stageWindow = Math.round(1900 * effects().timeFactor);
    stageDeadline = performance.now() + stageWindow;
    const bar = el(stage, 'gt-timer');
    bar.style.width = '100%';
    stageLive = true;
    timerId = setInterval(() => {
      if (!active || !stageLive) return;
      const left = stageDeadline - performance.now();
      bar.style.width = Math.max(0, (left / stageWindow) * 100) + '%';
      if (left <= 0) failStage(hz, 'TOO SLOW');
    }, 40);
    ui.setStatus(`HAZARD ${stageIdx + 1} / 6`);
  }

  function onAction(act) {
    if (!active || !stageLive) return;
    const hz = sequence[stageIdx];
    stageLive = false;
    clearInterval(timerId);
    if (act === hz.action) {
      playerPos++;
      stageIdx++;
      ctx.audio.sfx.click();
      paintPositions();
      flashEl(el(stage, 'gt-icon'), 'pulse', 250);
      // AI runner advances a little on each clean move
      aiPos = Math.min(6, aiPos + AI_SPEED[diff] * (0.9 + Math.random() * 0.3));
      paintPositions();
      banner(`Clean ${act}! You clear the ${hz.prompt.toLowerCase()}.`);
      if (aiPos >= 6) return finishLoss(`${ui.gambler.short} reaches the finish line first.`, 1);
      if (stageIdx >= 6) return finishWin();
      later(nextStage, 450);
    } else {
      failStage(hz, `WRONG MOVE (${act})`);
    }
  }

  function failStage(hz, why) {
    if (!active || !stageLive) return;
    stageLive = false;
    clearInterval(timerId);
    lives--;
    ctx.audio.sfx.cut?.();
    ctx.audio.sfx.lose?.();
    shake(stage, 280);
    // Health cost and a random fictional consequence on every failure
    const c = loseConsequence(gameId, 1);
    el(stage, 'gt-consequence').innerHTML = consequenceHtml(c);
    banner(`${why} — the ${hz.prompt.toLowerCase()} clips you. You need ${hz.action}. Lives left: ${Math.max(0, lives)}.`);
    paintLives();
    aiPos = Math.min(6, aiPos + AI_SPEED[diff] * 1.15);
    paintPositions();
    if (lives <= 0) return finishLoss('Three failures. The course spits you out.', 2);
    if (aiPos >= 6) return finishLoss(`${ui.gambler.short} reaches the finish line while you limp.`, 1);
    later(nextStage, 1100);
  }

  function finishWin() {
    if (!active) return;
    active = false; clearInterval(timerId);
    ctx.audio.sfx.win();
    ctx.record(gameId, true, PAYOUT);
    ui.setStatus('FINISH LINE');
    banner('You clear the Gauntlet. Iron eats your dust.');
    later(() => result(stage, ui, {
      gameId, won: true, heading: 'GAUNTLET CLEARED', payout: PAYOUT,
      text: `Six hazards, ${lives} lives left. ${ui.gambler.loseLine}`, onAgain: () => start(),
    }), 800);
  }

  function finishLoss(reason, severity) {
    if (!active) return;
    active = false; clearInterval(timerId);
    ctx.audio.sfx.lose?.();
    ctx.record(gameId, false, 0);
    ui.setStatus('COURSE FAILED');
    banner(reason);
    later(() => result(stage, ui, {
      gameId, won: false, heading: 'THE GAUNTLET WINS',
      text: `${reason} ${ui.gambler.winLine}`,
      consequence: loseConsequence(gameId, severity), onAgain: () => start(),
    }), 900);
  }

  el(stage, 'gt-choices').addEventListener('click', (e) => {
    const b = e.target.closest('.xmove');
    if (b) onAction(b.dataset.act);
  });

  intro(stage, ui, {
    gameId,
    text: 'Clear six hazards against Iron, an AI runner. Each hazard shows a required move: JUMP, DUCK, SLIDE, LEFT, RIGHT or DODGE. Pick the right move before the timer bar empties. A wrong move or timeout costs a life and a fictional injury. Three failures ends your run. Hand injuries shorten the timer.',
    rules: '<b>Win run:</b> +$180 · <b>Each failure:</b> loses a life, health and a random injury',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; clearInterval(timerId); timers.forEach(clearTimeout); };
}
