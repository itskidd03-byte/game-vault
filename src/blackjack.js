// Twenty-One: blackjack vs an animated dealer. Every losing hand costs a finger (fictional).
import { sfx } from './audio.js';
import * as state from './state.js';
import * as world from './world.js';
import { playConsequence } from './consequence-theater.js';

const SUITS = ['s', 'h', 'd', 'c'];
const RANKS = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const SUIT_ICON = { s: '♠', h: '♥', d: '♦', c: '♣' };
const PAYOUT = 120;
const MAX_FINGERS = 5;
const REMOVAL_ORDER = [4, 3, 2, 1, 0]; // pinky, ring, middle, index, thumb

function makeShoe() {
  const shoe = [];
  for (let d = 0; d < 6; d++) {
    for (let r = 2; r <= 14; r++) for (const s of SUITS) shoe.push({ r, s });
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

export function handTotal(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.r === 14) { total += 11; aces++; }
    else if (c.r >= 10) total += 10;
    else total += c.r;
  }
  let soft = aces > 0;
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  soft = aces > 0 && total <= 21;
  return { total, soft };
}

function cardHtml(card, hidden = false) {
  if (hidden) return `<div class="playing-card back">?</div>`;
  const red = card.s === 'h' || card.s === 'd';
  return `<div class="playing-card ${red ? 'red' : ''}"><span class="rank">${RANKS[card.r] || card.r}</span><span class="suit">${SUIT_ICON[card.s]}</span></div>`;
}

function handSvg() {
  // A left hand: default = intact. Removed fingers hide and leave a bloodied stump.
  const finger = (id, d, transform = '', fingerPath, stump) => `
    <g class="finger" data-finger="${id}" ${transform ? `transform="${transform}"` : ''}>
      ${fingerPath}
    </g>
    <g class="blood-drip" data-stump="${id}" ${transform ? `transform="${transform}"` : ''}>
      ${stump}
    </g>`;
  return `
  <svg class="hand-svg" id="bj-hand" viewBox="0 0 240 240" aria-label="Your left hand">
    <defs>
      <linearGradient id="skinG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e0b38d"/><stop offset="1" stop-color="#b98460"/>
      </linearGradient>
      <linearGradient id="bloodG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a11414"/><stop offset="1" stop-color="#4d0707"/>
      </linearGradient>
    </defs>
    <!-- wrist / forearm -->
    <path d="M78 240 L80 188 L164 188 L166 240 Z" fill="#4a3a30"/>
    <path d="M82 196 L162 196" stroke="#2b211b" stroke-width="4"/>
    <!-- palm -->
    <path d="M74 100 Q72 62 104 58 L150 58 Q180 64 176 102 L170 186 Q166 206 128 206 Q86 206 80 184 Z" fill="url(#skinG)" stroke="#7a5038" stroke-width="3"/>
    <!-- palm creases -->
    <path d="M100 120 Q124 132 152 118" fill="none" stroke="#9b6c4c" stroke-width="2.5" opacity="0.8"/>
    <path d="M96 150 Q126 162 160 146" fill="none" stroke="#9b6c4c" stroke-width="2.2" opacity="0.65"/>
    ${finger(
      1, '',
      '',
      `<rect x="76" y="18" width="26" height="92" rx="12" fill="url(#skinG)" stroke="#7a5038" stroke-width="3"/>
       <rect x="83" y="28" width="12" height="17" rx="6" fill="#f3d7c2" opacity="0.8"/>`,
      `<ellipse cx="89" cy="70" rx="12" ry="7" fill="url(#bloodG)"/><path d="M89 74 Q88 96 90 116" stroke="#8c0f0f" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    )}
    ${finger(
      2, '',
      '',
      `<rect x="105" y="6" width="27" height="100" rx="13" fill="url(#skinG)" stroke="#7a5038" stroke-width="3"/>
       <rect x="112" y="17" width="13" height="18" rx="6" fill="#f3d7c2" opacity="0.8"/>`,
      `<ellipse cx="118" cy="62" rx="13" ry="7" fill="url(#bloodG)"/><path d="M118 66 Q117 92 119 124" stroke="#8c0f0f" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    )}
    ${finger(
      3, '',
      '',
      `<rect x="135" y="16" width="26" height="94" rx="12" fill="url(#skinG)" stroke="#7a5038" stroke-width="3"/>
       <rect x="142" y="26" width="12" height="17" rx="6" fill="#f3d7c2" opacity="0.8"/>`,
      `<ellipse cx="148" cy="68" rx="12" ry="7" fill="url(#bloodG)"/><path d="M148 72 Q149 94 147 118" stroke="#8c0f0f" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    )}
    ${finger(
      4, '',
      '',
      `<rect x="161" y="46" width="23" height="80" rx="11" fill="url(#skinG)" stroke="#7a5038" stroke-width="3"/>
       <rect x="167" y="55" width="11" height="15" rx="5" fill="#f3d7c2" opacity="0.8"/>`,
      `<ellipse cx="172" cy="84" rx="10" ry="6" fill="url(#bloodG)"/><path d="M172 88 Q173 104 171 122" stroke="#8c0f0f" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    )}
    ${finger(
      0, 'rotate(-38 60 130)',
      '',
      `<rect x="44" y="78" width="24" height="74" rx="12" fill="url(#skinG)" stroke="#7a5038" stroke-width="3"/>
       <rect x="50" y="87" width="11" height="15" rx="5" fill="#f3d7c2" opacity="0.8"/>`,
      `<ellipse cx="56" cy="120" rx="11" ry="6.5" fill="url(#bloodG)"/><path d="M56 124 Q54 140 57 154" stroke="#8c0f0f" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    )}
    <g class="blood-splatter" id="bj-splatter" opacity="0">
      <circle cx="120" cy="150" r="12" fill="#7a0d0d" opacity="0.6"/>
      <circle cx="142" cy="164" r="6" fill="#7a0d0d" opacity="0.5"/>
      <circle cx="100" cy="170" r="8" fill="#7a0d0d" opacity="0.4"/>
    </g>
  </svg>`;
}

export function mountBlackjack(stage, ctx) {
  let shoe = makeShoe();
  let fingersLost = Math.min(MAX_FINGERS, state.getSave().fingersLost || 0);
  let player = [];
  let dealer = [];
  let playerDone = false;
  let roundOver = false;
  let busy = true;
  let matchOver = false;
  const timers = new Set();

  stage.innerHTML = `
    <div class="mg bj-wrap">
      <div class="bj-layout">
        <div class="bj-table">
          <div class="bj-zone">
            <div class="dealer-avatar">
              <div class="dealer-face" id="bj-dealer-face"></div>
              <div>
                <div class="bj-zone-title">DEALER <b id="bj-dealer-total">—</b></div>
                <div class="mg-small">HITS SOFT 17 · STANDS ON ALL 17s</div>
              </div>
            </div>
            <div class="cards-row" id="bj-dealer-cards"></div>
          </div>
          <div class="bj-zone">
            <div class="mg-sub" id="bj-msg">SHUFFLING SIX DECKS…</div>
            <div class="mg-small">BET: $25 VIRTUAL · WIN A HAND TO CASH OUT +$${PAYOUT}</div>
          </div>
          <div class="bj-zone">
            <div class="bj-zone-title">YOU <b id="bj-player-total">—</b></div>
            <div class="cards-row" id="bj-player-cards"></div>
          </div>
          <div class="mg-actions" id="bj-actions"></div>
        </div>
        <div class="bj-hand-panel mg-panel">
          <div class="kicker">YOUR LEFT HAND</div>
          ${handSvg()}
          <div class="finger-track" id="bj-pips"></div>
          <div class="mg-status" id="bj-finger-text">5 of 5 fingers.</div>
          <div class="mg-small">Every lost or busted hand costs one finger. Lose all five and you cannot continue.</div>
          <div class="mg-actions"><button class="btn-outline" id="bj-leave" type="button">QUIT TABLE</button></div>
        </div>
      </div>
    </div>
  `;
  const el = (id) => stage.querySelector('#' + id);
  const msg = el('bj-msg');
  const actions = el('bj-actions');

  function later(fn, ms) {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
    return t;
  }
  function clearTimers() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
  }

  function drawCard() {
    if (shoe.length < 15) shoe = makeShoe();
    return shoe.pop();
  }

  function updateHand() {
    const removed = new Set(REMOVAL_ORDER.slice(0, fingersLost));
    for (let i = 0; i < MAX_FINGERS; i++) {
      const f = stage.querySelector(`.finger[data-finger="${i}"]`);
      const s = stage.querySelector(`.blood-drip[data-stump="${i}"]`);
      const gone = removed.has(i);
      if (f) f.classList.toggle('gone', gone);
      if (s) s.classList.toggle('show', gone);
    }
    const svg = el('bj-hand');
    if (svg) {
      svg.classList.toggle('shake', fingersLost >= 2 && fingersLost < MAX_FINGERS);
      const splatter = el('bj-splatter');
      if (splatter) splatter.setAttribute('opacity', String(Math.min(1, fingersLost * 0.22)));
    }
    const pips = el('bj-pips');
    if (pips) {
      pips.innerHTML = Array.from({ length: MAX_FINGERS }, (_, i) => {
        const gone = removed.has(MAX_FINGERS - 1 - i);
        return `<div class="finger-pip ${gone ? 'severed' : ''}"></div>`;
      }).join('');
    }
    el('bj-finger-text').innerHTML = fingersLost === 0
      ? '5 of 5 fingers. Stay sharp.'
      : fingersLost >= MAX_FINGERS
        ? '<b>NO FINGERS LEFT. YOU CANNOT CONTINUE.</b>'
        : `<b>${MAX_FINGERS - fingersLost} of 5 fingers left.</b> The hand will not stop shaking.`;
  }

  function renderCards() {
    const playing = player.length > 0;
    el('bj-player-cards').innerHTML = player.map((c) => cardHtml(c)).join('');
    const reveal = playerDone || roundOver;
    el('bj-dealer-cards').innerHTML = dealer.map((c, i) => cardHtml(c, !reveal && i === 1)).join('');
    const pt = handTotal(player);
    el('bj-player-total').textContent = playing ? (pt.total > 21 ? `${pt.total} BUST` : pt.soft ? `${pt.total} SOFT` : pt.total) : '—';
    if (dealer.length) {
      if (reveal) {
        const dt = handTotal(dealer);
        el('bj-dealer-total').textContent = dt.total > 21 ? `${dt.total} BUST` : dt.soft ? `${dt.total} SOFT` : dt.total;
      } else {
        el('bj-dealer-total').textContent = handTotal([dealer[0]]).total + ' + ?';
      }
    } else el('bj-dealer-total').textContent = '—';
  }

  function showActions(show) {
    if (!show) { actions.innerHTML = ''; return; }
    actions.innerHTML = `
      <button class="btn-primary" id="bj-hit" type="button">HIT</button>
      <button class="btn-outline gold" id="bj-stand" type="button">STAND</button>
      <button class="btn-outline" id="bj-double" type="button">DOUBLE</button>
    `;
    el('bj-hit').onclick = () => playerAct('hit');
    el('bj-stand').onclick = () => playerAct('stand');
    el('bj-double').onclick = () => playerAct('double');
  }

  function startRound() {
    if (matchOver) return;
    if (fingersLost >= MAX_FINGERS) {
      showActions(false);
      msg.innerHTML = '<b>NO FINGERS LEFT.</b> The dealer will not deal to you. Visit the Medical Bay.';
      endMatch(false, 'Five fingers gone. The table is closed to you.');
      return;
    }
    clearTimers();
    busy = true;
    roundOver = false;
    playerDone = false;
    player = [];
    dealer = [];
    showActions(false);
    el('bj-dealer-face').classList.remove('shock');
    msg.textContent = 'DEALING…';
    sfx.shuffle();
    updateHand();
    renderCards();
    const seq = [
      () => { player.push(drawCard()); sfx.card(); renderCards(); },
      () => { dealer.push(drawCard()); sfx.card(); renderCards(); },
      () => { player.push(drawCard()); sfx.card(); renderCards(); },
      () => { dealer.push(drawCard()); sfx.card(); renderCards(); },
    ];
    seq.forEach((fn, i) => later(fn, 280 + i * 380));
    later(() => checkNaturals(), 280 + 4 * 380 + 250);
  }

  function checkNaturals() {
    if (roundOver || matchOver) return;
    const pt = handTotal(player).total;
    const dt = handTotal(dealer).total;
    const playerBJ = pt === 21 && player.length === 2;
    const dealerBJ = dt === 21 && dealer.length === 2;
    if (playerBJ && dealerBJ) {
      roundOver = true;
      playerDone = true;
      renderCards();
      msg.innerHTML = '<b>PUSH.</b> Both have blackjack.';
      later(startRound, 1700);
    } else if (playerBJ) {
      roundOver = true;
      playerDone = true;
      renderCards();
      msg.innerHTML = '<b>BLACKJACK!</b>';
      winRound('Natural twenty-one. The dealer pays up.');
    } else if (dealerBJ) {
      roundOver = true;
      playerDone = true;
      renderCards();
      loseRound('Dealer has blackjack.');
    } else {
      busy = false;
      msg.textContent = 'YOUR MOVE. HIT, STAND OR DOUBLE.';
      showActions(true);
    }
  }

  function playerAct(kind) {
    if (busy || roundOver || matchOver) return;
    sfx.click();
    showActions(false);
    busy = true;
    if (kind === 'hit') {
      player.push(drawCard());
      sfx.card();
      renderCards();
      const t = handTotal(player);
      if (t.total > 21) {
        playerDone = true;
        renderCards();
        loseRound('BUST. Over twenty-one.');
      } else if (t.total === 21) {
        playerDone = true;
        renderCards();
        msg.textContent = 'TWENTY-ONE. Dealer must draw.';
        later(dealerPlay, 650);
      } else {
        later(() => {
          if (roundOver || matchOver) return;
          busy = false;
          msg.textContent = 'HIT OR STAND?';
          showActions(true);
        }, 280);
      }
    } else if (kind === 'double') {
      player.push(drawCard());
      sfx.card();
      playerDone = true;
      renderCards();
      msg.textContent = 'DOUBLE — one card only.';
      later(() => {
        if (roundOver || matchOver) return;
        if (handTotal(player).total > 21) loseRound('BUST on the double.');
        else dealerPlay();
      }, 800);
    } else {
      playerDone = true;
      renderCards();
      dealerPlay();
    }
  }

  function dealerPlay() {
    if (roundOver || matchOver) return;
    playerDone = true;
    renderCards();
    msg.textContent = 'DEALER REVEALS…';
    later(revealStep, 650);
  }

  function revealStep() {
    if (roundOver || matchOver) return;
    renderCards();
    const dt = handTotal(dealer);
    if (dt.total < 17 || (dt.total === 17 && dt.soft)) {
      dealer.push(drawCard());
      sfx.card();
      renderCards();
      later(revealStep, 720);
    } else {
      finishCompare();
    }
  }

  function finishCompare() {
    if (roundOver || matchOver) return;
    roundOver = true;
    renderCards();
    const pt = handTotal(player).total;
    const dt = handTotal(dealer).total;
    if (dt > 21) {
      el('bj-dealer-face').classList.add('shock');
      msg.innerHTML = `<b>DEALER BUSTS WITH ${dt}!</b>`;
      winRound('The dealer went over. You live to spend it.');
    } else if (pt > dt) {
      msg.innerHTML = `<b>YOU WIN ${pt} TO ${dt}.</b>`;
      winRound(`You beat the dealer, ${pt} to ${dt}.`);
    } else if (pt === dt) {
      msg.innerHTML = `<b>PUSH AT ${pt}.</b> No finger lost.`;
      later(startRound, 1500);
    } else {
      msg.innerHTML = `<b>DEALER WINS ${dt} TO ${pt}.</b>`;
      loseRound(`Dealer beats your ${pt} with ${dt}.`);
    }
  }

  function winRound(detail) {
    roundOver = true;
    busy = true;
    showActions(false);
    updateHand();
    sfx.win();
    ctx.record('blackjack', true, PAYOUT);
    later(() => endMatch(true, detail), 900);
  }

  function loseRound(reason) {
    roundOver = true;
    busy = true;
    showActions(false);
    fingersLost = Math.min(MAX_FINGERS, fingersLost + 1);
    state.loseFinger(1);
    const consequence = { label: 'FINGER TAKEN', color: '#ff7a5a', effect: 'Reduced interaction speed' };
    world.recordConsequence('blackjack', { type: 'hand', ...consequence });
    updateHand();
    sfx.cut();
    const svg = el('bj-hand');
    if (svg) {
      svg.classList.remove('shake');
      void svg.getBoundingClientRect();
      svg.classList.add('shake');
    }
    later(() => sfx.pain(), 200);
    const fl = document.getElementById('flash');
    if (fl) { fl.classList.add('on'); later(() => fl.classList.remove('on'), 180); }
    msg.innerHTML = `<b>${reason}</b> One finger for the house.`;
    const seq = playConsequence(stage, 'blackjack', consequence, { autoMs: 2300 });
    seq.then(() => {
      if (!stage.isConnected || matchOver) return;
      if (fingersLost >= MAX_FINGERS) {
        endMatch(false, 'Five fingers gone. The table is closed to you.');
      } else {
        msg.textContent = 'DEALING NEXT HAND…';
        startRound();
      }
    });
  }

  function endMatch(won, detail) {
    if (matchOver) return;
    matchOver = true;
    clearTimers();
    if (!won) ctx.record('blackjack', false, 0);
    // A win is already recorded with its payout in winRound().
    const box = document.createElement('div');
    box.className = 'result-box';
    box.innerHTML = `
      <div class="result-card ${won ? '' : 'lose'}">
        <div class="kicker">BLACKJACK DEN</div>
        <h2>${won ? 'CASHED OUT' : 'HANDED OVER'}</h2>
        <p>${detail}</p>
        <div class="result-payout">${won ? `+$${PAYOUT} EARNED` : 'NO PAYOUT'}</div>
        <div class="mg-actions">
          ${fingersLost >= MAX_FINGERS ? '<div class="mg-small">NO FINGERS LEFT — VISIT THE MEDICAL BAY TO HEAL.</div>' : '<button class="btn-primary" id="bj-again" type="button">PLAY AGAIN</button>'}
          <button class="btn-outline" id="bj-leave2" type="button">BACK TO VAULT</button>
        </div>
      </div>
    `;
    stage.appendChild(box);
    const again = box.querySelector('#bj-again');
    if (again) again.onclick = () => { box.remove(); newMatch(); };
    box.querySelector('#bj-leave2').onclick = () => ctx.exit();
  }

  function newMatch() {
    clearTimers();
    matchOver = false;
    roundOver = false;
    shoe = makeShoe();
    updateHand();
    if (fingersLost >= MAX_FINGERS) {
      endMatch(false, 'Five fingers gone. The table is closed to you.');
      return;
    }
    startRound();
  }

  const backBtn = el('bj-leave');
  if (backBtn) backBtn.onclick = () => ctx.exit();

  updateHand();
  later(startRound, 350);

  return () => clearTimers();
}
