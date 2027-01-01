// Five Card Draw — one exchange, one betting round, showdown vs Milo.
import * as state from './state.js';
import { evaluate7 } from './poker.js';
import { frame, el, intro, result, loseConsequence, consequenceHtml, randInt } from './exp-common.js';

const RANKS = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };

function freshDeck() {
  const deck = [];
  for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) deck.push({ r, s: 'shd c'.replace(' ', '')[s] });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}
function cardHtml(c, i, selected = false) {
  const red = c.s === 'h' || c.s === 'd';
  return `<button type="button" class="pcard ${red ? 'red' : ''} ${selected ? 'selected' : ''}" data-i="${i}"><b>${RANKS[c.r] || c.r}</b><span>${SUITS[c.s]}</span></button>`;
}
function handHtml(cards, { selectable = false, selected = [] } = {}) {
  return cards.map((c, i) => cardHtml(c, i, selected.includes(i))).join('');
}
// Pick indices to discard (0-5) for the AI from its hand and personality.
function aiDiscardPlan(hand, g) {
  const counts = {};
  for (const c of hand) counts[c.r] = (counts[c.r] || 0) + 1;
  const hasFlushDraw = new Set(hand.map((c) => c.s)).size === 2;
  const sorted = hand.map((c, i) => ({ ...c, i })).sort((a, b) => b.r - a.r);
  const keep = new Set();
  for (const c of sorted) if (counts[c.r] >= 2) keep.add(c.i);
  if (keep.size === 0) {
    // keep high cards, and a 4-flush draw if available
    if (hasFlushDraw && g.traits.caution > 0.6) {
      const suitCounts = {};
      hand.forEach((c) => { suitCounts[c.s] = (suitCounts[c.s] || 0) + 1; });
      const bestSuit = Object.entries(suitCounts).sort((a, b) => b[1] - a[1])[0][0];
      hand.forEach((c, i) => { if (c.s === bestSuit) keep.add(i); });
    } else {
      sorted.slice(0, 2).forEach((c) => keep.add(c.i));
    }
  }
  if (keep.size === 5) keep.delete(sorted[sorted.length - 1].i);
  return hand.map((_, i) => i).filter((i) => !keep.has(i));
}

export function mountFiveCardDraw(stage, ctx) {
  const gameId = 'fivecarddraw';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xdraw-table">
      <div class="xdraw-zone">
        <div class="xzone-label"><span id="fd-ai-name">OPPONENT</span> <span id="fd-ai-status">—</span></div>
        <div class="xcards-row" id="fd-ai-cards"></div>
      </div>
      <div class="xdraw-felt">
        <div class="xpot-line">POT <b id="fd-pot">$20</b> · <span id="fd-phase">ANTE PAID</span></div>
        <div class="xdraw-msg" id="fd-msg">Ante is in. Select cards to discard, then draw.</div>
      </div>
      <div class="xdraw-zone">
        <div class="xzone-label">YOU <span id="fd-hand-label">—</span></div>
        <div class="xcards-row" id="fd-player-cards"></div>
      </div>
      <div class="xcon-slot" id="fd-consequence"></div>
      <div class="xactions" id="fd-actions"></div>
    </div>
  `);

  el(stage, 'fd-ai-name').textContent = ui.gambler.name;
  let active = false, phase = 'idle', deck = [], player = [], ai = [], selected = [], pot = 20, aiBet = 0, playerBet = 0;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function msg(t) { el(stage, 'fd-msg').textContent = t; }
  function paint() {
    el(stage, 'fd-player-cards').innerHTML = handHtml(player, { selectable: phase === 'draw', selected });
    el(stage, 'fd-ai-cards').innerHTML = ai.map(() => '<div class="pcard back">◈</div>').join('');
    el(stage, 'fd-pot').textContent = `$${pot}`;
    const p = evaluate7(player), a = evaluate7(ai);
    el(stage, 'fd-hand-label').textContent = phase === 'showdown' || phase === 'over' ? p.name : '';
    el(stage, 'fd-ai-status').textContent = phase === 'showdown' || phase === 'over' ? a.name : '';
  }
  function setActions(html) { el(stage, 'fd-actions').innerHTML = html; }

  function start() {
    active = true; phase = 'draw'; deck = freshDeck();
    player = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    ai = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    selected = []; pot = 20; playerBet = 0; aiBet = 0;
    el(stage, 'fd-consequence').innerHTML = '';
    el(stage, 'fd-phase').textContent = 'DRAW PHASE';
    ui.setStatus('YOUR DRAW');
    paint();
    msg('Tap cards to discard (0–5). Then press DRAW. One exchange, then betting.');
    setActions(`<button type="button" class="btn-primary" id="fd-draw">DRAW</button><button type="button" class="btn-outline" id="fd-standpat">STAND PAT</button>`);
    el(stage, 'fd-draw').onclick = () => doDraw(true);
    el(stage, 'fd-standpat').onclick = () => { selected = []; doDraw(true); };
  }

  function doDraw() {
    if (phase !== 'draw' || !active) return;
    ctx.audio.sfx.card();
    if (selected.length) {
      const keep = player.filter((_, i) => !selected.includes(i));
      const fresh = [];
      for (let i = 0; i < selected.length; i++) fresh.push(deck.pop());
      player = keep.concat(fresh);
    }
    // AI exchange
    const plan = aiDiscardPlan(ai, ui.gambler);
    const keepAi = ai.filter((_, i) => !plan.includes(i));
    for (let i = 0; i < plan.length; i++) keepAi.push(deck.pop());
    ai = keepAi;
    if (plan.length) msg(`You draw ${selected.length}. ${ui.gambler.short} draws ${plan.length}.`);
    else msg(`You draw ${selected.length}. ${ui.gambler.short} stands pat.`);
    selected = [];
    phase = 'betting';
    el(stage, 'fd-phase').textContent = 'BETTING ROUND';
    ui.setStatus('YOUR BET');
    paint();
    later(showBetting, 700);
  }

  function showBetting() {
    if (!active) return;
    msg(`Betting round. Pot $${pot}. Check, or bet $20. ${ui.gambler.short} is watching your hands.`);
    setActions(`<button type="button" class="btn-outline gold" id="fd-check">CHECK</button><button type="button" class="btn-primary" id="fd-bet">BET $20</button>`);
    el(stage, 'fd-check').onclick = () => { ctx.audio.sfx.click(); playerAct('check'); };
    el(stage, 'fd-bet').onclick = () => { ctx.audio.sfx.click(); playerAct('bet'); };
  }

  function playerAct(action) {
    if (phase !== 'betting' || !active) return;
    setActions('');
    const g = ui.gambler;
    const strength = evaluate7(ai).score / 1e7; // crude 0..1
    const bluffing = Math.random() < g.traits.bluff * 0.45;
    const strong = evaluate7(ai).cat >= 2;
    const foldChance = g.traits.caution * (action === 'bet' ? 0.4 : 0.05) * (strong ? 0.1 : 1.2);
    if (action === 'bet') {
      pot += 20; playerBet = 20;
      msg(`You bet $20. ${g.short} thinks…`);
      paint();
    } else {
      msg(`You check. ${g.short} taps the felt…`);
    }
    ctx.audio.sfx.chip?.();
    later(() => {
      if (!active) return;
      if (action === 'bet' && Math.random() < foldChance) {
        // AI folds
        ctx.audio.sfx.win();
        phase = 'over';
        msg(`${g.short} folds. He slides the pot to you.`);
        ctx.record(gameId, true, PAYOUT);
        active = false;
        later(() => result(stage, ui, {
          gameId, won: true, heading: 'MILO FOLDS', payout: PAYOUT,
          text: `Your $20 bet pushed Milo off the hand. ${g.loseLine}`, onAgain: () => start(),
        }), 900);
        return;
      }
      if (action === 'bet' && (bluffing || strong || Math.random() < g.traits.aggr * 0.5)) {
        // AI raises; player must call or fold
        aiBet = 40; pot += 40;
        paint();
        msg(`${g.short} RAISES to $40. Call for $20 more, or fold and take a lighter hit.`);
        phase = 'call';
        setActions(`<button type="button" class="btn-primary" id="fd-call">CALL $20</button><button type="button" class="btn-outline" id="fd-fold">FOLD</button>`);
        el(stage, 'fd-call').onclick = () => { ctx.audio.sfx.chip?.(); el(stage, 'fd-actions').innerHTML = ''; callAndShowdown(); };
        el(stage, 'fd-fold').onclick = () => { ctx.audio.sfx.click(); foldHand(); };
        return;
      }
      // AI checks or calls
      if (action === 'bet') { pot += 20; msg(`${g.short} calls your $20.`); }
      paint();
      later(showdown, 800);
    }, 800);
  }

  function callAndShowdown() {
    if (!active) return;
    pot += 20; playerBet += 20;
    msg(`You call $20. Total pot $${pot}. Showdown.`);
    paint();
    later(showdown, 800);
  }

  function showdown() {
    if (!active || phase === 'over') return;
    phase = 'showdown';
    const p = evaluate7(player);
    const a = evaluate7(ai);
    el(stage, 'fd-phase').textContent = 'SHOWDOWN';
    ui.setStatus('SHOWDOWN');
    paint();
    if (p.score > a.score) {
      ctx.audio.sfx.win();
      msg(`Your ${p.name} beats ${a.name}. Pot is yours.`);
      finish(true, `Your ${p.name} beats ${ui.gambler.short}'s ${a.name}.`);
    } else if (p.score === a.score) {
      msg(`Split pot. Both showed ${p.name}. No consequence.`);
      ctx.audio.sfx.chip?.();
      active = false;
      later(() => result(stage, ui, {
        gameId, won: false, heading: 'SPLIT POT', text: `Both hands came in as ${p.name}. Milo shrugs and pushes your ante back. No consequence.`,
        onAgain: () => start(),
      }), 800);
      // draw is not recorded as a loss
    } else {
      ctx.audio.sfx.cut();
      msg(`${ui.gambler.short} shows ${a.name}. Your ${p.name} is not enough.`);
      finish(false, `${ui.gambler.short} shows ${a.name} against your ${p.name}.`, { cat: a.cat });
    }
  }

  function foldHand() {
    if (!active || phase !== 'call') return;
    active = false;
    ctx.audio.sfx.cut();
    const c = loseConsequence(gameId, 1);
    msg('You fold. The house still charges a seat fee in pain.');
    el(stage, 'fd-consequence').innerHTML = consequenceHtml(c);
    ctx.record(gameId, false, 0);
    later(() => result(stage, ui, {
      gameId, won: false, heading: 'YOU FOLDED', text: `${ui.gambler.winLine} Folding only costs you a little skin.`,
      consequence: c, onAgain: () => start(),
    }), 900);
  }

  function finish(won, text) {
    active = false;
    phase = 'over';
    ctx.record(gameId, won, won ? PAYOUT : 0);
    if (won) {
      later(() => result(stage, ui, {
        gameId, won: true, heading: 'POT COLLECTED', payout: PAYOUT, text, onAgain: () => start(),
      }), 1100);
    } else {
      const c = loseConsequence(gameId, 1);
      el(stage, 'fd-consequence').innerHTML = consequenceHtml(c);
      later(() => result(stage, ui, {
        gameId, won: false, heading: 'HAND LOST', text, consequence: c, onAgain: () => start(),
      }), 1100);
    }
  }

  stage.querySelector('.xgame').addEventListener('click', (e) => {
    const c = e.target.closest('.pcard[data-i]');
    if (!c || phase !== 'draw' || !active) return;
    const i = Number(c.dataset.i);
    if (selected.includes(i)) selected = selected.filter((x) => x !== i);
    else if (selected.length < 5) selected.push(i);
    ctx.audio.sfx.click();
    paint();
    el(stage, 'fd-msg').textContent = selected.length ? `Discarding ${selected.length} card${selected.length === 1 ? '' : 's'}. Press DRAW.` : 'Tap cards to discard, or stand pat.';
  });

  intro(stage, ui, {
    gameId,
    text: 'Five cards each. Tap any cards you want to replace, press DRAW, and Milo exchanges too. Then one betting round: check or bet $20. Milo may fold, call or raise. The best five-card poker hand takes the pot.',
    rules: '<b>Win pot:</b> +$150 · <b>Lose at showdown:</b> fictional injury · <b>Fold to a raise:</b> lighter consequence',
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
