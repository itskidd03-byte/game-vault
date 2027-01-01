// Armageddon Arm Wrestling — time the grip, manage stamina, push the AI arm to the table.
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, consequenceHtml } from './exp-common.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];

export function mountArmWrestling(stage, ctx) {
  const gameId = 'armwrestling';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xarm-layout">
      <div class="xarm-stage">
        <div class="xarm-pull" id="aw-pull">
          <div class="xarm-side you"><div class="xarm-sleeve"></div><div class="xarm-hand">✊</div><div class="xarm-tag">YOU</div></div>
          <div class="xarm-pivot">⚡</div>
          <div class="xarm-side ai"><div class="xarm-hand">✊</div><div class="xarm-sleeve"></div><div class="xarm-tag" id="aw-ai-tag">BRUNO</div></div>
        </div>
        <div class="xarm-meter">
          <div class="xarm-meter-label"><span>YOU</span><span>BRUNO</span></div>
          <div class="xarm-bar"><i id="aw-bar"></i><b id="aw-knob" style="left:50%"></b></div>
        </div>
        <div class="xarm-zone">
          <div class="xarm-zone-track">
            <div class="xarm-zone-good"></div>
            <div class="xarm-marker" id="aw-marker" style="left:50%"></div>
          </div>
          <div class="xarm-zone-label">GRIP ZONE — TAP GRIP WHEN THE MARKER IS IN THE GREEN</div>
        </div>
      </div>
      <div class="xarm-side-panel">
        <div class="xrow"><span>YOUR STAMINA</span><div class="xbar-mini"><i id="aw-stam" style="width:100%"></i></div></div>
        <div class="xrow"><span><span id="aw-ai-stam-name">BRUNO</span> STAMINA</span><div class="xbar-mini red"><i id="aw-ai-stam" style="width:100%"></i></div></div>
        <div class="xbanner" id="aw-banner">Hold REST to regain stamina. Tap GRIP inside the green zone.</div>
        <div class="xcon-slot" id="aw-consequence"></div>
        <div class="xactions xarm-actions">
          <button type="button" class="btn-primary big" id="aw-grip">GRIP!</button>
          <button type="button" class="btn-outline gold" id="aw-rest">REST</button>
        </div>
      </div>
    </div>
  `);
  el(stage, 'aw-ai-tag').textContent = ui.gambler.short;
  el(stage, 'aw-ai-stam-name').textContent = ui.gambler.short;

  let diff = 'experienced';
  let active = false, loop = null, resting = false;
  let progress = 0, stamina = 100, aiStamina = 100, marker = 50, dir = 1, lastT = 0, aiBurst = 0, elapsed = 0;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const AI_RATE = { beginner: 0.055, experienced: 0.085, expert: 0.12 };
  const MARKER_SPEED = { beginner: 78, experienced: 96, expert: 112 };

  function banner(t) { el(stage, 'aw-banner').textContent = t; }
  function paint() {
    const pct = Math.max(0, Math.min(100, 50 + progress / 2));
    el(stage, 'aw-knob').style.left = pct + '%';
    el(stage, 'aw-bar').style.width = pct + '%';
    el(stage, 'aw-stam').style.width = Math.max(0, stamina) + '%';
    el(stage, 'aw-ai-stam').style.width = Math.max(0, aiStamina) + '%';
    el(stage, 'aw-marker').style.left = marker + '%';
    el(stage, 'aw-pull').style.transform = `rotate(${(progress / 100) * 14}deg)`;
    el(stage, 'aw-marker').classList.toggle('good', marker >= 32 && marker <= 78);
  }
  function tick(now) {
    if (!active) return;
    if (!lastT) lastT = now;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    elapsed += dt;
    if (!resting) {
      marker += dir * MARKER_SPEED[diff] * dt * (stamina > 10 ? 1 : 0.8);
      if (marker >= 100) { marker = 100; dir = -1; }
      if (marker <= 0) { marker = 0; dir = 1; }
      stamina = Math.max(0, stamina - dt * 2.2);
    } else {
      marker += dir * 34 * dt;
      if (marker >= 100) { marker = 100; dir = -1; }
      if (marker <= 0) { marker = 0; dir = 1; }
      stamina = Math.min(100, stamina + dt * 22);
    }
    // AI push: bursts every few seconds, stronger when its stamina is high
    if (elapsed > aiBurst) {
      aiBurst = elapsed + 2.2 + Math.random() * 2.4;
      el(stage, 'aw-banner').textContent = `${ui.gambler.short} surges!`;
      aiStamina = Math.max(0, aiStamina - 8);
    }
    const aiFactor = (0.45 + 0.55 * (aiStamina / 100));
    const aiPush = AI_RATE[diff] * 60 * dt * aiFactor * (resting ? 1.6 : 0.55);
    progress -= aiPush;
    aiStamina = Math.min(100, aiStamina + dt * 4.5);
    if (resting) stamina = Math.min(100, stamina + dt * 20);
    paint();
    if (progress >= 100) return finish(true);
    if (progress <= -100) return finish(false);
    loop = requestAnimationFrame(tick);
  }

  function grip() {
    if (!active || resting) return;
    if (marker >= 32 && marker <= 78) {
      const accuracy = 1 - Math.abs(marker - 55) / 45;
      const force = (8 + 11 * accuracy) * (0.5 + 0.5 * (stamina / 100));
      progress = Math.min(100, progress + force);
      stamina = Math.max(0, stamina - 8);
      ctx.audio.sfx.cut?.() || ctx.audio.sfx.click();
      banner(accuracy > 0.78 ? 'PERFECT GRIP! The arm lurches toward the table.' : 'GOOD GRIP. Keep the pressure on.');
      el(stage, 'aw-grip').classList.remove('bump');
      void el(stage, 'aw-grip').offsetWidth;
      el(stage, 'aw-grip').classList.add('bump');
    } else if (marker < 24 || marker > 86) {
      progress -= 5;
      stamina = Math.max(0, stamina - 4);
      ctx.audio.sfx.click();
      banner('SLIPPED! The marker was outside the zone. Watch your stamina.');
    } else {
      ctx.audio.sfx.click();
      banner('Weak grip. Catch the green zone for full force.');
      progress -= 1;
    }
    paint();
  }
  function toggleRest(force) {
    if (!active) return;
    resting = typeof force === 'boolean' ? force : !resting;
    const btn = el(stage, 'aw-rest');
    btn.textContent = resting ? 'RESUME' : 'REST';
    btn.classList.toggle('gold', !resting);
    banner(resting ? `Resting… ${ui.gambler.short} pushes while you breathe.` : 'Back on the grip. Tap GRIP in the green zone.');
  }

  function finish(won) {
    if (!active) return;
    active = false;
    resting = false;
    cancelAnimationFrame(loop);
    el(stage, 'aw-grip').disabled = true;
    el(stage, 'aw-rest').disabled = true;
    if (won) {
      ctx.audio.sfx.win();
      ctx.record(gameId, true, PAYOUT);
      banner('SLAM! The arm hits the table.');
      later(() => result(stage, ui, {
        gameId, won: true, heading: 'ARM SLAMMED', payout: PAYOUT,
        text: `You drove ${ui.gambler.short}'s knuckles into the wood. ${ui.gambler.loseLine}`, onAgain: () => start(),
      }), 800);
    } else {
      ctx.audio.sfx.cut();
      ctx.audio.sfx.lose?.();
      const c = loseConsequence(gameId, 2);
      banner('Your arm hits the table. Something in the elbow pops.');
      el(stage, 'aw-consequence').innerHTML = consequenceHtml(c);
      ctx.record(gameId, false, 0);
      later(() => result(stage, ui, {
        gameId, won: false, heading: 'ARM BROKEN DOWN',
        text: `${ui.gambler.winLine} Your elbow throbs in time with the room lights.`,
        consequence: c, onAgain: () => start(),
      }), 1000);
    }
  }

  function start() {
    active = true; resting = false; progress = 0; stamina = 100; aiStamina = 100; marker = 50; dir = 1; lastT = 0; aiBurst = 2; elapsed = 0;
    el(stage, 'aw-consequence').innerHTML = '';
    const gb = el(stage, 'aw-grip'), rb = el(stage, 'aw-rest');
    gb.disabled = false; rb.disabled = false; rb.textContent = 'REST'; rb.classList.add('gold');
    banner('Hold REST to regain stamina. Tap GRIP inside the green zone.');
    ui.setStatus('GRIP FOR YOUR ARM');
    paint();
    cancelAnimationFrame(loop);
    loop = requestAnimationFrame(tick);
  }

  el(stage, 'aw-grip').onclick = () => grip();
  el(stage, 'aw-rest').onclick = () => { ctx.audio.sfx.click(); toggleRest(); };
  const onKey = (e) => {
    if (!stage.isConnected) { window.removeEventListener('keydown', onKey); return; }
    if (!active) return;
    if (e.code === 'Space') { e.preventDefault(); grip(); }
    if (e.code === 'KeyR') toggleRest();
  };
  window.addEventListener('keydown', onKey);

  intro(stage, ui, {
    gameId,
    text: 'Time your grip in the green zone to apply force. Each grip costs stamina. Hold REST to recover stamina, but Bruno pushes while you rest. Push the bar to +100% to slam his arm down. If he pushes it to −100%, your arm pays for it.',
    rules: '<b>Win match:</b> +$120 · <b>Keyboard:</b> Space = grip · R = rest/resume',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => {
    active = false;
    cancelAnimationFrame(loop);
    timers.forEach(clearTimeout);
    window.removeEventListener('keydown', onKey);
  };
}
