// Liar's Dice — five hidden dice each, raise the bid or call the mask a liar.
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, consequenceHtml, diceHtml, randInt } from './exp-common.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const FACE_NAMES = { 1: 'ONE', 2: 'TWO', 3: 'THREE', 4: 'FOUR', 5: 'FIVE', 6: 'SIX' };

export function mountLiarsDice(stage, ctx) {
  const gameId = 'liarsdice';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xliar-layout">
      <div class="xliar-side">
        <div class="xzone-label"><span id="ld-ai-name">HEX</span> <span id="ld-ai-count">5 dice under the cup</span></div>
        <div class="xcards-row" id="ld-ai-dice"></div>
      </div>
      <div class="xdraw-felt">
        <div class="xliar-bid" id="ld-bid">NO BID YET</div>
        <div class="xdraw-msg" id="ld-msg">Roll the dice. Then make the first bid.</div>
      </div>
      <div class="xliar-side">
        <div class="xzone-label">YOUR DICE</div>
        <div class="xcards-row" id="ld-player-dice"></div>
      </div>
      <div class="xliar-controls">
        <label class="xfield">COUNT <select id="ld-count">${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select></label>
        <label class="xfield">FACE <select id="ld-face">${[1, 2, 3, 4, 5, 6].map((f) => `<option value="${f}">${f} × ${FACE_NAMES[f]}</option>`).join('')}</select></label>
        <button type="button" class="btn-primary" id="ld-bid-btn">BID</button>
        <button type="button" class="btn-outline gold" id="ld-liar-btn" disabled>CALL LIAR!</button>
      </div>
      <div class="xcon-slot" id="ld-consequence"></div>
    </div>
  `);

  el(stage, 'ld-ai-name').textContent = ui.gambler.name;
  let diff = 'experienced';
  let active = false, phase = 'idle', player = [], ai = [];
  let bid = null; // {count, face, by:'p'|'ai'}
  let lastBidder = null;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function msg(t) { const m = el(stage, 'ld-msg'); if (m) m.textContent = t; }
  function countFace(dice, face) { return dice.filter((d) => d === face).length; }
  function paint(showAi = false) {
    el(stage, 'ld-player-dice').innerHTML = player.map((d) => diceHtml(d)).join('');
    el(stage, 'ld-ai-dice').innerHTML = ai.map((d) => diceHtml(d, showAi ? '' : 'hidden-die')).join('');
    el(stage, 'ld-bid').innerHTML = bid ? `<b>${bid.count} × ${FACE_NAMES[bid.face]}</b> <small>${bid.by === 'p' ? 'YOUR BID' : ui.gambler.short + ' BID'}</small>` : 'NO BID YET';
    el(stage, 'ld-liar-btn').disabled = !(active && bid && bid.by === 'ai');
    el(stage, 'ld-bid-btn').disabled = !(active && (phase === 'player-open' || phase === 'player-raise'));
    const cSel = el(stage, 'ld-count'), fSel = el(stage, 'ld-face');
    cSel.disabled = !(active && (phase === 'player-open' || phase === 'player-raise'));
    fSel.disabled = cSel.disabled;
    if (phase === 'player-raise' && bid) {
      // default valid raise: same face, one more die
      cSel.value = String(Math.min(10, bid.count + 1));
      fSel.value = String(bid.face);
    }
  }
  function validRaise(count, face) {
    if (!bid) return count >= 1 && count <= 10;
    return count > bid.count || (count === bid.count && face > bid.face);
  }

  function start() {
    active = true; phase = 'player-open'; bid = null; lastBidder = null;
    player = Array.from({ length: 5 }, () => randInt(1, 6));
    ai = Array.from({ length: 5 }, () => randInt(1, 6));
    el(stage, 'ld-consequence').innerHTML = '';
    el(stage, 'ld-count').value = '2';
    el(stage, 'ld-face').value = '1';
    ctx.audio.sfx.card();
    paint(false);
    msg('Your dice are showing. Make the opening bid: a count and a face.');
    ui.setStatus('YOUR BID');
  }

  function playerBid() {
    if (!active || !(phase === 'player-open' || phase === 'player-raise')) return;
    const count = Number(el(stage, 'ld-count').value);
    const face = Number(el(stage, 'ld-face').value);
    if (!validRaise(count, face)) {
      msg(`Raise higher than ${bid.count} × ${FACE_NAMES[bid.face]}. Add a die, or raise the face at the same count.`);
      return;
    }
    ctx.audio.sfx.click();
    bid = { count, face, by: 'p' };
    phase = 'ai-turn';
    paint(false);
    msg(`You bid ${count} × ${FACE_NAMES[face]}. ${ui.gambler.short} lifts the cup a fraction…`);
    ui.setStatus(`${ui.gambler.short.toUpperCase()} THINKS`);
    later(aiTurn, 1000);
  }

  function aiTurn() {
    if (!active || phase !== 'ai-turn' || !bid) return;
    const g = ui.gambler;
    const own = countFace(ai, bid.face);
    const expected = own + (5 / 6); // expected count among player's 5 dice
    // How sceptical the gambler is, tuned by difficulty and caution.
    const diffBias = diff === 'beginner' ? 0.4 : diff === 'experienced' ? 0.0 : -0.35;
    const tolerance = 0.7 + g.traits.caution * 0.8 + diffBias;
    const mustChallenge = bid.count >= 10;
    const likelyLie = bid.count > expected + tolerance;
    const challengeChance = likelyLie ? 0.85 : Math.max(0, 0.12 + (bid.count - expected) * 0.12 + (g.traits.caution - 0.5) * 0.2);
    if (mustChallenge || Math.random() < challengeChance) {
      return reveal('ai');
    }
    // Choose a raise: usually same face +1, sometimes higher face
    let count = Math.min(10, bid.count + 1);
    let face = bid.face;
    if (Math.random() < g.traits.bluff * 0.5 && count > 1) {
      face = Math.min(6, bid.face + 1);
      if (face === bid.face) face = bid.face;
      if (face > bid.face) count = bid.count; // same count, higher face is a valid raise
      else { face = bid.face; count = Math.min(10, bid.count + 1); }
    }
    if (count === bid.count && face === bid.face) { count = Math.min(10, bid.count + 1); }
    if (count > 10 || !validRaise(count, face)) return reveal('ai');
    bid = { count, face, by: 'ai' };
    phase = 'player-raise';
    paint(false);
    msg(`${g.short} bids ${count} × ${FACE_NAMES[face]}. Raise the bid, or call LIAR!`);
    ui.setStatus('RAISE OR CALL LIAR');
  }

  function callLiar() {
    if (!active || !bid || bid.by !== 'ai') return;
    ctx.audio.sfx.click();
    phase = 'reveal';
    paint(false);
    msg('You slam the table. "LIAR!" The cups come off…');
    later(() => reveal('p'), 700);
  }

  // challenger: who called the previous bid a lie.
  function reveal(challenger) {
    if (!active || !bid || phase === 'reveal-done') return;
    phase = 'reveal-done';
    el(stage, 'ld-liar-btn').disabled = true;
    el(stage, 'ld-bid-btn').disabled = true;
    const bidCopy = { ...bid };
    const actual = countFace(player, bidCopy.face) + countFace(ai, bidCopy.face);
    paint(true);
    ctx.audio.sfx.card();
    const bidTrue = actual >= bidCopy.count;
    const playerWon = challenger === 'p' ? bidTrue : !bidTrue;
    const g = ui.gambler;
    msg(`${bidCopy.count} × ${FACE_NAMES[bidCopy.face]} was bid. The cups show ${actual} × ${FACE_NAMES[bidCopy.face]}. ${bidTrue ? 'The bid was TRUE.' : 'The bid was a LIE.'}`);
    ui.setStatus(bidTrue ? 'BID WAS TRUE' : 'BID WAS A LIE');
    if (playerWon) {
      ctx.audio.sfx.win();
      active = false;
      ctx.record(gameId, true, PAYOUT);
      later(() => result(stage, ui, {
        gameId, won: true, heading: challenger === 'p' ? 'LIAR CAUGHT' : 'YOUR BID HOLDS', payout: PAYOUT,
        text: `${actual} dice showed ${FACE_NAMES[bidCopy.face]}. ${g.loseLine}`, onAgain: () => start(),
      }), 1300);
    } else {
      ctx.audio.sfx.cut();
      active = false;
      const c = loseConsequence(gameId, 1);
      el(stage, 'ld-consequence').innerHTML = consequenceHtml(c);
      ctx.record(gameId, false, 0);
      later(() => result(stage, ui, {
        gameId, won: false, heading: challenger === 'p' ? 'FALSE ACCUSATION' : 'CAUGHT LYING',
        text: `${actual} dice showed ${FACE_NAMES[bidCopy.face]} against a bid of ${bidCopy.count}. ${g.winLine}`,
        consequence: c, onAgain: () => start(),
      }), 1300);
    }
  }

  el(stage, 'ld-bid-btn').onclick = playerBid;
  el(stage, 'ld-liar-btn').onclick = callLiar;

  intro(stage, ui, {
    gameId,
    text: 'You and Hex each roll five dice. You see only your dice. Bids claim how many dice of one face are on the table in total. Raise the bid (higher count, or same count with a higher face) or call LIAR on Hex. If the bid was true, the challenger loses. If it was a lie, the bidder loses.',
    rules: '<b>Win round:</b> +$140 · <b>Lose challenge or get caught:</b> fictional injury',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
