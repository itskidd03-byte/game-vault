// VIP Championship — three private rounds against Madame Vey. One loss ends the run.
import * as state from './state.js';
import { effects, frame, el, intro, result, eliminationConsequence, consequenceHtml, diceHtml, flashEl, shake, randInt } from './exp-common.js';

const ROUNDS = ['THE HOUSE DICE', 'THE HOUSE COIN', 'THE HOUSE TEST'];

export function mountVipChampionship(stage, ctx) {
  const gameId = 'vipchampionship';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xvip-layout">
      <div class="xvip-velvet">
        <div class="xvip-crest">♛</div>
        <div class="xlabel">MADAME VEY'S PRIVATE TABLE</div>
        <div class="xvip-rounds" id="vp-rounds">
          ${ROUNDS.map((r, i) => `<div class="xvip-round" data-r="${i}"><b>${i + 1}</b><span>${r}</span></div>`).join('')}
        </div>
        <div class="xvip-stage" id="vp-stage">
          <div class="xvip-big" id="vp-big">♛</div>
          <div class="xvip-msg" id="vp-msg">Press BEGIN to sit at the velvet table.</div>
        </div>
        <div class="xbanner" id="vp-banner">Three rounds. One loss and the house removes you.</div>
        <div class="xvip-controls" id="vp-controls"></div>
        <div class="xcon-slot" id="vp-consequence"></div>
      </div>
    </div>
  `);

  let active = false, roundIdx = 0, phase = 'idle', busy = false;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  function banner(t) { el(stage, 'vp-banner').textContent = t; }
  function msg(t) { el(stage, 'vp-msg').textContent = t; }
  function controls(html) { el(stage, 'vp-controls').innerHTML = html; }
  function paintRounds(done) {
    stage.querySelectorAll('.xvip-round').forEach((r, i) => {
      r.classList.toggle('done', i < done);
      r.classList.toggle('now', i === done && active);
    });
  }

  function start() {
    active = true; roundIdx = 0; phase = 'idle'; busy = false;
    el(stage, 'vp-consequence').innerHTML = '';
    ui.setStatus('VIP CHAMPIONSHIP');
    startRound();
  }

  function startRound() {
    if (!active) return;
    phase = ROUNDS[roundIdx];
    paintRounds(roundIdx);
    el(stage, 'vp-big').textContent = '♛';
    ui.setStatus(`ROUND ${roundIdx + 1} / 3 · ${ROUNDS[roundIdx]}`);
    banner(`Round ${roundIdx + 1}: ${ROUNDS[roundIdx]}.`);
    if (roundIdx === 0) {
      msg('Roll two dice against Madame Vey. She rolls loaded dice: her result is the higher of two rolls.');
      controls('<button type="button" class="btn-primary big" id="vp-roll">ROLL THE HOUSE DICE</button>');
      el(stage, 'vp-roll').onclick = () => houseDice();
    } else if (roundIdx === 1) {
      msg('Call the house coin. Madame Vey always calls the opposite side. Guess right or leave.');
      controls(`<button type="button" class="xbet heads" data-call="heads"><b>HEADS</b><small>H</small></button><button type="button" class="xbet tails" data-call="tails"><b>TAILS</b><small>T</small></button>`);
    } else {
      phase = 'wait';
      msg("Don't move. When Madame Vey snaps her fan, press DRAW. You have 620 ms.");
      controls('<button type="button" class="btn-primary big" id="vp-draw">WAIT…</button>');
      el(stage, 'vp-draw').onclick = () => { if (phase === 'wait') early(); else if (phase === 'go') drawNow(); };
      const delay = 1400 + Math.random() * 2400;
      const t = setTimeout(() => { if (active && roundIdx === 2 && phase === 'wait') snapFan(); }, delay);
      timers.push(t);
    }
  }

  function houseDice() {
    if (!active || busy || roundIdx !== 0) return;
    busy = true;
    controls('');
    ctx.audio.sfx.card();
    msg('The dice rattle across the velvet…');
    const p = [randInt(1, 6), randInt(1, 6)];
    const a1 = randInt(1, 6), a2 = randInt(1, 6);
    const a = [Math.max(a1, a2), randInt(1, 6)];
    el(stage, 'vp-big').innerHTML = `<span class="vpdice">${diceHtml(p[0])}${diceHtml(p[1])}</span><span class="vpvs">vs</span><span class="vpdice">${diceHtml(a[0])}${diceHtml(a[1])}</span>`;
    later(() => {
      if (!active) return;
      const pt = p[0] + p[1], at = a[0] + a[1];
      if (pt > at) {
        ctx.audio.sfx.win();
        banner(`You rolled ${pt}. Madame Vey rolled ${at}. You take round 1.`);
        advance();
      } else {
        msg(`You rolled ${pt}. The house rolled ${at}.`);
        eliminated(`The house dice beat your ${pt} with ${at}.`);
      }
    }, 1000);
  }

  function coinCall(side) {
    if (!active || busy || roundIdx !== 1) return;
    busy = true;
    controls('');
    ctx.audio.sfx.card();
    msg('The coin spins on the velvet…');
    later(() => {
      if (!active) return;
      const result = Math.random() < 0.5 ? 'heads' : 'tails';
      if (result === side) {
        ctx.audio.sfx.win();
        el(stage, 'vp-big').textContent = result === 'heads' ? 'H' : 'T';
        banner(`${result.toUpperCase()}. You called it. Round 2 is yours.`);
        advance();
      } else {
        el(stage, 'vp-big').textContent = result === 'heads' ? 'H' : 'T';
        msg(`The coin lands ${result.toUpperCase()}. You called ${side.toUpperCase()}.`);
        eliminated(`The coin landed ${result.toUpperCase()} against your call.`);
      }
    }, 1100);
  }

  function snapFan() {
    if (!active || phase !== 'go') { phase = 'go'; }
    phase = 'go';
    el(stage, 'vp-big').textContent = '🪭';
    flashEl(el(stage, 'vp-big'), 'pulse', 300);
    el(stage, 'vp-draw').textContent = 'DRAW!';
    banner('SNAP! DRAW NOW!');
    el(stage, 'vp-big').dataset.t = String(performance.now());
    ctx.audio.sfx.click();
  }

  function early() {
    if (!active || phase !== 'wait') return;
    eliminated('You moved before the fan snapped. The house calls it a foul.');
  }

  function drawNow() {
    if (!active || phase !== 'go') return;
    const t0 = Number(el(stage, 'vp-big').dataset.t || performance.now());
    const raw = performance.now() - t0 + effects().reactionPenalty;
    const ms = Math.round(raw);
    if (ms <= 620) {
      active = false;
      ctx.audio.sfx.win();
      banner(`DRAW in ${ms} ms! Madame Vey lowers her fan. You are interesting after all.`);
      ui.setStatus('VIP CHAMPION');
      controls('');
      const first = state.unlockCosmetic('blood-tux');
      state.getSave().vip.championships = (state.getSave().vip.championships || 0) + 1;
      state.persist();
      state.checkAutoCosmetics();
      ctx.record(gameId, true, PAYOUT);
      later(() => result(stage, ui, {
        gameId, won: true, heading: 'VIP CHAMPION', payout: PAYOUT,
        text: `You beat Madame Vey in all three private rounds (${ms} ms on the final test). The Blood-Red Tuxedo is yours.`,
        extraHtml: `<div class="xwin-box">RARE COSMETIC UNLOCKED: BLOOD-RED TUXEDO${first ? '' : ' (already owned)'}</div>`,
        onAgain: () => start(),
      }), 900);
    } else {
      eliminated(`Your draw took ${ms} ms. Madame Vey needed 620 ms.`);
    }
  }

  function advance() {
    busy = false;
    roundIdx++;
    if (roundIdx >= 3) {
      active = false;
      return finishChampion();
    }
    msg('Madame Vey nods once. The next round begins.');
    later(startRound, 1000);
  }

  function finishChampion() {
    ctx.record(gameId, true, PAYOUT);
    state.unlockCosmetic('blood-tux');
    state.getSave().vip.championships = (state.getSave().vip.championships || 0) + 1;
    state.persist();
    state.checkAutoCosmetics();
    result(stage, ui, {
      gameId, won: true, heading: 'VIP CHAMPION', payout: PAYOUT,
      text: 'You took all three private rounds. Madame Vey closes her fan. "The house always wins," she says. "Tonight, you were the house."',
      extraHtml: '<div class="xwin-box">RARE COSMETIC UNLOCKED: BLOOD-RED TUXEDO</div>',
      onAgain: () => start(),
    });
  }

  function eliminated(reason) {
    if (!active) return;
    active = false; busy = false; phase = 'done';
    ctx.audio.sfx.lose?.();
    ctx.audio.sfx.cut?.();
    shake(stage, 300);
    const c = eliminationConsequence();
    msg(reason);
    banner('ELIMINATED. The private table goes dark.');
    controls('');
    el(stage, 'vp-consequence').innerHTML = consequenceHtml(c);
    paintRounds(roundIdx);
    ctx.record(gameId, false, 0);
    later(() => result(stage, ui, {
      gameId, won: false, eliminated: true,
      heading: roundIdx === 0 ? 'THE DICE SAID NO' : roundIdx === 1 ? 'THE COIN SAID NO' : 'TOO SLOW FOR THE HOUSE',
      text: `${reason} ${ui.gambler.winLine}`, consequence: c, onAgain: () => start(),
    }), 1000);
  }

  stage.querySelector('.xgame').addEventListener('click', (e) => {
    const b = e.target.closest('.xbet[data-call]');
    if (b) coinCall(b.dataset.call);
  });

  intro(stage, ui, {
    gameId,
    text: 'The private VIP table against Madame Vey. Three rounds: house dice (she loads hers), the house coin (call it right), and the house test (draw when her fan snaps). One loss ends the run and adds a fictional elimination consequence.',
    rules: '<b>Win title:</b> +$1,000 and the Blood-Red Tuxedo cosmetic · <b>One loss:</b> eliminated from the run',
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
