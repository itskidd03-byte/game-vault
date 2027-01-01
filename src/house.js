// THE HOUSE — the mysterious 16th game. A random room, forced to INSANE, with a hidden jackpot.
import { MIND_ORDER, MONEY_ORDER } from './exp2-data.js';
import { state, pick, el } from './exp2-common.js';
import { attachRoomStage } from './roomstage.js';

const POOL = [...MIND_ORDER, ...MONEY_ORDER];

export function mountHouse(stage, ctx) {
  let childCleanup = null;
  let opened = false;
  let chosen = pick(POOL);
  const info = state.GAME_INFO[chosen];

  function drawDoor() {
    stage.innerHTML = `
      <div class="xgame x-house">
        <div class="xroom-bg"></div>
        <div class="xroom-inner">
          <div class="house-intro">
            <div class="house-door">
              <div class="house-door-glow"></div>
              <div class="house-door-panel"><span>?</span></div>
              <div class="house-door-panel"><span>?</span></div>
            </div>
            <div class="kicker">THE HOUSE · 16TH GAME · HIDDEN TABLE</div>
            <h2 class="xtitle">THE HOUSE</h2>
            <p class="xline">“The doors pick the game. You do not get to choose.”</p>
            <p>The House reaches into the vault and chooses one of the Mind Room or Money Room tables. It never tells you which one until the doors open. The difficulty is forced to INSANE and hidden from you. The payout is multiplied by eight, plus a ${state.formatMoney(4000)} house bonus.</p>
            <div class="xrules">One random room · forced INSANE difficulty · jackpot = 8× payout + ${state.formatMoney(4000)}. One loss and the house keeps its money.</div>
            <div class="house-picks">${POOL.length} possible rooms · ${state.getSave().exp2.houseWins || 0} house wins so far</div>
            <div class="xcard-actions">
              <button type="button" class="btn-primary big" id="house-open">OPEN THE DOORS</button>
              <button type="button" class="btn-outline" id="house-leave">BACK TO VAULT</button>
            </div>
            <div class="xdisclaimer">Fictional, stylized consequences. No real harm.</div>
          </div>
        </div>
      </div>`;
    attachRoomStage(stage, 'house');
    const openBtn = el(stage, 'house-open');
    const leaveBtn = el(stage, 'house-leave');
    if (openBtn) openBtn.onclick = () => openDoors();
    if (leaveBtn) leaveBtn.onclick = () => document.getElementById('btn-game-back')?.click();
  }

  function openDoors() {
    if (opened) return;
    opened = true;
    chosen = pick(POOL);
    let houseCtx = {
      ...ctx,
      house: true,
      record(game, win, amount = 0) {
        if (game === 'house') return ctx.record('house', win, amount);
        if (win) return ctx.record('house', true, Math.round(amount * 8) + 4000);
        return ctx.record('house', false, 0);
      },
    };
    stage.innerHTML = '';
    try {
      childCleanup = ctx.mountModule(chosen, houseCtx);
    } catch (err) {
      console.error('THE HOUSE failed to open', err);
      stage.innerHTML = `<div class="mg"><div class="result-card lose"><h2>THE DOORS JAMMED</h2><p>${String(err && err.message ? err.message : err)}</p><div class="mg-actions"><button class="btn-primary" id="house-err-back">BACK TO VAULT</button></div></div></div>`;
      const b = el(stage, 'house-err-back'); if (b) b.onclick = () => document.getElementById('btn-game-back')?.click();
      return;
    }
    // Prepend the house banner inside the mounted room.
    const inner = stage.querySelector('.xroom-inner');
    if (inner) {
      const banner = document.createElement('div');
      banner.className = 'house-banner';
      banner.innerHTML = `<b>THE HOUSE</b><span>MYSTERY ROOM · FORCED INSANE · JACKPOT 8× + ${state.formatMoney(4000)}</span>`;
      inner.prepend(banner);
    }
    // Secretly select the hardest difficulty (last difficulty button) and begin.
    const diffs = stage.querySelectorAll('.xdiff');
    if (diffs.length) diffs[diffs.length - 1].click();
    const start = stage.querySelector('#x-start');
    if (start) start.click();
    else {
      // If the room has no intro, make sure the room is visible.
      const ov = el(stage, 'x-overlay'); if (ov) ov.classList.add('hidden');
    }
  }

  drawDoor();
  return () => { if (typeof childCleanup === 'function') { try { childCleanup(); } catch { /* noop */ } } stage.innerHTML = ''; };
}
