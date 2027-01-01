// Wheel of Misfortune — spin the iron wheel for cash, handicaps, injuries or elimination.
import * as state from './state.js';
import { frame, el, intro, result, eliminationConsequence, consequenceHtml } from './exp-common.js';
import { applyInjury, applyHealthLoss } from './consequences.js';

const OUTCOMES = [
  { id: 'cash25', label: '+$25', short: '$25', color: '#7a5a1f', text: '#ffe6ae', type: 'cash', amount: 25, weight: 3 },
  { id: 'cash50', label: '+$50', short: '$50', color: '#8a6a1f', text: '#ffe6ae', type: 'cash', amount: 50, weight: 2 },
  { id: 'cash100', label: '+$100', short: '$100', color: '#a57a22', text: '#fff1c9', type: 'cash', amount: 100, weight: 1 },
  { id: 'nothing', label: 'NOTHING', short: '—', color: '#2a2a30', text: '#d8d2c6', type: 'safe', weight: 2 },
  { id: 'hand', label: 'HAND', short: '✋', color: '#6b2a1f', text: '#ffd0c0', type: 'injury', injury: 'hand', weight: 2 },
  { id: 'arm', label: 'ARM', short: '💪', color: '#70351f', text: '#ffd0c0', type: 'injury', injury: 'arm', weight: 2 },
  { id: 'health', label: 'HEALTH', short: '❤', color: '#5a1414', text: '#ffb3b3', type: 'health', amount: 22, weight: 2 },
  { id: 'bullet', label: 'ELIMINATION', short: '☠', color: '#2a0505', text: '#ff6b6b', type: 'bullet', weight: 1 },
];

function wheelMarkup() {
  const R = 150, cx = 160, cy = 160, n = OUTCOMES.length, seg = (Math.PI * 2) / n;
  let s = `<svg viewBox="0 0 320 320" class="xwheel-svg" aria-hidden="true"><circle cx="160" cy="160" r="153" fill="#120c0c" stroke="#d9a54c" stroke-width="7"/><circle cx="160" cy="160" r="145" fill="none" stroke="#3a2412" stroke-width="5"/>`;
  OUTCOMES.forEach((o, i) => {
    const a0 = i * seg - seg / 2 - Math.PI / 2, a1 = a0 + seg;
    const x0 = cx + Math.cos(a0) * R, y0 = cy + Math.sin(a0) * R;
    const x1 = cx + Math.cos(a1) * R, y1 = cy + Math.sin(a1) * R;
    s += `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${o.color}" stroke="#0b0707" stroke-width="3"/>`;
    const am = (a0 + a1) / 2;
    const lx = cx + Math.cos(am) * 104, ly = cy + Math.sin(am) * 104;
    s += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="${o.label.length > 6 ? 10 : 13}" font-weight="900" fill="${o.text}">${o.label}</text>`;
  });
  s += `<circle cx="160" cy="160" r="26" fill="#24160f" stroke="#f0cf8e" stroke-width="4"/><circle cx="160" cy="160" r="8" fill="#e7b85e"/></svg>`;
  return s;
}

export function mountWheelOfMisfortune(stage, ctx) {
  const gameId = 'wheelofmisfortune';
  const ui = frame(stage, gameId, `
    <div class="xwheel-layout">
      <div class="xwheel-stage">
        <div class="xwheel-pointer">▼</div>
        <div class="xwheel-rotor" id="wm-wheel">${wheelMarkup()}</div>
        <div class="xwheel-result" id="wm-result">SPIN</div>
      </div>
      <div class="xwheel-side">
        <div class="xlabel">THE IRON WHEEL</div>
        <div class="xbanner" id="wm-banner">Pull the lever. The wheel chooses your fate.</div>
        <div class="xcon-slot" id="wm-consequence"></div>
        <div class="xactions"><button type="button" class="btn-primary big" id="wm-spin">SPIN THE WHEEL</button></div>
        <div class="xlegend">
          ${OUTCOMES.map((o) => `<span style="--c:${o.color}">${o.label}</span>`).join('')}
        </div>
      </div>
    </div>
  `);

  let active = false, spinning = false, rotation = 0;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function start() {
    active = true; spinning = false;
    el(stage, 'wm-banner').textContent = 'Pull the lever. The wheel chooses your fate.';
    el(stage, 'wm-consequence').innerHTML = '';
    el(stage, 'wm-result').textContent = 'SPIN';
    el(stage, 'wm-spin').disabled = false;
    ui.setStatus('READY');
  }

  el(stage, 'wm-spin').onclick = () => {
    if (spinning || !active) return;
    spinning = true;
    el(stage, 'wm-spin').disabled = true;
    el(stage, 'wm-consequence').innerHTML = '';
    ui.setStatus('SPINNING');
    ctx.audio.sfx.spin?.();
    // weighted index
    const total = OUTCOMES.reduce((a, o) => a + o.weight, 0);
    let r = Math.random() * total, idx = 0;
    for (let i = 0; i < OUTCOMES.length; i++) { r -= OUTCOMES[i].weight; if (r <= 0) { idx = i; break; } }
    const o = OUTCOMES[idx];
    const segAngle = 360 / OUTCOMES.length;
    const targetMod = ((360 - idx * segAngle) % 360 + 360) % 360;
    const turns = 6 + Math.floor(Math.random() * 3);
    rotation = Math.ceil(rotation / 360) * 360 + turns * 360 + targetMod;
    const rotor = el(stage, 'wm-wheel');
    rotor.style.transition = 'transform 4.4s cubic-bezier(.12,.72,.16,1)';
    rotor.style.transform = `rotate(${rotation}deg)`;
    el(stage, 'wm-banner').textContent = 'The wheel groans. The pointer chatters over the pins…';
    ctx.audio.sfx.card();
    later(() => settle(o), 4600);
  };

  function settle(o) {
    spinning = false;
    el(stage, 'wm-result').innerHTML = `<b>${o.label}</b>`;
    if (o.type === 'cash') {
      ctx.audio.sfx.win();
      ctx.record(gameId, true, o.amount);
      el(stage, 'wm-banner').textContent = `The pointer stops on ${o.label}. The cashier slides ${o.label} across the cage.`;
      el(stage, 'wm-consequence').innerHTML = `<div class="xwin-box">CASH PRIZE +$${o.amount}</div>`;
      finish(true, o, null, false);
    } else if (o.type === 'safe') {
      ctx.audio.sfx.card();
      el(stage, 'wm-banner').textContent = 'NOTHING. The wheel lets you go this time. No cash, no blood.';
      ctx.record(gameId, false, 0);
      active = false;
      later(() => result(stage, ui, {
        gameId, won: false, heading: 'NOTHING HAPPENED', text: `${ui.gambler.short} shrugs. "Even the wheel needs a rest." No consequence this spin.`,
        onAgain: () => start(),
      }), 900);
    } else if (o.type === 'injury') {
      const c = applyInjury(o.injury, 1);
      ctx.audio.sfx.cut();
      ctx.audio.sfx.lose?.();
      el(stage, 'wm-banner').textContent = `The wheel stops on ${o.label}. ${ui.gambler.short} winces in sympathy.`;
      el(stage, 'wm-consequence').innerHTML = consequenceHtml(c);
      ctx.record(gameId, false, 0);
      finish(false, o, c, false);
    } else if (o.type === 'health') {
      const c = applyHealthLoss(o.amount || 22);
      ctx.audio.sfx.cut();
      ctx.audio.sfx.lose?.();
      el(stage, 'wm-banner').textContent = `The wheel stops on HEALTH. A jolt runs up the lever into your chest.`;
      el(stage, 'wm-consequence').innerHTML = consequenceHtml(c);
      ctx.record(gameId, false, 0);
      finish(false, o, c, false);
    } else {
      const c = eliminationConsequence();
      ctx.audio.sfx.shot?.();
      ctx.audio.sfx.lose?.();
      el(stage, 'wm-banner').textContent = 'ELIMINATION. The wheel locks on the skull. The lights cut out.';
      el(stage, 'wm-consequence').innerHTML = consequenceHtml(c);
      ctx.record(gameId, false, 0);
      finish(false, o, c, true);
    }
  }

  function finish(won, o, c, eliminated) {
    active = false;
    later(() => result(stage, ui, {
      gameId, won, eliminated, heading: won ? 'THE WHEEL PAYS' : o.label,
      text: won ? `${ui.gambler.loseLine} The wheel spins for the next fool.` : `${ui.gambler.winLine} The wheel keeps turning.`,
      payout: won ? o.amount : 0, consequence: c || undefined, onAgain: () => start(),
    }), 1100);
  }

  intro(stage, ui, {
    gameId,
    text: 'Spin the iron wheel. It pays cash ($25, $50 or $100), does nothing, or hands out a fictional handicap, injury or elimination. Silas will watch every spin.',
    rules: 'No wager needed. Every spin is free. The wheel decides.',
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
