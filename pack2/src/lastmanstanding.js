// Last Man Standing — eight contestants, three duels, one survivor takes the pool.
import * as state from './state.js';
import { frame, el, intro, result, eliminationConsequence, consequenceHtml, pick } from './exp-common.js';
import { GAMBLERS, getGambler } from './gamblers.js';

const ROSTER_IDS = ['lola', 'bruno', 'silas', 'hex', 'viper', 'iron', 'nyx'];
const MOVES = [
  { id: 'strike', label: 'STRIKE', hint: 'Bold attack. Beats BLUFF.', icon: '⚔' },
  { id: 'guard', label: 'GUARD', hint: 'Tight defence. Beats STRIKE.', icon: '🛡' },
  { id: 'bluff', label: 'BLUFF', hint: 'Feint and counter. Beats GUARD.', icon: '🎭' },
];
const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];

function beats(a, b) {
  return (a === 'strike' && b === 'bluff') || (a === 'guard' && b === 'strike') || (a === 'bluff' && b === 'guard');
}
function aiMoveFor(g, diff) {
  const skill = diff === 'beginner' ? 0.4 : diff === 'experienced' ? 0.7 : 0.92;
  if (Math.random() > skill) return pick(MOVES).id; // noisy guess
  const t = g.traits;
  const weights = [t.aggr, t.caution, t.bluff];
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < 3; i++) { r -= weights[i]; if (r <= 0) return MOVES[i].id; }
  return 'guard';
}
function aiWisdom(diff) { return diff === 'beginner' ? 0.35 : diff === 'experienced' ? 0.6 : 0.88; }

export function mountLastManStanding(stage, ctx) {
  const gameId = 'lastmanstanding';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xlms-layout">
      <div class="xlms-bracket">
        <div class="xlabel">THE FIELD · 8 CONTESTANTS</div>
        <div id="lms-list" class="xlms-list"></div>
      </div>
      <div class="xlms-arena">
        <div class="xlabel" id="lms-round">ROUND 1 · QUARTERFINAL</div>
        <h3 class="xlms-vs" id="lms-vs">YOU vs —</h3>
        <div class="xlms-rival" id="lms-rival"></div>
        <div class="xbanner" id="lms-banner">Pick your move. Read the rival and strike.</div>
        <div class="xlms-moves" id="lms-moves"></div>
        <div class="xcon-slot" id="lms-consequence"></div>
      </div>
    </div>
  `);

  let diff = 'experienced';
  let active = false, roundIdx = 0;
  let field = []; // {id, name, alive, player}
  let rival = null;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const ROUND_NAMES = ['QUARTERFINAL', 'SEMIFINAL', 'FINAL'];

  function renderField() {
    el(stage, 'lms-list').innerHTML = field.map((c) => `
      <div class="xlms-row ${c.alive ? '' : 'out'} ${c.player ? 'you' : ''} ${rival && c.id === rival.id ? 'rival' : ''}">
        <span>${c.name}</span><small>${c.alive ? (rival && c.id === rival.id ? 'YOUR RIVAL' : 'ALIVE') : 'ELIMINATED'}</small>
      </div>`).join('');
  }
  function banner(t) { el(stage, 'lms-banner').textContent = t; }

  function start() {
    active = true; roundIdx = 0;
    field = [
      { id: 'you', name: 'YOU', alive: true, player: true },
      ...ROSTER_IDS.map((id) => ({ id, name: getGambler(id).short, alive: true, player: false })),
    ];
    el(stage, 'lms-consequence').innerHTML = '';
    nextRound();
  }

  function pickRival() {
    const alive = field.filter((c) => c.alive && !c.player);
    return pick(alive);
  }

  function nextRound() {
    if (roundIdx >= 3) return;
    rival = pickRival();
    el(stage, 'lms-round').textContent = `ROUND ${roundIdx + 1} · ${ROUND_NAMES[roundIdx]}`;
    const g = getGambler(rival.id);
    el(stage, 'lms-vs').textContent = `YOU vs ${g.short}`;
    el(stage, 'lms-rival').innerHTML = `
      <div class="xlms-rival-tag" style="--g:${g.color};--ga:${g.accent}"><b>${g.glyph} ${g.name}</b><small>${g.style.toUpperCase()} · ${diff.toUpperCase()}</small></div>
      <p class="xlms-quote">“${g.winLine}”</p>`;
    banner(`Read ${g.short}. STRIKE beats BLUFF, GUARD beats STRIKE, BLUFF beats GUARD. Ties go again.`);
    el(stage, 'lms-moves').innerHTML = MOVES.map((m) => `
      <button type="button" class="xlms-move" data-move="${m.id}">
        <span class="xlms-ico">${m.icon}</span><b>${m.label}</b><small>${m.hint}</small>
      </button>`).join('');
    renderField();
    ui.setStatus(`${ROUND_NAMES[roundIdx]} · ROUND ${roundIdx + 1} OF 3`);
  }

  function onMove(move) {
    if (!active || !rival) return;
    const g = getGambler(rival.id);
    const aiMove = aiMoveFor(g, diff);
    const aiShows = Math.random() < aiWisdom(diff) ? aiMove : pick(MOVES.filter((m) => m.id !== aiMove)).id;
    ctx.audio.sfx.click();
    if (aiMove === move) {
      banner(`Both chose ${move.toUpperCase()}. Tie — go again.`);
      return;
    }
    const playerWins = beats(move, aiMove);
    el(stage, 'lms-moves').innerHTML = '';
    if (playerWins) {
      ctx.audio.sfx.cut?.();
      banner(`You played ${move.toUpperCase()}. ${g.short} played ${aiMove.toUpperCase()}. ${g.short} is eliminated!`);
      rival.alive = false;
      // Resolve the other matches this round so the field halves.
      const others = field.filter((c) => c.alive && !c.player && c.id !== rival.id);
      const cutCount = roundIdx === 0 ? 2 : roundIdx === 1 ? 1 : 0;
      for (let i = 0; i < cutCount && others.length > 0; i++) {
        const idx = Math.floor(Math.random() * others.length);
        others[idx].alive = false;
        others.splice(idx, 1);
      }
      renderField();
      roundIdx++;
      if (roundIdx >= 3) {
        active = false;
        ui.setStatus('SOLE SURVIVOR');
        ctx.record(gameId, true, PAYOUT);
        ctx.audio.sfx.win();
        later(() => result(stage, ui, {
          gameId, won: true, heading: 'LAST MAN STANDING', payout: PAYOUT,
          text: `You out-read three rivals and take the whole prize pool. ${g.loseLine}`, onAgain: () => start(),
        }), 1000);
      } else {
        later(nextRound, 1300);
      }
    } else {
      active = false;
      ctx.audio.sfx.lose?.();
      ctx.audio.sfx.cut();
      const c = eliminationConsequence();
      banner(`You played ${move.toUpperCase()}. ${g.short} played ${aiMove.toUpperCase()}. You are eliminated from the tournament!`);
      el(stage, 'lms-consequence').innerHTML = consequenceHtml(c);
      rival = null;
      ctx.record(gameId, false, 0);
      later(() => result(stage, ui, {
        gameId, won: false, eliminated: true, heading: 'ELIMINATED FROM THE FIELD',
        text: `${g.name} read you and took your seat. ${g.winLine}`,
        consequence: c, onAgain: () => start(),
      }), 1400);
    }
  }

  el(stage, 'lms-moves').addEventListener('click', (e) => {
    const b = e.target.closest('.xlms-move');
    if (b) onMove(b.dataset.move);
  });

  intro(stage, ui, {
    gameId,
    text: 'You and seven AI gamblers enter a knockout tournament. Each round you face one rival in a read-and-strike duel. STRIKE beats BLUFF, GUARD beats STRIKE, BLUFF beats GUARD. Lose one duel and the house removes you from the field.',
    rules: '<b>Win tournament:</b> +$400 · <b>Lose a duel:</b> fictional elimination',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
