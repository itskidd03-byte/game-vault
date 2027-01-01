// Double or Nothing — call the coin, double the pot or cash out before the streak breaks.
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, consequenceHtml } from './exp-common.js';

const POT_STEPS = [15, 30, 60, 120, 240];

export function mountDoubleOrNothing(stage, ctx) {
  const gameId = 'doubleornothing';
  const ui = frame(stage, gameId, `
    <div class="xcoin-layout">
      <div class="xcoin-scene">
        <div class="xcoin" id="dn-coin"><div class="xcoin-face heads">H</div><div class="xcoin-face tails">T</div></div>
        <div class="xcoin-shadow"></div>
        <div class="xcoin-result" id="dn-result">CALL THE COIN</div>
      </div>
      <div class="xcoin-side">
        <div class="xlabel">POT ON THE TABLE</div>
        <div class="xpot" id="dn-pot">$15</div>
        <div class="xlabel">PICK A SIDE</div>
        <div class="xbet-row xcoin-bets">
          <button type="button" class="xbet heads" data-side="heads"><b>HEADS</b><small>H</small></button>
          <button type="button" class="xbet tails" data-side="tails"><b>TAILS</b><small>T</small></button>
        </div>
        <div class="xbanner" id="dn-banner">Call the coin. Win and the pot doubles. Lose and the house collects.</div>
        <div class="xcon-slot" id="dn-consequence"></div>
        <div class="xactions" id="dn-actions"></div>
      </div>
    </div>
  `);

  let active = false, flipping = false, level = 0, side = null, streak = 0;
  let coinRotation = 0;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function potNow() { return POT_STEPS[Math.min(level, POT_STEPS.length - 1)]; }
  function banner(t) { el(stage, 'dn-banner').textContent = t; }
  function renderActions() {
    const host = el(stage, 'dn-actions');
    if (!active) { host.innerHTML = ''; return; }
    if (level === 0) {
      host.innerHTML = `<button type="button" class="btn-primary big" id="dn-flip" ${side ? '' : 'disabled'}>${side ? `FLIP FOR $${potNow()}` : 'PICK HEADS OR TAILS'}</button>`;
    } else {
      host.innerHTML = `
        <button type="button" class="btn-primary" id="dn-cash">CASH OUT $${potNow()}</button>
        ${level < POT_STEPS.length - 1 ? `<button type="button" class="btn-outline gold" id="dn-double">DOUBLE OR NOTHING</button>` : ''}
        ${level === POT_STEPS.length - 1 ? '<div class="xsmall">MAX POT REACHED — CASH OUT OR LOSE IT ALL</div>' : ''}
      `;
    }
    const flip = el(stage, 'dn-flip');
    if (flip) flip.onclick = () => { ctx.audio.sfx.click(); doFlip(false); };
    const cash = el(stage, 'dn-cash');
    if (cash) cash.onclick = () => { ctx.audio.sfx.chip?.(); cashOut(); };
    const dbl = el(stage, 'dn-double');
    if (dbl) dbl.onclick = () => { ctx.audio.sfx.click(); doFlip(true); };
  }
  function paintBets() {
    stage.querySelectorAll('.xbet[data-side]').forEach((b) => b.classList.toggle('active', b.dataset.side === side));
  }
  function paintPot() {
    el(stage, 'dn-pot').textContent = `$${potNow()}`;
    el(stage, 'dn-pot').classList.remove('bump');
    void el(stage, 'dn-pot').offsetWidth;
    el(stage, 'dn-pot').classList.add('bump');
  }

  function doFlip(isDouble) {
    if (flipping || !active) return;
    if (level === 0 && !side) return;
    if (isDouble && !side) { banner('Pick HEADS or TAILS again before you flip.'); return; }
    flipping = true;
    el(stage, 'dn-consequence').innerHTML = '';
    const call = side;
    const resultSide = Math.random() < 0.5 ? 'heads' : 'tails';
    const coin = el(stage, 'dn-coin');
    coinRotation += 720 + (resultSide === 'heads' ? 0 : 180);
    coin.style.transition = 'transform 1.25s cubic-bezier(.2,.7,.2,1)';
    coin.style.transform = `rotateY(${coinRotation}deg)`;
    const label = isDouble ? 'Double or nothing…' : 'The coin is in the air…';
    banner(label);
    el(stage, 'dn-result').textContent = '…';
    ctx.audio.sfx.card();
    later(() => {
      flipping = false;
      const right = resultSide === call;
      el(stage, 'dn-result').textContent = resultSide.toUpperCase();
      if (right) {
        streak++;
        level++;
        ctx.audio.sfx.win();
        paintPot();
        banner(`IT'S ${resultSide.toUpperCase()}! You called it. Pot is now $${potNow()}. ${ui.gambler.short} watches the pile grow.`);
        el(stage, 'dn-result').textContent = `${resultSide.toUpperCase()} · WIN`;
        renderActions();
        ui.setStatus(`STREAK ${streak} · POT $${potNow()}`);
      } else {
        // Lost flip: consequence severity rises with how high the player climbed.
        ctx.audio.sfx.cut();
        ctx.audio.sfx.lose?.();
        const sev = Math.min(3, 1 + Math.floor(level / 2));
        const c = loseConsequence(gameId, sev);
        el(stage, 'dn-result').textContent = `${resultSide.toUpperCase()} · LOST`;
        banner(`IT'S ${resultSide.toUpperCase()}. The coin turns its back. The pot is gone and the house sends its collector.`);
        el(stage, 'dn-consequence').innerHTML = consequenceHtml(c);
        ctx.record(gameId, false, 0);
        active = false;
        ui.setStatus('POT LOST');
        later(() => {
          result(stage, ui, {
            gameId, won: false, heading: 'DOUBLE OR NOTHING', 
            text: `You called ${call} and lost at a $${potNow()} pot after ${streak} win${streak === 1 ? '' : 's'}. ${ui.gambler.winLine}`,
            consequence: c, onAgain: () => start(),
          });
        }, 1500);
      }
    }, 1350);
  }

  function cashOut() {
    if (!active || flipping) return;
    const pay = potNow();
    active = false;
    ctx.record(gameId, true, pay);
    ctx.audio.sfx.win();
    result(stage, ui, {
      gameId, won: true, heading: 'CASHED OUT CLEAN', payout: pay,
      text: `You walked with $${pay} after ${streak} correct call${streak === 1 ? '' : 's'}. ${ui.gambler.loseLine}`,
      onAgain: () => start(),
    });
  }

  function start() {
    active = true; flipping = false; level = 0; side = null; streak = 0;
    el(stage, 'dn-consequence').innerHTML = '';
    el(stage, 'dn-result').textContent = 'CALL THE COIN';
    paintPot();
    paintBets();
    renderActions();
    banner('Pick HEADS or TAILS. Win the flip and the pot doubles. Cash out before the coin turns.');
    ui.setStatus('CALL THE COIN');
  }

  stage.querySelector('.xgame').addEventListener('click', (e) => {
    const b = e.target.closest('.xbet[data-side]');
    if (!b || !active || flipping) return;
    side = b.dataset.side;
    ctx.audio.sfx.click();
    paintBets();
    renderActions();
    el(stage, 'dn-banner').textContent = `You called ${side.toUpperCase()}. Flip when ready.`;
  });

  intro(stage, ui, {
    gameId,
    text: 'Call the coin and flip. Each correct call doubles the pot: $15, $30, $60, $120, $240. You can cash out after any win. One wrong call loses the pot and gives you a fictional consequence that gets heavier the higher you climbed.',
    rules: 'Cash out any time before the coin turns.',
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
