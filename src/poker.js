// Texas Hold'em vs AI gamblers. Every losing hand faces the six-chamber revolver (fictional).
import { sfx } from './audio.js';
import { recordMeeting, memoryLine } from './gamblers.js';
import { applyElimination } from './consequences.js';
import * as world from './world.js';
import * as living from './living.js';

const SUITS = ['s', 'h', 'd', 'c'];
const RANK_TEXT = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const SUIT_ICON = { s: '♠', h: '♥', d: '♦', c: '♣' };
const PAYOUT = 300;
const START_STACK = 600;
const SB = 10;
const BB = 20;

export const AI_ROSTER = [
  { name: "VERA 'ICE' KRUPIN", style: 'Aggressive shark', aggr: 0.78, bluff: 0.24, tight: 0.32 },
  { name: "MILO 'RAT' FINCH", style: 'Cautious bluffer', aggr: 0.32, bluff: 0.44, tight: 0.58 },
];

function makeDeck() {
  const d = [];
  for (let r = 2; r <= 14; r++) for (const s of SUITS) d.push({ r, s });
  return d;
}
function shuffle(d) {
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
function rankText(r) {
  return RANK_TEXT[r] || String(r);
}
function cardHtml(card, hidden = false, small = false) {
  if (hidden) return `<div class="playing-card back ${small ? 'small' : ''}">?</div>`;
  const red = card.s === 'h' || card.s === 'd';
  return `<div class="playing-card ${red ? 'red' : ''} ${small ? 'small' : ''}"><span class="rank">${rankText(card.r)}</span><span class="suit">${SUIT_ICON[card.s]}</span></div>`;
}

// ---------- Hand evaluation (best 5 of 7) ----------
function score5(cards) {
  const vals = cards.map((c) => c.r).sort((a, b) => b - a);
  const suits = cards.map((c) => c.s);
  const flush = suits.every((s) => s === suits[0]);
  // straight
  const uniq = [...new Set(vals)];
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
    else if (uniq[0] === 14 && uniq[1] === 5) straightHigh = 5; // wheel
  }
  const counts = new Map();
  for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const shape = groups.map((g) => g[1]).join('');
  const kick = groups.map((g) => g[0]);
  let cat;
  if (flush && straightHigh) cat = 8;
  else if (shape === '41') cat = 7;
  else if (shape === '32') cat = 6;
  else if (flush) cat = 5;
  else if (straightHigh) cat = 4;
  else if (shape === '311') cat = 3;
  else if (shape === '221') cat = 2;
  else if (shape === '2111') cat = 1;
  else cat = 0;
  // Category must dominate kickers: 1,000,000 per category, then up to 5 base-15 kickers.
  let kickScore = 0;
  for (let i = 0; i < 5; i++) kickScore = kickScore * 15 + (kick[i] || 0);
  const detail = cat === 8 || cat === 4 ? straightHigh * 10000 : kickScore;
  const score = cat * 1000000 + detail;
  return { score, cat, straightHigh };
}

const HANDS = ['HIGH CARD', 'PAIR', 'TWO PAIR', 'THREE OF A KIND', 'STRAIGHT', 'FLUSH', 'FULL HOUSE', 'FOUR OF A KIND', 'STRAIGHT FLUSH'];

export function evaluate7(cards) {
  if (!cards || cards.length < 5) return { score: 0, cat: -1, name: '—', best: cards || [] };
  let best = null;
  const n = cards.length;
  if (n === 5) best = { ...score5(cards), best: cards };
  else {
    for (let a = 0; a < n - 4; a++)
      for (let b = a + 1; b < n - 3; b++)
        for (let c = b + 1; c < n - 2; c++)
          for (let d = c + 1; d < n - 1; d++)
            for (let e = d + 1; e < n; e++) {
              const combo = [cards[a], cards[b], cards[c], cards[d], cards[e]];
              const s = score5(combo);
              if (!best || s.score > best.score) best = { ...s, best: combo };
            }
  }
  return { ...best, name: HANDS[best.cat] || '—' };
}

// Preflop strength 0..1
function preflopStrength(hole) {
  const [a, b] = hole[0].r >= hole[1].r ? hole : [hole[1], hole[0]];
  let s = (a.r + b.r) / 28;
  if (a.r === b.r) s += 0.28 + a.r / 80;
  if (a.s === b.s) s += 0.08;
  if (a.r - b.r === 1) s += 0.07;
  return Math.max(0, Math.min(1, s));
}

function postflopStrength(hole, board) {
  const ev = evaluate7([...hole, ...board]);
  let s = ev.cat / 8;
  if (ev.cat === 0) s = Math.max(0, s + 0.22 + (hole[0].r + hole[1].r) / 90);
  return Math.min(1, s);
}

export function decideAI({ hole, board, street, toCall, pot, minRaise, stack, bet, personality, raiseCount }) {
  const p = personality;
  const strength = street === 0 ? preflopStrength(hole) : postflopStrength(hole, board);
  const rnd = Math.random();
  const cheap = toCall <= pot * 0.18;
  const bluffing = rnd < p.bluff * (street === 0 ? 0.8 : 0.55);
  const aggro = Math.random() < p.aggr;
  const canRaise = stack > toCall + BB && raiseCount < 4;

  if (toCall === 0) {
    if (canRaise && (strength > 0.52 + p.tight * 0.2 || bluffing || (aggro && strength > 0.38))) {
      const size = Math.max(BB, Math.min(stack, Math.round((pot * (0.5 + Math.random() * 0.5) + BB) / 10) * 10));
      return { type: 'raise', amount: bet + size };
    }
    return { type: 'check' };
  }

  const potOdds = toCall / (pot + toCall + toCall || 1);
  let wantCall = strength > potOdds * 0.85 + p.tight * 0.16 || cheap && strength > 0.25 || bluffing && toCall <= BB * 2;
  if (strength < 0.2 && !cheap && !bluffing) wantCall = false;

  if (wantCall && canRaise && strength > 0.62 && aggro && rnd < p.aggr * 0.75) {
    const size = Math.max(minRaise, Math.min(stack - toCall, Math.round((pot * 0.65 + BB) / 10) * 10));
    const amount = bet + size;
    if (amount <= stack + bet) return { type: 'raise', amount };
  }
  if (wantCall) {
    if (toCall >= stack) return { type: 'allin' };
    return { type: 'call' };
  }
  return { type: 'fold' };
}

// Export for tests.
export const _test = { makeDeck, shuffle, preflopStrength, postflopStrength };

export function mountPoker(stage, ctx) {
  let stacks = [START_STACK, START_STACK];
  let aiIndex = 0;
  let ai = AI_ROSTER[aiIndex];
  let handNo = 0;
  let buttonPlayer = true;

  let deck = [];
  let hole = { p: [], ai: [] };
  let board = [];
  let street = 0;
  let pot = 0;
  let bets = [0, 0];
  let currentBet = 0;
  let lastRaise = BB;
  let acted = { p: false, ai: false };
  let raiseCount = 0;
  let toAct = null;
  let phase = 'idle'; // 'betting' | 'roulette' | 'over'
  let handOver = false;
  let aiTimer = null;
  let bubble = '';
  let logLine = 'Welcome to the table.';
  let roulette = null;
  let aiThinking = false;

  stage.innerHTML = `
    <div class="mg poker-wrap">
      <div class="poker-stage">
        <div class="poker-felt">
          <div class="poker-pot">POT <b id="pk-pot">$0</b> · <span id="pk-hand">HAND 1</span> · BLINDS 10 / 20</div>
          <div class="cards-row poker-board" id="pk-board"></div>
          <div class="mg-sub" id="pk-phase">PRE-FLOP</div>
        </div>
        <div class="poker-seats">
          <div class="poker-seat" id="pk-seat-p">
            <div class="seat-head"><div>YOU<small>HUMAN · STACK <span class="seat-stack" id="pk-stack-p">$600</span></small></div><div class="seat-stack" id="pk-bet-p"></div></div>
            <div class="cards-row" id="pk-hole-p"></div>
            <div class="seat-bet" id="pk-action-p"></div>
          </div>
          <div class="poker-seat" id="pk-seat-ai">
            <div class="seat-head"><div><span id="pk-ai-name">VERA</span><small id="pk-ai-style">AGGRESSIVE SHARK</small></div><div style="text-align:right"><div class="seat-stack" id="pk-stack-ai">$600</div><div class="seat-bet" id="pk-bet-ai" style="min-height:0"></div></div></div>
            <div class="cards-row" id="pk-hole-ai"></div>
            <div class="seat-bet" id="pk-action-ai"></div>
            <div class="ai-bubble" id="pk-bubble"></div>
          </div>
        </div>
      </div>
      <div class="poker-controls" id="pk-controls"></div>
      <div class="mg-status" id="pk-status">—</div>
      <div class="mg-small" id="pk-info">Win the match: +$${PAYOUT}. Each losing hand faces the revolver. Sure you want to sit down?</div>
    </div>
  `;
  const el = (id) => stage.querySelector('#' + id);
  const controls = el('pk-controls');

  function aiLabel(n = aiIndex) {
    return AI_ROSTER[n]?.name || 'AI';
  }
  function updateSeats() {
    el('pk-ai-name').textContent = ai.name;
    el('pk-ai-style').textContent = `${ai.style} · OPPONENT ${aiIndex + 1}/2`;
    el('pk-stack-p').textContent = `$${Math.max(0, stacks[0])}`;
    el('pk-stack-ai').textContent = `$${Math.max(0, stacks[1])}`;
    el('pk-pot').textContent = `$${pot}`;
    el('pk-hand').textContent = `HAND ${handNo}`;
    el('pk-bet-p').textContent = bets[0] ? `BET $${bets[0]}` : '';
    el('pk-bet-ai').textContent = bets[1] ? `BET $${bets[1]}` : '';
    el('pk-seat-p').classList.toggle('active', phase === 'betting' && toAct === 'p');
    el('pk-seat-ai').classList.toggle('active', phase === 'betting' && toAct === 'ai');
    el('pk-bubble').textContent = bubble;
    el('pk-board').innerHTML = board.map((c) => cardHtml(c)).join('');
    el('pk-hole-p').innerHTML = hole.p.map((c) => cardHtml(c, false, true)).join('');
    const reveal = phase === 'showdown' || handOver;
    el('pk-hole-ai').innerHTML = hole.ai.map((c) => cardHtml(c, !reveal, true)).join('');
    el('pk-status').innerHTML = logLine;
  }

  function renderControls() {
    if (phase !== 'betting') {
      controls.innerHTML = '';
      return;
    }
    if (toAct !== 'p' || aiThinking) {
      controls.innerHTML = `<div class="mg-small" style="letter-spacing:.14em">${aiThinking ? `${ai.name} IS THINKING…` : '…'}</div>`;
      return;
    }
    const toCall = Math.max(0, currentBet - bets[0]);
    const canCheck = toCall === 0;
    const maxRaiseTo = stacks[0] + bets[0];
    const minRaiseTo = Math.min(maxRaiseTo, currentBet + Math.max(lastRaise, BB));
    const canRaise = maxRaiseTo > minRaiseTo;
    const defaultRaise = Math.min(maxRaiseTo, Math.max(minRaiseTo, Math.round((pot + currentBet * 2 + BB) / 10) * 10));
    controls.innerHTML = `
      <div class="mg-actions">
        <button class="btn-outline" id="pk-fold" type="button">FOLD</button>
        <button class="btn-primary" id="pk-call" type="button">${canCheck ? 'CHECK' : `CALL $${Math.min(toCall, stacks[0])}`}</button>
        <button class="btn-outline" id="pk-allin" type="button">ALL IN $${stacks[0]}</button>
      </div>
      ${canRaise ? `<div class="raise-box">
        <span class="mg-small">RAISE TO</span>
        <input type="range" id="pk-raise-slider" min="${minRaiseTo}" max="${maxRaiseTo}" step="10" value="${defaultRaise}" />
        <span class="raise-val" id="pk-raise-val">$${defaultRaise}</span>
        <button class="btn-outline gold" id="pk-raise" type="button">RAISE</button>
      </div>` : ''}
    `;
    controls.querySelector('#pk-fold').onclick = () => doPlayerAction({ type: 'fold' });
    controls.querySelector('#pk-call').onclick = () => doPlayerAction({ type: canCheck ? 'check' : 'call' });
    controls.querySelector('#pk-allin').onclick = () => doPlayerAction({ type: 'allin' });
    if (canRaise) {
      const slider = controls.querySelector('#pk-raise-slider');
      const val = controls.querySelector('#pk-raise-val');
      slider.oninput = () => { val.textContent = `$${slider.value}`; };
      controls.querySelector('#pk-raise').onclick = () => doPlayerAction({ type: 'raise', amount: Number(slider.value) });
    }
  }

  // ---------- Hand flow ----------
  function startMatch() {
    stacks = [START_STACK, START_STACK];
    aiIndex = 0;
    ai = AI_ROSTER[aiIndex];
    handNo = 0;
    buttonPlayer = true;
    phase = 'idle';
    nextHand();
  }

  function nextHand() {
    if (phase === 'over') return;
    handNo += 1;
    deck = shuffle(makeDeck());
    hole = { p: [deck.pop(), deck.pop()], ai: [deck.pop(), deck.pop()] };
    board = [];
    street = 0;
    pot = 0;
    bets = [0, 0];
    currentBet = 0;
    lastRaise = BB;
    acted = { p: false, ai: false };
    raiseCount = 0;
    handOver = false;
    aiThinking = false;
    bubble = bubbleFor('start');
    logLine = `Hand ${handNo}. Blinds 10 / 20.`;
    phase = 'betting';
    // Blinds
    if (buttonPlayer) {
      postBlind(0, SB);
      postBlind(1, BB);
      toAct = 'p';
    } else {
      postBlind(1, SB);
      postBlind(0, BB);
      toAct = 'ai';
    }
    currentBet = BB;
    sfx.shuffle();
    setTimeout(() => { sfx.card(); sfx.card(); }, 120);
    updateSeats();
    renderControls();
    if (toAct === 'ai') scheduleAI();
  }

  function postBlind(who, amt) {
    const pay = Math.min(amt, stacks[who]);
    stacks[who] -= pay;
    bets[who] += pay;
  }

  function bubbleFor(mode) {
    const lines = {
      start: [`${ai.name.split(' ')[0]} cracks their knuckles.`, `${ai.name.split(' ')[0]} watches your hands.`, `${ai.name.split(' ')[0]} slides chips forward.`],
      win: [`${ai.name.split(' ')[0]} smiles. Cold.`, `"House luck," says ${ai.name.split(' ')[0]}.`],
      lose: [`${ai.name.split(' ')[0]}'s eye twitches.`, `${ai.name.split(' ')[0]} swallows hard.`, `Sweat on ${ai.name.split(' ')[0]}'s brow.`],
      fear: [`${ai.name.split(' ')[0]} stares at the revolver.`, `${ai.name.split(' ')[0]}'s hand shakes over the grip.`, `${ai.name.split(' ')[0]} whispers a prayer.`],
      bold: [`${ai.name.split(' ')[0]} spins the cylinder like a pro.`, `${ai.name.split(' ')[0]} winks at you.`],
    };
    const arr = lines[mode] || lines.start;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function doPlayerAction(action) {
    if (phase !== 'betting' || toAct !== 'p' || aiThinking) return;
    sfx.click();
    living.notePlayerAction(action.type);
    applyAction('p', action);
  }

  // Adaptive personality: merges the AI's base style with legitimate history against the player.
  function adaptivePersonality() {
    const id = aiIndex === 0 ? 'vera' : 'milo';
    const prof = living.aiProfile(id);
    if (!prof || !prof.traits) return ai;
    return {
      ...ai,
      aggr: Math.max(0.2, Math.min(0.85, prof.traits.aggr)),
      bluff: Math.max(0.08, Math.min(0.65, prof.traits.bluff)),
      tight: Math.max(0.3, Math.min(0.62, prof.traits.tight)),
    };
  }

  function applyAction(who, action) {
    if (handOver || phase !== 'betting') return;
    const other = who === 'p' ? 'ai' : 'p';
    const toCall = Math.max(0, currentBet - bets[who]);
    let label = '';

    if (action.type === 'fold') {
      label = who === 'p' ? 'YOU FOLD' : 'AI FOLDS';
      logLine = who === 'p' ? `<b>You fold.</b> ${ai.name} takes the pot.` : `<b>${ai.name} folds.</b> You take the pot.`;
      handOver = true;
      sfx.card();
      awardPot(other, `${who === 'p' ? 'You fold' : ai.name + ' folds'}`);
      return;
    }

    if (action.type === 'check') {
      label = 'CHECK';
      acted[who] = true;
      sfx.chip();
    } else if (action.type === 'call') {
      const pay = Math.min(toCall, stacks[who]);
      stacks[who] -= pay;
      bets[who] += pay;
      acted[who] = true;
      label = pay > 0 ? `CALL $${pay}` : 'CHECK';
      sfx.chip();
    } else if (action.type === 'allin') {
      const maxTo = stacks[who] + bets[who];
      const pay = stacks[who];
      const prevBet = currentBet;
      stacks[who] -= pay;
      bets[who] += pay;
      if (bets[who] > currentBet) {
        lastRaise = Math.max(BB, bets[who] - prevBet);
        currentBet = bets[who];
        acted[other] = false;
        raiseCount++;
      }
      acted[who] = true;
      label = `ALL IN $${bets[who]}`;
      void maxTo;
      sfx.chip();
    } else if (action.type === 'raise') {
      const raiseTo = Math.min(action.amount, stacks[who] + bets[who]);
      const pay = raiseTo - bets[who];
      const prevBet = currentBet;
      if (pay <= 0 || raiseTo <= currentBet) {
        // treat as call/check
        if (toCall > 0) {
          const callPay = Math.min(toCall, stacks[who]);
          stacks[who] -= callPay;
          bets[who] += callPay;
        }
        acted[who] = true;
        label = 'CALL';
      } else {
        stacks[who] -= pay;
        bets[who] += pay;
        lastRaise = Math.max(BB, bets[who] - prevBet);
        currentBet = bets[who];
        acted[other] = false;
        acted[who] = true;
        raiseCount++;
        label = bets[who] >= stacks[who] + bets[who] - 0 ? `RAISE $${bets[who]}` : `RAISE TO $${bets[who]}`;
        sfx.chip();
      }
    }
    el('pk-action-' + who).textContent = label;
    if (who === 'p') el('pk-action-p').textContent = label;
    if (!aiThinking) updateSeats();
    afterAction(who);
  }

  function afterAction(who) {
    if (handOver) return;
    const other = who === 'p' ? 'ai' : 'p';
    const betEq = bets[0] === bets[1];
    const allIn = stacks[0] === 0 || stacks[1] === 0;

    // Does the other player still need to act?
    const otherMustAct = !acted[other] && (bets[other] < currentBet || !acted[other] && (bets[0] !== bets[1] || !betEq));
    if (!betEq || !acted[other]) {
      // Action passes to the other player when they owe chips or have not acted since the last raise.
      if (!(betEq && acted[other])) {
        toAct = other;
        if (other === 'ai') scheduleAI();
        else { aiThinking = false; }
        updateSeats();
        renderControls();
        return;
      }
    }
    void otherMustAct;
    // Both have acted and matched bets (or one is all-in facing no call)
    if (allIn && !betEq) {
      // All-in for less: refund the unmatched excess to the bigger bettor.
      const hi = bets[0] > bets[1] ? 0 : 1;
      const lo = 1 - hi;
      if (stacks[lo] === 0) {
        const diff = bets[hi] - bets[lo];
        stacks[hi] += diff;
        bets[hi] -= diff;
      }
    }
    if (bets[0] !== bets[1]) {
      toAct = bets[0] < bets[1] ? 'p' : 'ai';
      if (stacks[toAct] === 0) {
        // cannot call, all-in already; finish round
      } else {
        if (toAct === 'ai') scheduleAI();
        updateSeats();
        renderControls();
        return;
      }
    }
    finishStreet();
  }

  function finishStreet() {
    pot += bets[0] + bets[1];
    bets = [0, 0];
    currentBet = 0;
    lastRaise = BB;
    acted = { p: false, ai: false };
    raiseCount = 0;
    toAct = null;
    if (street >= 3) {
      showdown();
      return;
    }
    // Check for all-in: run out the board
    const allIn = stacks[0] === 0 || stacks[1] === 0;
    street += 1;
    if (street === 1) board.push(deck.pop(), deck.pop(), deck.pop());
    else board.push(deck.pop());
    sfx.card();
    const names = ['PRE-FLOP', 'FLOP', 'TURN', 'RIVER'];
    updateSeats();
    if (allIn) {
      // run out the rest immediately
      if (street < 3) {
        setTimeout(runOut, 550);
      } else {
        setTimeout(showdown, 650);
      }
      return;
    }
    logLine = `${names[street]}. ${street === 0 ? '' : 'Betting open.'}`;
    toAct = buttonPlayer ? 'ai' : 'p';
    updateSeats();
    renderControls();
    if (toAct === 'ai') scheduleAI();
  }

  function runOut() {
    if (handOver || phase !== 'betting') return;
    while (street < 3) {
      street += 1;
      if (street === 1) board.push(deck.pop(), deck.pop(), deck.pop());
      else board.push(deck.pop());
    }
    updateSeats();
    setTimeout(showdown, 800);
  }

  function scheduleAI() {
    if (handOver || phase !== 'betting') return;
    aiThinking = true;
    toAct = 'ai';
    updateSeats();
    renderControls();
    const delay = 650 + Math.random() * 800;
    aiTimer = setTimeout(() => {
      aiTimer = null;
      if (handOver || phase !== 'betting') return;
      aiThinking = false;
      const toCall = Math.max(0, currentBet - bets[1]);
      const minRaise = Math.max(BB, lastRaise);
      const decision = decideAI({
        hole: hole.ai,
        board,
        street,
        toCall,
        pot: pot + bets[0] + bets[1],
        minRaise,
        stack: stacks[1],
        bet: bets[1],
        personality: adaptivePersonality(),
        raiseCount,
      });
      let act = decision;
      if (act.type === 'call' && toCall >= stacks[1]) act = { type: 'allin' };
      applyAction('ai', act);
      if (!handOver) updateSeats();
    }, delay);
  }

  function awardPot(winner, why) {
    if (phase === 'over') return;
    const total = pot + bets[0] + bets[1];
    pot = 0;
    bets = [0, 0];
    stacks[winner] += total;
    phase = 'showdown';
    const loser = winner === 'p' ? 'ai' : 'p';
    updateSeats();
    logLine = `${why}. <b>${winner === 'p' ? 'You take' : ai.name + ' takes'} $${total}.</b>`;
    updateSeats();
    renderControls();
    setTimeout(() => startRoulette(loser), 1100);
  }

  function showdown() {
    if (handOver || phase === 'over') return;
    if (bets[0] || bets[1]) {
      pot += bets[0] + bets[1];
      bets = [0, 0];
    }
    const pe = evaluate7([...hole.p, ...board]);
    const ae = evaluate7([...hole.ai, ...board]);
    phase = 'showdown';
    handOver = true;
    let winner;
    let tie = false;
    if (pe.score > ae.score) winner = 'p';
    else if (ae.score > pe.score) winner = 'ai';
    else { winner = 'p'; tie = true; }
    const total = pot;
    if (tie) {
      stacks[0] += Math.floor(total / 2);
      stacks[1] += total - Math.floor(total / 2);
    } else {
      stacks[winner] += total;
    }
    pot = 0;
    updateSeats();
    const pName = pe.name;
    const aName = ae.name;
    if (tie) {
      logLine = `SHOWDOWN: both have ${pName}. Pot split.`;
      updateSeats();
      setTimeout(() => {
        if (stacks[0] <= 0 || stacks[1] <= 0) {
          endMatch(false);
        } else nextHand();
      }, 1600);
      return;
    }
    logLine = `SHOWDOWN: your ${pName} vs ${ai.name}'s ${aName}. <b>${winner === 'p' ? 'You win' : ai.name + ' wins'} $${total}.</b>`;
    bubble = bubbleFor(winner === 'p' ? 'lose' : 'win');
    updateSeats();
    renderControls();
    setTimeout(() => startRoulette(winner === 'p' ? 'ai' : 'p'), 1500);
  }

  // ---------- Russian Roulette ----------
  const CHAMBERS = 6;
  function revolverSvg() {
    return `
      <svg class="revolver-svg" viewBox="0 0 300 180" aria-hidden="true">
        <defs>
          <radialGradient id="metal" cx="35%" cy="30%">
            <stop offset="0" stop-color="#8e959e"/><stop offset="0.5" stop-color="#444a52"/><stop offset="1" stop-color="#1b1e22"/>
          </radialGradient>
        </defs>
        <!-- barrel -->
        <rect x="48" y="48" width="150" height="34" rx="8" fill="url(#metal)" stroke="#0d0e10" stroke-width="3"/>
        <rect x="56" y="42" width="22" height="46" rx="4" fill="#2c3036" stroke="#0d0e10" stroke-width="2"/>
        <rect x="178" y="46" width="14" height="38" rx="4" fill="#1a1d20"/>
        <!-- frame -->
        <path d="M150 78 L232 78 L236 128 L150 128 Z" fill="url(#metal)" stroke="#0d0e10" stroke-width="3"/>
        <!-- grip -->
        <path d="M205 120 L250 120 L238 178 L188 178 Z" fill="#4a2c17" stroke="#160c07" stroke-width="3"/>
        <path d="M213 132 L242 132" stroke="#2b170c" stroke-width="2"/>
        <path d="M210 146 L240 146" stroke="#2b170c" stroke-width="2"/>
        <!-- trigger guard -->
        <path d="M168 122 Q180 150 198 140" fill="none" stroke="#2a2e33" stroke-width="5"/>
        <path d="M186 124 L190 140" stroke="#8e959e" stroke-width="4"/>
        <!-- cylinder -->
        <g transform="translate(165 98)">
          <g class="cyl" id="pk-cyl">
            <circle r="38" fill="url(#metal)" stroke="#0d0e10" stroke-width="4"/>
            ${Array.from({ length: CHAMBERS }, (_, i) => {
              const a = (i / CHAMBERS) * Math.PI * 2;
              return `<circle cx="${(Math.sin(a) * 21).toFixed(1)}" cy="${(-Math.cos(a) * 21).toFixed(1)}" r="8" fill="#0a0b0c" stroke="#2e3338" stroke-width="2"/>`;
            }).join('')}
            <circle r="7" fill="#8e959e" stroke="#0d0e10" stroke-width="2"/>
          </g>
        </g>
      </svg>
    `;
  }

  function startRoulette(loser) {
    phase = 'roulette';
    renderControls();
    const isPlayer = loser === 'p';
    const name = isPlayer ? 'YOU' : ai.name;
    roulette = { loser, spun: false, fired: false, result: null };
    bubble = bubbleFor(isPlayer ? 'win' : 'fear');
    if (isPlayer) logLine = 'You lost the hand. The revolver is on the table.';
    else logLine = `${ai.name} lost the hand. The revolver slides across the felt.`;
    updateSeats();
    const modal = document.createElement('div');
    modal.className = 'result-box';
    modal.id = 'pk-roulette';
    modal.innerHTML = `
      <div class="result-card" style="width:min(480px,calc(94 * var(--vw, 1vw)))">
        <div class="kicker">RUSSIAN ROULETTE · ONE BULLET IN SIX</div>
        <h2 style="font-size:22px">${isPlayer ? 'YOUR TURN' : name + "'S TURN"}</h2>
        <div class="roulette-scene">
          <div class="revolver">${revolverSvg()}<div class="gun-flash" id="pk-flash"></div></div>
          <div class="mg-status" id="pk-rl-text">Spinning the cylinder…</div>
        </div>
        <div class="result-payout" id="pk-rl-result" style="min-height:22px"></div>
        <div class="mg-actions" id="pk-rl-actions"></div>
      </div>
    `;
    stage.appendChild(modal);
    const cyl = modal.querySelector('#pk-cyl');
    const text = modal.querySelector('#pk-rl-text');
    const resultLine = modal.querySelector('#pk-rl-result');
    const actions = modal.querySelector('#pk-rl-actions');
    sfx.spin();
    // Spin the cylinder with a random settle rotation
    const spins = 2 + Math.floor(Math.random() * 3);
    cyl.style.transform = `rotate(${spins * 360 + Math.floor(Math.random() * 360)}deg)`;
    cyl.classList.add('spinning');
    setTimeout(() => {
      if (!roulette) return;
      roulette.spun = true;
      text.textContent = isPlayer ? 'The cylinder stops. One live round in six. Pull the trigger.' : `${name} raises the revolver…`;
      if (isPlayer) {
        actions.innerHTML = `<button class="btn-primary" id="pk-pull" type="button">PULL TRIGGER</button>`;
        actions.querySelector('#pk-pull').onclick = pullTrigger;
      } else {
        actions.innerHTML = `<div class="mg-small">Watching ${name}…</div>`;
        setTimeout(pullTrigger, 1700);
      }
    }, 1500);
  }

  function pullTrigger() {
    if (!roulette || roulette.fired || phase !== 'roulette') return;
    roulette.fired = true;
    const modal = stage.querySelector('#pk-roulette');
    if (!modal) return;
    const isPlayer = roulette.loser === 'p';
    const name = isPlayer ? 'YOU' : ai.name;
    const actions = modal.querySelector('#pk-rl-actions');
    const text = modal.querySelector('#pk-rl-text');
    const resultLine = modal.querySelector('#pk-rl-result');
    actions.innerHTML = '';
    const bullet = Math.random() < 1 / CHAMBERS;
    roulette.result = bullet ? 'bang' : 'click';
    if (bullet) {
      sfx.gunshot();
      const flash = modal.querySelector('#pk-flash');
      if (flash) flash.classList.add('on');
      const fl = document.getElementById('flash');
      if (fl) { fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 220); }
      if (isPlayer) {
        text.textContent = 'BANG. The chamber was live.';
        resultLine.textContent = 'YOU ARE ELIMINATED';
        sfx.lose();
        bubble = bubbleFor('bold');
        applyElimination('poker');
        const fl2 = document.getElementById('flash');
        if (fl2) { fl2.classList.add('on'); setTimeout(() => fl2.classList.remove('on'), 260); }
        setTimeout(() => { closeRoulette(); endMatch(false, 'The vault keeps its cash.'); }, 2200);
      } else {
        text.textContent = `BANG. ${name}'s chair scrapes back. The gambler slumps out of sight.`;
        resultLine.textContent = `${name} ELIMINATED`;
        bubble = 'The seat is empty. Chips scatter across the felt.';
        world.recordConsequence('poker', { type: 'elimination', label: 'GAMBLER ELIMINATED' });
        setTimeout(() => {
          closeRoulette();
          nextOpponent();
        }, 2300);
      }
    } else {
      sfx.dry();
      setTimeout(() => sfx.heartbeat(), 220);
      if (isPlayer) {
        text.textContent = 'CLICK. Empty chamber. You breathe again.';
        resultLine.textContent = 'YOU SURVIVED';
        bubble = bubbleFor('win');
      } else {
        text.textContent = `CLICK. Empty chamber. ${name} laughs, too loud.`;
        resultLine.textContent = `${name} SURVIVED`;
        bubble = bubbleFor('bold');
      }
      setTimeout(() => {
        closeRoulette();
        // If a player is broke after surviving, the house fronts a short stack.
        if (stacks[0] < BB) stacks[0] = 200;
        if (stacks[1] < BB) stacks[1] = 200;
        nextHand();
      }, 1900);
    }
  }

  function closeRoulette() {
    const modal = stage.querySelector('#pk-roulette');
    if (modal) modal.remove();
    roulette = null;
  }

  function nextOpponent() {
    if (phase === 'over') return;
    if (aiIndex + 1 < AI_ROSTER.length) {
      aiIndex += 1;
      ai = AI_ROSTER[aiIndex];
      stacks[1] = START_STACK;
      bubble = bubbleFor('start');
      logLine = `${ai.name} takes the empty seat. Fresh stack: $${START_STACK}.`;
      sfx.shuffle();
      nextHand();
    } else {
      endMatch(true, 'Both gamblers are gone. The table is yours.');
    }
  }

  function endMatch(won, message) {
    if (phase === 'over') return;
    phase = 'over';
    handOver = true;
    aiThinking = false;
    if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
    closeRoulette();
    renderControls();
    const gId = aiIndex === 0 ? 'vera' : 'milo';
    recordMeeting(gId, won, 'poker');
    if (won) {
      ctx.record('poker', true, PAYOUT);
      sfx.win();
    } else {
      ctx.record('poker', false, 0);
      sfx.lose();
    }
    const box = document.createElement('div');
    box.className = 'result-box';
    box.innerHTML = `
      <div class="result-card ${won ? '' : 'lose'}">
        <div class="kicker">POKER &amp; ROULETTE</div>
        <h2>${won ? 'TABLE CLEARED' : 'ELIMINATED'}</h2>
        <p>${message}</p>
        <p class="xmem-note">${memoryLine(aiIndex === 0 ? 'vera' : 'milo', 'poker')}</p>
        <div class="result-payout">${won ? `+$${PAYOUT} EARNED` : 'NO PAYOUT'}</div>
        <div class="mg-actions">
          <button class="btn-primary" id="pk-again" type="button">SIT DOWN AGAIN</button>
          <button class="btn-outline" id="pk-leave" type="button">BACK TO VAULT</button>
        </div>
      </div>
    `;
    stage.appendChild(box);
    box.querySelector('#pk-again').onclick = () => { box.remove(); phase = 'idle'; startMatch(); };
    box.querySelector('#pk-leave').onclick = () => ctx.exit();
  }

  function leave() {
    if (phase === 'betting' || phase === 'roulette') {
      // Walking away ends the match without a recorded loss.
      phase = 'over';
      if (aiTimer) clearTimeout(aiTimer);
    }
  }

  el('pk-info').innerHTML = `Win the match: +$${PAYOUT}. Each losing hand faces the revolver. <button class="btn-outline" id="pk-leave-top" type="button" style="margin-left:8px">LEAVE TABLE</button>`;
  el('pk-leave-top').onclick = () => ctx.exit();

  startMatch();

  return () => {
    if (aiTimer) clearTimeout(aiTimer);
    leave();
  };
}
