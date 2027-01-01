// Death Dice — best of three dice duel. Each lost round adds a consequence.
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, diceHtml, randInt, flashEl, shake } from './exp-common.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];

export function mountDeathDice(stage, ctx) {
  const gameId = 'deathdice';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xdice-arena">
      <div class="xdice-side" id="dd-player-side">
        <div class="xdice-name">YOU</div>
        <div class="xdice-tray" id="dd-player-dice">${diceHtml(1)}${diceHtml(1)}</div>
        <div class="xdice-total" id="dd-player-total">—</div>
      </div>
      <div class="xdice-vs">VS</div>
      <div class="xdice-side" id="dd-ai-side">
        <div class="xdice-name" id="dd-ai-name">LOLA</div>
        <div class="xdice-tray" id="dd-ai-dice">${diceHtml(1)}${diceHtml(1)}</div>
        <div class="xdice-total" id="dd-ai-total">—</div>
      </div>
    </div>
    <div class="xdice-track" id="dd-track">
      <span class="xdice-pip" data-p="0">●</span><span class="xdice-pip" data-p="1">●</span>
      <b>FIRST TO 2 ROUND WINS</b>
      <span class="xdice-pip" data-a="0">●</span><span class="xdice-pip" data-a="1">●</span>
    </div>
    <div class="xbanner" id="dd-banner">Roll the dice. Highest total takes the round.</div>
    <div class="xcon-slot" id="dd-consequence"></div>
    <div class="xactions"><button type="button" class="btn-primary big" id="dd-roll">ROLL DICE</button></div>
  `);
  el(stage, 'dd-ai-name').textContent = ui.gambler.short;

  let diff = 'experienced';
  let playerWins = 0, aiWins = 0, round = 0, busy = false, active = false;
  const timers = [];
  let anim = null;
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function setDice(hostId, a, b) {
    const host = el(stage, hostId);
    if (host) host.innerHTML = diceHtml(a) + diceHtml(b);
  }
  function paintTrack() {
    stage.querySelectorAll('.xdice-pip[data-p]').forEach((p) => p.classList.toggle('on', Number(p.dataset.p) < playerWins));
    stage.querySelectorAll('.xdice-pip[data-a]').forEach((p) => p.classList.toggle('on', Number(p.dataset.a) < aiWins));
  }
  function banner(text) { const b = el(stage, 'dd-banner'); if (b) b.textContent = text; }

  function aiRoll() {
    let a = randInt(1, 6), b = randInt(1, 6);
    if (diff === 'experienced' && a + b <= 5) { a = randInt(1, 6); b = randInt(1, 6); }
    if (diff === 'expert' && a + b <= 7) { a = Math.max(a, randInt(1, 6)); b = Math.max(b, randInt(1, 6)); }
    return [a, b];
  }

  function roll() {
    if (busy || !active) return;
    busy = true;
    el(stage, 'dd-roll').disabled = true;
    el(stage, 'dd-consequence').innerHTML = '';
    const p = [randInt(1, 6), randInt(1, 6)];
    const a = aiRoll();
    banner('Dice are rolling…');
    ctx.audio.sfx.card();
    let ticks = 0;
    anim = setInterval(() => {
      setDice('dd-player-dice', randInt(1, 6), randInt(1, 6));
      setDice('dd-ai-dice', randInt(1, 6), randInt(1, 6));
      ticks++;
      if (ticks >= 9) {
        clearInterval(anim); anim = null;
        settle(p, a);
      }
    }, 85);
  }

  function settle(p, a) {
    round++;
    setDice('dd-player-dice', p[0], p[1]);
    setDice('dd-ai-dice', a[0], a[1]);
    const pt = p[0] + p[1], at = a[0] + a[1];
    el(stage, 'dd-player-total').textContent = String(pt);
    el(stage, 'dd-ai-total').textContent = String(at);
    flashEl(el(stage, pt >= at ? 'dd-player-side' : 'dd-ai-side'), 'pulse');
    ctx.audio.sfx.card();

    if (pt === at) {
      banner(`TIE AT ${pt}. Nobody bleeds this round. Roll again.`);
      busy = false;
      const btn = el(stage, 'dd-roll');
      btn.disabled = false;
      btn.textContent = 'ROLL AGAIN';
      return;
    }
    if (pt > at) {
      playerWins++;
      paintTrack();
      banner(`YOU WIN ROUND ${round}: ${pt} to ${at}. Lola pays up.`);
      ctx.audio.sfx.win();
      if (playerWins >= 2) return finish(true, 'TWO ROUNDS TAKEN');
      later(() => { busy = false; const b = el(stage, 'dd-roll'); b.disabled = false; b.textContent = 'ROLL NEXT ROUND'; }, 650);
    } else {
      aiWins++;
      paintTrack();
      const c = loseConsequence(gameId, Math.min(3, round));
      ctx.audio.sfx.cut();
      shake(stage);
      banner(`LOLA WINS ROUND ${round}: ${at} to ${pt}. The house collects.`);
      el(stage, 'dd-consequence').innerHTML = consequenceMarkup(c);
      if (aiWins >= 2) return finish(false, 'LOLA TAKES THE MATCH', c);
      later(() => { busy = false; const b = el(stage, 'dd-roll'); b.disabled = false; b.textContent = 'ROLL NEXT ROUND'; }, 1100);
    }
  }

  function consequenceMarkup(c) {
    return `<div class="xcon" style="--c:${c.color}"><div class="xcon-icon">${c.icon}</div><div><div class="xcon-title">${c.label}</div><div class="xcon-effect">${c.effect}</div><div class="xcon-detail">${c.detail}</div><div class="xcon-health">HEALTH ${c.health} / 100</div></div></div>`;
  }

  function finish(won, heading, lastC = null) {
    active = false;
    busy = true;
    el(stage, 'dd-roll').disabled = true;
    ctx.record(gameId, won, won ? PAYOUT : 0);
    if (won) {
      result(stage, ui, {
        gameId, won: true, heading, payout: PAYOUT,
        text: `Two rounds to you. ${ui.gambler.loseLine}`,
        onAgain: () => start(),
      });
    } else {
      result(stage, ui, {
        gameId, won: false, heading,
        text: `Lola's dice run hotter tonight. ${ui.gambler.winLine}`,
        consequence: lastC || undefined,
        onAgain: () => start(),
      });
    }
  }

  function start() {
    playerWins = 0; aiWins = 0; round = 0; busy = false; active = true;
    paintTrack();
    setDice('dd-player-dice', 1, 1);
    setDice('dd-ai-dice', 1, 1);
    el(stage, 'dd-player-total').textContent = '—';
    el(stage, 'dd-ai-total').textContent = '—';
    el(stage, 'dd-consequence').innerHTML = '';
    const btn = el(stage, 'dd-roll');
    btn.disabled = false;
    btn.textContent = 'ROLL DICE';
    banner('Roll the dice. Highest total takes the round.');
    ui.setStatus('ROUND 1');
  }

  el(stage, 'dd-roll').onclick = () => { ctx.audio.sfx.click(); ui.setStatus(`ROUND ${Math.min(3, round + 1)} · BEST OF 3`); roll(); };

  intro(stage, ui, {
    gameId,
    text: 'Roll two dice against Lola. Highest total wins the round. A lost round gives you a random fictional injury. First to two rounds takes the match.',
    rules: '<b>Win match:</b> +$120 · <b>Lost round:</b> fictional injury, stakes rise each round.',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => {
    active = false;
    timers.forEach(clearTimeout);
    if (anim) clearInterval(anim);
  };
}
