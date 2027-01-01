// Russian Roulette Wheel — twelve numbered chambers, predict the colour, challenge the mystic.
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, eliminationConsequence, consequenceHtml, pick } from './exp-common.js';

const SEGMENTS = [
  { n: 1, c: 'black' }, { n: 2, c: 'gold' }, { n: 3, c: 'black' }, { n: 4, c: 'red' },
  { n: 5, c: 'gold' }, { n: 6, c: 'black' }, { n: 7, c: 'gold' }, { n: 8, c: 'black' },
  { n: 9, c: 'red' }, { n: 10, c: 'gold' }, { n: 11, c: 'black' }, { n: 12, c: 'gold' },
];
const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const COLORS = {
  gold: { label: 'GOLD', pay: 30, desc: '6 safe chambers · +$30' },
  black: { label: 'BLACK', pay: 55, desc: '5 risky chambers · +$55' },
  red: { label: 'RED', pay: 110, desc: '2 bullet chambers · +$110' },
};

function wheelSvg() {
  const R = 150, cx = 160, cy = 160, seg = (Math.PI * 2) / 12;
  let s = `<svg viewBox="0 0 320 320" class="xwheel-svg" aria-hidden="true"><circle cx="160" cy="160" r="152" fill="#1a1010" stroke="#d9a54c" stroke-width="6"/>`;
  SEGMENTS.forEach((sg, i) => {
    const a0 = i * seg - seg / 2 - Math.PI / 2;
    const a1 = a0 + seg;
    const x0 = cx + Math.cos(a0) * R, y0 = cy + Math.sin(a0) * R;
    const x1 = cx + Math.cos(a1) * R, y1 = cy + Math.sin(a1) * R;
    const fill = sg.c === 'gold' ? '#8a5a1f' : sg.c === 'black' ? '#1c1c22' : '#7a1414';
    s += `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fill}" stroke="#0b0707" stroke-width="3"/>`;
    const am = (a0 + a1) / 2;
    const tx = cx + Math.cos(am) * 108, ty = cy + Math.sin(am) * 108;
    s += `<text x="${tx.toFixed(1)}" y="${(ty + 5).toFixed(1)}" text-anchor="middle" font-size="17" font-weight="900" fill="${sg.c === 'gold' ? '#ffe6ae' : '#f4e9d8'}">${sg.n}</text>`;
    const sx = cx + Math.cos(am) * 80, sy = cy + Math.sin(am) * 80;
    if (sg.c === 'red') s += `<text x="${sx.toFixed(1)}" y="${(sy + 5).toFixed(1)}" text-anchor="middle" font-size="14" fill="#ffb0a0">☠</text>`;
  });
  s += `<circle cx="160" cy="160" r="30" fill="#2a1a12" stroke="#d9a54c" stroke-width="4"/><circle cx="160" cy="160" r="9" fill="#e7b85e"/></svg>`;
  return s;
}

export function mountRouletteWheel(stage, ctx) {
  const gameId = 'roulettewheel';
  const ui = frame(stage, gameId, `
    <div class="xwheel-layout">
      <div class="xwheel-side">
        <div class="xlabel">YOUR PREDICTION</div>
        <div class="xbet-row" id="rw-bets">
          ${Object.keys(COLORS).map((k) => `<button type="button" class="xbet ${k}" data-bet="${k}"><b>${COLORS[k].label}</b><small>${COLORS[k].desc}</small></button>`).join('')}
        </div>
        <div class="xbanner" id="rw-banner">Pick a colour. Then spin the wheel.</div>
        <div class="xcon-slot" id="rw-consequence"></div>
        <div class="xactions"><button type="button" class="btn-primary big" id="rw-spin" disabled>SPIN THE WHEEL</button></div>
      </div>
      <div class="xwheel-stage">
        <div class="xwheel-pointer">▼</div>
        <div class="xwheel-rotor" id="rw-wheel">${wheelSvg()}</div>
        <div class="xwheel-result" id="rw-result">—</div>
      </div>
    </div>
  `);

  let diff = 'experienced';
  let pickBet = null, spinning = false, active = false, lastResult = null;
  let aiPick = null;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function banner(t) { const b = el(stage, 'rw-banner'); if (b) b.textContent = t; }
  function paintBets() {
    stage.querySelectorAll('.xbet').forEach((b) => b.classList.toggle('active', b.dataset.bet === pickBet));
    const btn = el(stage, 'rw-spin');
    btn.disabled = !(pickBet && active && !spinning);
  }
  function aiChoice() {
    // The mystic trusts the wheel's mood. Difficulty biases him toward safer calls.
    const r = Math.random();
    if (diff === 'beginner') return r < 0.5 ? 'gold' : r < 0.8 ? 'black' : 'red';
    if (diff === 'experienced') return r < 0.58 ? 'gold' : r < 0.9 ? 'black' : 'red';
    return r < 0.65 ? 'gold' : r < 0.95 ? 'black' : 'red';
  }
  function spin() {
    if (!pickBet || spinning || !active) return;
    spinning = true;
    paintBets();
    el(stage, 'rw-consequence').innerHTML = '';
    el(stage, 'rw-result').textContent = '…';
    aiPick = aiChoice();
    banner(`${ui.gambler.short} studies the rim. The wheel begins to turn…`);
    ui.setStatus('SPINNING');
    ctx.audio.sfx.spin?.();
    const rotor = el(stage, 'rw-wheel');
    const idx = Math.floor(Math.random() * 12);
    const sg = SEGMENTS[idx];
    const turns = 5 + Math.floor(Math.random() * 3);
    const angle = turns * 360 + (360 - idx * 30);
    rotor.style.transition = 'transform 4.6s cubic-bezier(.12,.72,.16,1)';
    rotor.style.transform = `rotate(${angle}deg)`;
    ctx.audio.sfx.card();
    later(() => settle(sg), 4800);
  }
  function settle(sg) {
    spinning = false;
    ctx.audio.sfx.chip?.();
    const win = sg.c === pickBet;
    const aiWin = sg.c === aiPick;
    el(stage, 'rw-result').innerHTML = `<b>${sg.n}</b><small>${sg.c.toUpperCase()}</small>`;
    if (win) {
      const pay = COLORS[pickBet].pay;
      lastResult = { win: true, pay, sg, aiWin };
      ctx.audio.sfx.win();
      banner(`CHAMBER ${sg.n} — ${sg.c.toUpperCase()}. You called it. ${ui.gambler.short} pays you.`);
      el(stage, 'rw-consequence').innerHTML = `<div class="xwin-box">CASH PRIZE +$${pay}</div>`;
      ui.setStatus('PAID');
      finish(true, pay, sg);
    } else if (sg.c === 'red') {
      // Bullet chamber and the player did not call red: cinematic elimination.
      const c = eliminationConsequence();
      lastResult = { win: false, sg };
      ctx.audio.sfx.shot?.();
      ctx.audio.sfx.lose?.();
      banner(`CHAMBER ${sg.n} — RED. The bullet chamber fires. The room goes white.`);
      el(stage, 'rw-consequence').innerHTML = consequenceHtml(c);
      ui.setStatus('ELIMINATED');
      finish(false, 0, sg, c, true);
    } else {
      const c = loseConsequence(gameId, 1);
      lastResult = { win: false, sg };
      ctx.audio.sfx.cut();
      ctx.audio.sfx.lose?.();
      banner(`CHAMBER ${sg.n} — ${sg.c.toUpperCase()}. Wrong call. ${ui.gambler.short} ${aiWin ? 'called it and laughs.' : 'missed it too, but the house still collects.'}`);
      el(stage, 'rw-consequence').innerHTML = consequenceHtml(c);
      ui.setStatus('WRONG CALL');
      finish(false, 0, sg, c, false);
    }
  }
  function finish(won, pay, sg, consequence = null, eliminated = false) {
    active = false;
    paintBets();
    ctx.record(gameId, won, won ? pay : 0);
    later(() => {
      result(stage, ui, {
        gameId, won, eliminated,
        heading: won ? 'THE WHEEL SMILED' : eliminated ? 'BULLET CHAMBER' : 'WRONG CALL',
        text: won
          ? `Chamber ${sg.n} landed on ${sg.c.toUpperCase()}. ${ui.gambler.loseLine}`
          : eliminated
            ? `Chamber ${sg.n} was red. ${ui.gambler.winLine}`
            : `Chamber ${sg.n} landed on ${sg.c.toUpperCase()}. ${ui.gambler.winLine}`,
        payout: won ? pay : 0, consequence, onAgain: () => start(),
      });
    }, 1300);
  }
  function start() {
    pickBet = null; spinning = false; active = true;
    const rotor = el(stage, 'rw-wheel');
    rotor.style.transition = 'none';
    rotor.style.transform = 'rotate(0deg)';
    el(stage, 'rw-result').textContent = '—';
    el(stage, 'rw-consequence').innerHTML = '';
    banner('Pick a colour. Then spin the wheel.');
    ui.setStatus('PLACE YOUR CALL');
    paintBets();
  }

  stage.querySelector('.xgame').addEventListener('click', (e) => {
    const b = e.target.closest('.xbet');
    if (!b || spinning || !active) return;
    pickBet = b.dataset.bet;
    ctx.audio.sfx.click();
    banner(`${COLORS[pickBet].label}: ${COLORS[pickBet].desc}${pickBet === 'red' ? ' — the red chambers are bullet chambers.' : ''}`);
    paintBets();
  });
  el(stage, 'rw-spin').onclick = () => { ctx.audio.sfx.click(); spin(); };

  intro(stage, ui, {
    gameId,
    text: 'The wheel has twelve numbered chambers: six gold, four black and two red bullet chambers. Call gold, black or red. Land on your colour to win cash. Miss it and take a fictional injury. Land on red without calling it and you are eliminated.',
    rules: '<b>Gold:</b> +$30 · <b>Black:</b> +$55 · <b>Red:</b> +$110 (bullet chambers)',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
