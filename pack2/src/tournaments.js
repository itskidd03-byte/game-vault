// EXPANSION 2 — TOURNAMENTS: six playable events with entry fees, prize pools and rankings.
import {
  setupRoom, finishGame, state, el, randInt, pick, shuffle, clamp, makeBag,
  factQuestion, sequenceQuestion,
} from './exp2-common.js';

const sfx = (ctx, name, ...args) => { try { ctx.audio?.sfx?.[name]?.(...args); } catch { /* audio optional */ } };
const txt = (stage, id, t) => { const e = el(stage, id); if (e) e.textContent = t; };
const html = (stage, id, h) => { const e = el(stage, id); if (e) e.innerHTML = h; };

function clock(stage, bag, barId, textId, secs, onEnd) {
  let left = secs * 1000;
  let last = performance.now();
  let dead = false;
  const total = secs * 1000;
  const id = bag.every(() => {
    if (dead) return;
    const now = performance.now();
    left -= now - last;
    last = now;
    const bar = el(stage, barId);
    if (bar) bar.style.width = `${Math.max(0, left / total) * 100}%`;
    const t = el(stage, textId);
    if (t) t.textContent = `${Math.ceil(Math.max(0, left) / 1000)}s`;
    if (left <= 0) { dead = true; bag.stop(id); onOpen(); }
  }, 100);
  function onOpen() { onEnd(); }
  return { stop() { dead = true; bag.stop(id); }, add(ms) { left += ms; }, left: () => left };
}

// ctx proxy: prize pool is already paid by settleTournament, so record the win with 0 extra money.
function prizeCtx(ctx) {
  return {
    ...ctx,
    record(game, win) { ctx.record(game, win, 0); },
  };
}

function getQuestion(diff) {
  if (Math.random() < 0.55) return sequenceQuestion(diff);
  const f = factQuestion();
  return { q: f.q, answer: f.ans, options: f.options };
}

function insufficientOverlay(stage, ui, id) {
  const fee = state.GAME_INFO[id].fee || 0;
  const save = state.getSave();
  ui.showOverlay(`
    <div class="xcard xresult lose">
      <div class="kicker">TOURNAMENT · ${state.GAME_INFO[id].name}</div>
      <h2>ENTRY FEE ${state.formatMoney(fee)}</h2>
      <p>You have ${state.formatMoney(save.money)}. Win a few Mind or Money rooms first, then come back to the table.</p>
      <div class="xcard-actions"><button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button></div>
    </div>`);
  const leave = el(stage, 'x-leave');
  if (leave) leave.onclick = () => document.getElementById('btn-game-back')?.click();
}

function statsBar(id, ids, center) {
  return `<div class="x2-stats"><span>POOL <b id="${ids.pool}">${state.formatMoney(state.tournamentPool(id))}</b></span><span>ENTRY <b>${state.GAME_INFO[id].fee ? state.formatMoney(state.GAME_INFO[id].fee) : 'FREE'}</b></span><span>WINS <b>${state.getSave().exp2.tournamentsWon || 0}</b></span>${center ? `<span>${center}</span>` : ''}</div>`;
}

function paintPool(stage, id, poolId) { txt(stage, poolId, state.formatMoney(state.tournamentPool(id))); }

// ---------------------------------------------------------------- PUZZLE DUEL
const puzzleduel = {
  mount(stage, ctx) {
    const gameId = 'puzzleduel'; const bag = makeBag();
    let ui, cur = null, pWins = 0, aWins = 0, round = 1, q = null, locked = false, over = false, timer = null, aiTimer = null;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'TOURNAMENTS · QUICK PUZZLE TABLE',
      text: 'Best of three quick puzzles. You and Cipher see the same question. First correct answer takes the round. First to two rounds takes the prize pool.',
      rules: 'Entry fee is added to the pool. Tap the correct answer. A wrong answer gives the round to Cipher. The clock is short on higher difficulties.',
      body: `<div class="x2-panel">
        ${statsBar(gameId, { pool: 'pd-pool' }, 'FIRST TO 2')}
        <div class="x2-stats"><span>ROUND <b id="pd-round">1</b></span><span>YOU <b id="pd-p">0</b> · CIPHER <b id="pd-a">0</b></span></div>
        <div class="x2-qbox"><div class="x2-question" id="pd-q">…</div><div class="x2-opts" id="pd-opts"></div></div>
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="pd-bar" style="width:100%"></i></div><span id="pd-time" class="x2-timer-txt">--</span></div>
        <div class="xbanner" id="pd-banner">Get ready.</div>
      </div>`,
      onStart: (info) => { cur = info; tryEnter(); },
    });
    ui = room.ui; cur = cur || { diff: 'medium' };
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-pd]'); if (b && !locked && !over) answer(Number(b.dataset.pd)); });
    function tryEnter() {
      if (over) return;
      const res = state.enterTournament(gameId);
      if (!res.ok) { showInsufficient(); return; }
      ctx.addMoney(0);
      pWins = 0; aWins = 0; round = 1; over = false; locked = false;
      paintPool(stage, gameId, 'pd-pool'); paintScore();
      txt(stage, 'x-status', 'PUZZLE DUEL');
      newRound();
    }
    function showInsufficient() {
      const fee = state.GAME_INFO[gameId].fee;
      ui.showOverlay(`<div class="xcard xresult lose"><div class="kicker">TOURNAMENT · ${state.GAME_INFO[gameId].name}</div><h2>ENTRY FEE ${state.formatMoney(fee)}</h2><p>You have ${state.formatMoney(state.getSave().money)}. Win a few Mind or Money rooms first, then come back to the table.</p><div class="xcard-actions"><button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button></div></div>`);
      const leave = el(stage, 'x-leave'); if (leave) leave.onclick = () => document.getElementById('btn-game-back')?.click();
    }
    function paintScore() { txt(stage, 'pd-p', String(pWins)); txt(stage, 'pd-a', String(aWins)); txt(stage, 'pd-round', String(round)); }
    function newRound() {
      bag.clearAll(); locked = false; timer?.stop(); aiTimer = null;
      cur = cur || { diff: 'medium' };
      q = getQuestion(cur.diff);
      paintScore();
      txt(stage, 'pd-q', q.q);
      html(stage, 'pd-opts', q.options.map((o, i) => `<button type="button" class="x2-opt" data-pd="${i}">${o}</button>`).join(''));
      txt(stage, 'pd-banner', 'Solve it before Cipher.');
      const seconds = { easy: 12, medium: 10, hard: 8, insane: 6 }[cur.diff];
      timer = clock(stage, bag, 'pd-bar', 'pd-time', seconds, () => { if (!locked && !over) resolveRound('ai', 'The clock ran out.'); });
      const acc = { easy: 0.5, medium: 0.64, hard: 0.76, insane: 0.86 }[cur.diff];
      const aiDelay = { easy: 7500, medium: 5800, hard: 4200, insane: 2800 }[cur.diff];
      aiTimer = bag.after(() => {
        if (locked || over) return;
        if (Math.random() < acc) resolveRound('ai', 'Cipher solved it first.');
        else txt(stage, 'pd-banner', 'Cipher answered wrong. Finish it before the clock.');
      }, aiDelay);
    }
    function answer(idx) {
      if (locked || over) return;
      if (Number(q.options[idx]) === Number(q.answer)) resolveRound('you', `Correct: ${q.answer}.`);
      else resolveRound('ai', `Wrong. The answer was ${q.answer}.`);
    }
    function resolveRound(winner, msg) {
      if (locked || over) return;
      locked = true; timer?.stop(); if (aiTimer) { bag.stop(aiTimer); aiTimer = null; }
      if (winner === 'you') { pWins++; sfx(ctx, 'win'); } else { aWins++; sfx(ctx, 'cut'); }
      paintScore();
      [...stage.querySelectorAll('#pd-opts .x2-opt')].forEach((b, i) => {
        if (Number(q.options[i]) === Number(q.answer)) b.classList.add('good');
      });
      txt(stage, 'pd-banner', `${msg} ${winner === 'you' ? 'Round to you.' : 'Round to Cipher.'}`);
      bag.after(() => {
        if (over) return;
        if (pWins >= 2) return winTourney();
        if (aWins >= 2) return loseTourney('Cipher won two rounds first.');
        round++; newRound();
      }, 1200);
    }
    function winTourney() {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      const pool = state.tournamentPool(gameId);
      state.settleTournament(gameId, true);
      finishGame(stage, prizeCtx(ctx), ui, gameId, { won: true, heading: 'PUZZLE DUEL CHAMPION', basePay: pool, diff: 'medium', score: pool, text: `You beat Cipher ${pWins}–${aWins} and took the ${state.formatMoney(pool)} pool. ${ui.gambler.loseLine}`, onAgain: () => { over = false; tryEnter(); } });
    }
    function loseTourney(reason) {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      state.settleTournament(gameId, false);
      finishGame(stage, prizeCtx(ctx), ui, gameId, { won: false, heading: 'DUEL LOST', text: `${reason} Final score ${pWins}–${aWins}. ${ui.gambler.winLine}`, onAgain: () => { over = false; tryEnter(); } });
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- COIN WARS
const coinwars = {
  mount(stage, ctx) {
    const gameId = 'coinwars'; const bag = makeBag();
    const AI = [['MINT', 1], ['CIPHER', 1], ['DEALER', 1]];
    let ui, cur = null, scores = { YOU: 0, MINT: 0, CIPHER: 0, DEALER: 0 }, round = 0, over = false, locked = false, marker = 0, dir = 1, tick = null, timer = null;
    const ROUNDS = ['flip', 'high', 'drop', 'toss'];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'TOURNAMENTS · FOUR PLAYER COIN SERIES',
      text: 'Four players. Four coin challenges: flip call, high coin, drop lane and power toss. You against Mint, Cipher and the Dealer. Highest total after four rounds takes the pool.',
      rules: 'Each round you make one choice for points. All three rivals score in the same round. Most points wins. A tie at the top goes to the house.',
      body: `<div class="x2-panel">
        ${statsBar(gameId, { pool: 'cw-pool' }, '4 ROUNDS')}
        <div id="cw-score" class="x2-scoreboard"></div>
        <div class="x2-qbox"><div class="x2-question" id="cw-prompt">…</div><div id="cw-actions" class="x2-betrow wrap"></div></div>
        <div class="x2-zonebar hidden" id="cw-zone"><div class="x2-zonegood" style="left:30%;width:40%"></div><div class="x2-zonegreat" style="left:43%;width:14%"></div><div class="x2-zonemarker" id="cw-mark"></div></div>
        <div class="xbanner" id="cw-banner">Get ready.</div>
      </div>`,
      onStart: (info) => { cur = info; tryEnter(); },
    });
    ui = room.ui; cur = cur || { diff: 'medium' };
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cw]');
      if (!b || over) return;
      const v = b.dataset.cw;
      if (v === 'toss') { if (locked) return; stopToss(); return; }
      if (locked) return;
      playRound(v);
    });
    function tryEnter() {
      if (over) return;
      const res = state.enterTournament(gameId);
      if (!res.ok) { showInsufficient(); return; }
      ctx.addMoney(0);
      scores = { YOU: 0, MINT: 0, CIPHER: 0, DEALER: 0 }; round = 0; over = false; locked = false;
      paintPool(stage, gameId, 'cw-pool'); paintScores();
      txt(stage, 'x-status', 'COIN WARS');
      nextRound();
    }
    function showInsufficient() {
      const fee = state.GAME_INFO[gameId].fee;
      ui.showOverlay(`<div class="xcard xresult lose"><div class="kicker">TOURNAMENT · ${state.GAME_INFO[gameId].name}</div><h2>ENTRY FEE ${state.formatMoney(fee)}</h2><p>You have ${state.formatMoney(state.getSave().money)}. Win a few Mind or Money rooms first, then come back to the table.</p><div class="xcard-actions"><button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button></div></div>`);
      const leave = el(stage, 'x-leave'); if (leave) leave.onclick = () => document.getElementById('btn-game-back')?.click();
    }
    function paintScores() {
      html(stage, 'cw-score', Object.entries(scores).map(([name, sc]) => `<div class="x2-scorecell ${name === 'YOU' ? 'you' : ''}"><small>${name}</small><b>${sc}</b></div>`).join(''));
    }
    function aiRoll() {
      const p3 = { easy: 0.2, medium: 0.3, hard: 0.38, insane: 0.46 }[cur.diff];
      const p2 = { easy: 0.3, medium: 0.36, hard: 0.38, insane: 0.38 }[cur.diff];
      const r = Math.random();
      return r < p3 ? 3 : r < p3 + p2 ? 2 : r < 0.92 ? 1 : 0;
    }
    function award(playerPts, note) {
      bag.clearAll(); timer?.stop(); if (tick) { bag.stop(tick); tick = null; }
      scores.YOU += playerPts;
      for (const [name] of AI) scores[name] += aiRoll();
      paintScores();
      const aiTxt = AI.map(([n]) => `${n} ${scores[n]}`).join(' · ');
      txt(stage, 'cw-banner', `${note} You scored ${playerPts}. Totals: YOU ${scores.YOU} · ${aiTxt}`);
      bag.after(() => {
        if (over) return;
        round++;
        if (round >= ROUNDS.length) finishMatch(); else nextRound();
      }, 1500);
    }
    function nextRound() {
      if (over) return;
      locked = false;
      const type = ROUNDS[round];
      const zone = el(stage, 'cw-zone'); if (zone) zone.classList.add('hidden');
      const actions = el(stage, 'cw-actions');
      if (type === 'flip') {
        txt(stage, 'cw-prompt', `ROUND ${round + 1} · COIN FLIP — call the coin. Correct call scores 3.`);
        actions.innerHTML = `<button type="button" class="xbet heads" data-cw="H"><b>HEADS</b><small>H</small></button><button type="button" class="xbet tails" data-cw="T"><b>TAILS</b><small>T</small></button>`;
        txt(stage, 'cw-banner', 'Call heads or tails.');
      } else if (type === 'high') {
        [0, 1, 2].map((i) => i);
        txt(stage, 'cw-prompt', 'ROUND 2 · HIGH COIN — three hidden coins: 5, 10 and 25. Pick one. 5 = 1 pt, 10 = 2 pts, 25 = 3 pts.');
        actions.innerHTML = [0, 1, 2].map((i) => `<button type="button" class="xbet" data-cw="high:${i}"><b>COIN ${i + 1}</b><small>hidden</small></button>`).join('');
      } else if (type === 'drop') {
        txt(stage, 'cw-prompt', 'ROUND 3 · COIN DROP — pick a lane. Center pays 3, near lanes pay 2, outer lanes pay 1.');
        actions.innerHTML = [1, 2, 3, 2, 1].map((v, i) => `<button type="button" class="xbet" data-cw="drop:${i}"><b>LANE ${i + 1}</b><small>${v} pts</small></button>`).join('');
      } else {
        txt(stage, 'cw-prompt', 'ROUND 4 · POWER TOSS — stop the marker in the center green ring for 3 points.');
        actions.innerHTML = '<button type="button" class="xbet heads" data-cw="toss"><b>TOSS COIN</b><small>stop marker</small></button>';
        if (zone) zone.classList.remove('hidden');
        locked = false; marker = 0; dir = 1;
        tick = bag.every(() => {
          if (locked) return;
          marker += dir * { easy: 1.0, medium: 1.35, hard: 1.7, insane: 2.1 }[cur.diff];
          if (marker >= 100) { marker = 100; dir = -1; }
          if (marker <= 0) { marker = 0; dir = 1; }
          const m = el(stage, 'cw-mark'); if (m) m.style.left = `${marker}%`;
        }, 16);
        txt(stage, 'cw-banner', 'Stop the marker in the center.');
      }
    }
    function stopToss() {
      if (locked || over) return;
      locked = true; if (tick) { bag.stop(tick); tick = null; }
      const dist = Math.abs(marker - 50);
      award(dist <= 7 ? 3 : dist <= 20 ? 2 : dist <= 34 ? 1 : 0, 'Coin tossed.');
    }
    function playRound(v) {
      locked = true;
      if (v === 'H' || v === 'T') {
        const actual = Math.random() < 0.5 ? 'H' : 'T';
        award(actual === v ? 3 : 0, `The coin landed ${actual === 'H' ? 'HEADS' : 'TAILS'}.`);
      } else if (v.startsWith('high:')) {
        const vals = shuffle([5, 10, 25]);
        const val = vals[Number(v.split(':')[1])] ?? 5;
        award(val === 25 ? 3 : val === 10 ? 2 : 1, `Your hidden coin was ${val}¢.`);
      } else if (v.startsWith('drop:')) {
        const i = Number(v.split(':')[1]);
        const pts = [1, 2, 3, 2, 1][i] || 1;
        award(pts, `Coin landed in lane ${i + 1}.`);
      }
    }
    function finishMatch() {
      if (over) return; over = true; bag.clearAll();
      const rivals = AI.map(([n]) => ({ n, s: scores[n] }));
      const topRival = Math.max(...rivals.map((r) => r.s));
      const winner = rivals.find((r) => r.s === topRival);
      if (scores.YOU > topRival) {
        const pool = state.tournamentPool(gameId);
        state.settleTournament(gameId, true);
        finishGame(stage, prizeCtx(ctx), ui, gameId, { won: true, heading: 'COIN WARS CHAMPION', basePay: pool, diff: 'medium', score: pool, text: `You finished on ${scores.YOU} points, ahead of ${rivals.map((r) => `${r.n} ${r.s}`).join(', ')}. You take the ${state.formatMoney(pool)} pool. ${ui.gambler.loseLine}`, onAgain: () => { over = false; tryEnter(); } });
      } else {
        state.settleTournament(gameId, false);
        finishGame(stage, prizeCtx(ctx), ui, gameId, { won: false, heading: 'COIN WARS LOST', text: `${scores.YOU > topRival ? '' : `${winner ? winner.n : 'The house'} topped the table.`} You finished on ${scores.YOU}. ${ui.gambler.winLine}`, onAgain: () => { over = false; tryEnter(); } });
      }
    }
    return () => { bag.clearAll(); timer?.stop(); if (tick) bag.stop(tick); };
  },
};

// ---------------------------------------------------------------- BRAIN VS BRAIN
const brainvsbrain = {
  mount(stage, ctx) {
    const gameId = 'brainvsbrain'; const bag = makeBag();
    let ui, cur = null, pScore = 0, aScore = 0, round = 0, q = null, over = false, playerDone = false, aiDone = false, timer = null, aiTimer = null, advancing = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'TOURNAMENTS · LOGIC ARENA',
      text: 'Five logic rounds against Cipher. Every correct answer scores two points. Answer fast, because Cipher is thinking at the same time. Higher score after five rounds takes the pool.',
      rules: 'Each round is a sequence or number puzzle with four options. Correct answers score 2 for you and 2 for Cipher. A tie loses.',
      body: `<div class="x2-panel">
        ${statsBar(gameId, { pool: 'bb-pool' }, '5 ROUNDS')}
        <div class="x2-stats"><span>ROUND <b id="bb-round">1</b> / 5</span><span>YOU <b id="bb-p">0</b> · CIPHER <b id="bb-a">0</b></span></div>
        <div class="x2-qbox"><div class="x2-question" id="bb-q">…</div><div class="x2-opts" id="bb-opts"></div></div>
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="bb-bar" style="width:100%"></i></div><span id="bb-time" class="x2-timer-txt">--</span></div>
        <div class="xbanner" id="bb-banner">Get ready.</div>
      </div>`,
      onStart: (info) => { cur = info; tryEnter(); },
    });
    ui = room.ui; cur = cur || { diff: 'medium' };
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-bb]'); if (b && !playerDone && !over) answer(Number(b.dataset.bb)); });
    function tryEnter() {
      if (over) return;
      const res = state.enterTournament(gameId);
      if (!res.ok) { showInsufficient(); return; }
      ctx.addMoney(0);
      pScore = 0; aScore = 0; round = 0; over = false;
      paintPool(stage, gameId, 'bb-pool'); paintScore();
      txt(stage, 'x-status', 'BRAIN VS BRAIN');
      newRound();
    }
    function showInsufficient() {
      const fee = state.GAME_INFO[gameId].fee;
      ui.showOverlay(`<div class="xcard xresult lose"><div class="kicker">TOURNAMENT · ${state.GAME_INFO[gameId].name}</div><h2>ENTRY FEE ${state.formatMoney(fee)}</h2><p>You have ${state.formatMoney(state.getSave().money)}. Win a few Mind or Money rooms first, then come back to the table.</p><div class="xcard-actions"><button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button></div></div>`);
      const leave = el(stage, 'x-leave'); if (leave) leave.onclick = () => document.getElementById('btn-game-back')?.click();
    }
    function paintScore() { txt(stage, 'bb-p', String(pScore)); txt(stage, 'bb-a', String(aScore)); txt(stage, 'bb-round', String(round + 1)); }
    function newRound() {
      bag.clearAll(); timer?.stop(); playerDone = false; aiDone = false; advancing = false;
      q = getQuestion(cur.diff);
      paintScore(); txt(stage, 'bb-q', q.q);
      html(stage, 'bb-opts', q.options.map((o, i) => `<button type="button" class="x2-opt" data-bb="${i}">${o}</button>`).join(''));
      txt(stage, 'bb-banner', 'Pick the correct answer.');
      const seconds = { easy: 11, medium: 9, hard: 7, insane: 5.5 }[cur.diff];
      timer = clock(stage, bag, 'bb-bar', 'bb-time', seconds, () => {
        if (playerDone || over) return;
        playerDone = true;
        if (!aiDone) { aiDone = true; if (Math.random() < { easy: 0.42, medium: 0.56, hard: 0.68, insane: 0.8 }[cur.diff]) aScore += 2; }
        sfx(ctx, 'cut'); txt(stage, 'bb-banner', 'The clock ran out. No points for you.');
        afterRound();
      });
      const acc = { easy: 0.42, medium: 0.56, hard: 0.68, insane: 0.8 }[cur.diff];
      const delay = { easy: 6500, medium: 5000, hard: 3600, insane: 2400 }[cur.diff];
      aiTimer = bag.after(() => {
        if (aiDone || over) return;
        aiDone = true;
        if (Math.random() < acc) { aScore += 2; txt(stage, 'bb-banner', 'Cipher answered correctly. You can still score.'); }
        else txt(stage, 'bb-banner', 'Cipher got it wrong. Take your time.');
        paintScore();
        if (playerDone) afterRound();
      }, delay);
    }
    function answer(idx) {
      if (playerDone || over) return;
      playerDone = true; timer?.stop();
      const correct = Number(q.options[idx]) === Number(q.answer);
      if (correct) { pScore += 2; sfx(ctx, 'win'); txt(stage, 'bb-banner', `Correct: ${q.answer}. Two points.`); }
      else { sfx(ctx, 'cut'); txt(stage, 'bb-banner', `Wrong. The answer was ${q.answer}.`); }
      [...stage.querySelectorAll('#bb-opts .x2-opt')].forEach((b, i) => { if (Number(q.options[i]) === Number(q.answer)) b.classList.add('good'); });
      paintScore();
      if (!aiDone) {
        // Cipher answers after a short delay if it has not answered yet
        if (aiTimer) bag.stop(aiTimer);
        aiDone = true;
        if (Math.random() < { easy: 0.42, medium: 0.56, hard: 0.68, insane: 0.8 }[cur.diff]) { aScore += 2; txt(stage, 'bb-banner', `${correct ? 'Correct: ' + q.answer + '.' : 'Wrong. The answer was ' + q.answer + '.'} Cipher also scored.`); }
        paintScore();
      }
      afterRound();
    }
    function afterRound() {
      if (advancing || over) return; advancing = true;
      timer?.stop(); if (aiTimer) { bag.stop(aiTimer); aiTimer = null; }
      bag.after(() => {
        if (over) return;
        round++;
        if (round >= 5) return finishMatch();
        newRound();
      }, 1100);
    }
    function finishMatch() {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      if (pScore > aScore) {
        const pool = state.tournamentPool(gameId);
        state.settleTournament(gameId, true);
        finishGame(stage, prizeCtx(ctx), ui, gameId, { won: true, heading: 'BRAIN CHAMPION', basePay: pool, diff: 'medium', score: pool, text: `You out-thought Cipher ${pScore}–${aScore} and won the ${state.formatMoney(pool)} pool. ${ui.gambler.loseLine}`, onAgain: () => { over = false; tryEnter(); } });
      } else {
        state.settleTournament(gameId, false);
        finishGame(stage, prizeCtx(ctx), ui, gameId, { won: false, heading: 'CIPHER OUT-THOUGHT YOU', text: `Cipher scored ${aScore} to your ${pScore}. ${pScore === aScore ? 'A tie goes to the house.' : ''} ${ui.gambler.winLine}`, onAgain: () => { over = false; tryEnter(); } });
      }
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- THE VAULT RACE
const vaultrace = {
  mount(stage, ctx) {
    const gameId = 'vaultrace'; const bag = makeBag();
    let ui, cur = null, pDone = 0, idx = 0, q = null, over = false, locked = false, timer = null, roundTimer = null, lastTick = 0, mint = 0;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'TOURNAMENTS · FIVE-LOCK VAULT RACE',
      text: 'Five locks guard the shared prize vault. Solve five puzzles before Mint cracks the vault. Every correct answer opens one lock.',
      rules: 'Tap the correct answer to open a lock. A wrong answer skips that puzzle with no lock opened. When Mint opens all five locks, the vault is lost.',
      body: `<div class="x2-panel">
        ${statsBar(gameId, { pool: 'vr-pool' }, 'RACE TO 5')}
        <div class="x2-racelocks"><div class="x2-locktrack"><span class="xlabel">YOU</span><div class="x2-racebar"><i id="vr-you" style="width:0%"></i></div><b id="vr-youn">0/5</b></div><div class="x2-locktrack mint"><span class="xlabel">MINT</span><div class="x2-racebar"><i id="vr-mint" style="width:0%"></i></div><b id="vr-mintn">0/5</b></div></div>
        <div class="x2-qbox"><div class="x2-question" id="vr-q">…</div><div class="x2-opts" id="vr-opts"></div></div>
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="vr-bar" style="width:100%"></i></div><span id="vr-time" class="x2-timer-txt">--</span></div>
        <div class="xbanner" id="vr-banner">Get ready.</div>
      </div>`,
      onStart: (info) => { cur = info; tryEnter(); },
    });
    ui = room.ui; cur = cur || { diff: 'medium' };
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-vr]'); if (b && !locked && !over) answer(Number(b.dataset.vr)); });
    function tryEnter() {
      if (over) return;
      const res = state.enterTournament(gameId);
      if (!res.ok) { showInsufficient(); return; }
      ctx.addMoney(0);
      pDone = 0; idx = 0; mint = 0; over = false; locked = false; lastTick = performance.now();
      paintPool(stage, gameId, 'vr-pool'); paintRace();
      txt(stage, 'x-status', 'THE VAULT RACE');
      const total = { easy: 75, medium: 62, hard: 50, insane: 40 }[cur.diff];
      const stepMs = (total * 1000) / 5;
      timer = clock(stage, bag, 'vr-bar', 'vr-time', total, () => loseRace('Mint reached the vault first.'));
      bag.every(() => {
        if (over || locked) return;
        const now = performance.now();
        if (!lastTick) lastTick = now;
        const elapsed = now - (timerStart || now);
        void elapsed;
      }, 200);
      // Mint progress is tracked with a simple interval that pauses during answer reveals.
      timerStart = performance.now();
      let lastM = timerStart;
      mintTick = bag.every(() => {
        if (over) return;
        const now = performance.now();
        if (!locked) mint += (now - lastM) / stepMs;
        lastM = now;
        const shown = Math.min(5, Math.floor(mint + 0.0001));
        txt(stage, 'vr-mintn', `${shown}/5`);
        const bar = el(stage, 'vr-mint'); if (bar) bar.style.width = `${Math.min(100, (mint / 5) * 100)}%`;
        if (mint >= 5 && !over) loseRace('Mint reached the vault first.');
      }, 100);
      newQuestion();
    }
    let timerStart = 0, mintTick = null;
    function showInsufficient() {
      const fee = state.GAME_INFO[gameId].fee;
      ui.showOverlay(`<div class="xcard xresult lose"><div class="kicker">TOURNAMENT · ${state.GAME_INFO[gameId].name}</div><h2>ENTRY FEE ${state.formatMoney(fee)}</h2><p>You have ${state.formatMoney(state.getSave().money)}. Win a few Mind or Money rooms first, then come back to the table.</p><div class="xcard-actions"><button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button></div></div>`);
      const leave = el(stage, 'x-leave'); if (leave) leave.onclick = () => document.getElementById('btn-game-back')?.click();
    }
    function paintRace() {
      txt(stage, 'vr-youn', `${pDone}/5`); txt(stage, 'vr-mintn', `${Math.min(5, Math.floor(mint + 0.0001))}/5`);
      const a = el(stage, 'vr-you'); if (a) a.style.width = `${(pDone / 5) * 100}%`;
      const b = el(stage, 'vr-mint'); if (b) b.style.width = `${Math.min(100, (mint / 5) * 100)}%`;
    }
    function newQuestion() {
      if (over) return;
      locked = false;
      q = getQuestion(cur.diff);
      txt(stage, 'vr-q', `LOCK ${pDone + 1} · ${q.q}`);
      html(stage, 'vr-opts', q.options.map((o, i) => `<button type="button" class="x2-opt" data-vr="${i}">${o}</button>`).join(''));
      txt(stage, 'vr-banner', 'Open the lock before Mint reaches it.');
    }
    function answer(i) {
      if (locked || over) return;
      locked = true;
      const correct = Number(q.options[i]) === Number(q.answer);
      [...stage.querySelectorAll('#vr-opts .x2-opt')].forEach((b, k) => { if (Number(q.options[k]) === Number(q.answer)) b.classList.add('good'); });
      if (correct) { pDone++; sfx(ctx, 'win'); txt(stage, 'vr-banner', `Lock ${pDone} open! ${q.answer} was correct.`); }
      else { sfx(ctx, 'cut'); txt(stage, 'vr-banner', `Wrong. The answer was ${q.answer}. That lock stays shut.`); }
      paintRace();
      if (pDone >= 5) { winRace(); return; }
      idx++;
      if (idx >= 5) { loseRace('All five puzzles are gone and a lock is still shut.'); return; }
      bag.after(() => { if (!over) newQuestion(); }, 1000);
    }
    function winRace() {
      if (over) return; over = true; bag.clearAll(); timer?.stop(); if (mintTick) bag.stop(mintTick);
      const pool = state.tournamentPool(gameId);
      state.settleTournament(gameId, true);
      finishGame(stage, prizeCtx(ctx), ui, gameId, { won: true, heading: 'SHARED VAULT UNLOCKED', basePay: pool, diff: 'medium', score: pool, text: `You opened all five locks before Mint and broke open the ${state.formatMoney(pool)} prize vault. ${ui.gambler.loseLine}`, onAgain: () => { over = false; tryEnter(); } });
    }
    function loseRace(reason) {
      if (over) return; over = true; bag.clearAll(); timer?.stop(); if (mintTick) bag.stop(mintTick);
      state.settleTournament(gameId, false);
      finishGame(stage, prizeCtx(ctx), ui, gameId, { won: false, heading: 'THE VAULT STAYED SHUT', text: `${reason} You opened ${pDone} of 5 locks. ${ui.gambler.winLine}`, onAgain: () => { over = false; tryEnter(); } });
    }
    return () => { bag.clearAll(); timer?.stop(); if (mintTick) bag.stop(mintTick); };
  },
};

// ---------------------------------------------------------------- DOUBLE OR SOLVE
const doubleorsolve = {
  mount(stage, ctx) {
    const gameId = 'doubleorsolve'; const bag = makeBag();
    let ui, cur = null, over = false, locked = false, phase = 'wager', stake = 0, q = null, timer = null;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'TOURNAMENTS · HIGH STAKES WAGER',
      text: 'Put your own cash on the table. Pick a wager, then solve one hard puzzle before the clock. Correct answer returns double your stake. Wrong answer or time out loses the stake.',
      rules: 'Choose $10, $25 or $50. The wager is taken from your balance. Solve the puzzle to win double. No entry fee.',
      body: `<div class="x2-panel">
        ${statsBar(gameId, { pool: 'ds-pool' }, 'WAGER · DOUBLE')}
        <div class="x2-stats"><span>BALANCE <b id="ds-bal">$0</b></span><span>POTENTIAL RETURN <b id="ds-ret">$0</b></span></div>
        <div id="ds-wager" class="x2-betrow three"><button type="button" class="xbet" data-ds="10"><b>$10</b><small>win $20</small></button><button type="button" class="xbet" data-ds="25"><b>$25</b><small>win $50</small></button><button type="button" class="xbet heads" data-ds="50"><b>$50</b><small>win $100</small></button></div>
        <div id="ds-qwrap" class="x2-qbox hidden"><div class="x2-question" id="ds-q">…</div><div class="x2-opts" id="ds-opts"></div></div>
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="ds-bar" style="width:100%"></i></div><span id="ds-time" class="x2-timer-txt">--</span></div>
        <div class="xbanner" id="ds-banner">Pick your wager.</div>
      </div>`,
      onStart: (info) => { cur = info; resetWager(); },
    });
    ui = room.ui; cur = cur || { diff: 'medium' };
    room.root.addEventListener('click', (e) => {
      const w = e.target.closest('[data-ds]');
      if (w && phase === 'wager' && !over) { startPuzzle(Number(w.dataset.ds)); return; }
      const o = e.target.closest('[data-dso]');
      if (o && phase === 'play' && !locked && !over) answer(Number(o.dataset.dso));
    });
    function resetWager() {
      bag.clearAll(); timer?.stop(); over = false; locked = false; phase = 'wager'; stake = 0;
      paintPool(stage, gameId, 'ds-pool'); txt(stage, 'x-status', 'PLACE YOUR WAGER');
      paintWager();
      const wager = el(stage, 'ds-wager'); const qw = el(stage, 'ds-qwrap');
      if (wager) wager.classList.remove('hidden'); if (qw) qw.classList.add('hidden');
      const bar = el(stage, 'ds-bar'); if (bar) bar.style.width = '100%'; txt(stage, 'ds-time', '--');
      txt(stage, 'ds-banner', 'Pick your wager. Solve the puzzle to double it.');
    }
    function paintWager() {
      const money = state.getSave().money;
      txt(stage, 'ds-bal', state.formatMoney(money)); txt(stage, 'ds-ret', '$0');
      [...stage.querySelectorAll('#ds-wager [data-ds]')].forEach((b) => { b.disabled = money < Number(b.dataset.ds); b.classList.toggle('locked', money < Number(b.dataset.ds)); });
    }
    function makePuzzle(diff) {
      const kind = pick(['expr', 'expr', 'seq']);
      if (kind === 'seq') return sequenceQuestion(diff === 'insane' ? 'insane' : 'hard');
      const a = randInt(6, 19), b = randInt(4, 13), c = randInt(2, 9), d = randInt(2, 12);
      const style = pick([0, 1, 2]);
      let text, ans;
      if (style === 0) { text = `${a} × ${b} + ${c} × ${d} = ?`; ans = a * b + c * d; }
      else if (style === 1) { text = `(${a} + ${b}) × ${c} − ${d} = ?`; ans = (a + b) * c - d; }
      else { text = `${a} × ${b} − ${c} × ${d} = ?`; ans = a * b - c * d; }
      const set = new Set([ans]);
      while (set.size < 4) set.add(ans + randInt(-Math.max(3, Math.round(Math.abs(ans) * 0.15)), Math.max(3, Math.round(Math.abs(ans) * 0.15))) + (set.size === 1 ? a : 0));
      return { q: text, answer: ans, options: shuffle([...set]) };
    }
    function startPuzzle(amount) {
      const money = state.getSave().money;
      if (money < amount) { txt(stage, 'ds-banner', `You need ${state.formatMoney(amount)} to place that wager.`); return; }
      stake = amount; phase = 'play'; locked = false;
      state.addMoney(-amount, 'Double or Solve wager');
      ctx.addMoney(0);
      txt(stage, 'ds-bal', state.formatMoney(state.getSave().money)); txt(stage, 'ds-ret', state.formatMoney(amount * 2));
      const wager = el(stage, 'ds-wager'); const qw = el(stage, 'ds-qwrap');
      if (wager) wager.classList.add('hidden'); if (qw) qw.classList.remove('hidden');
      q = makePuzzle(cur.diff);
      txt(stage, 'ds-q', q.q);
      html(stage, 'ds-opts', q.options.map((o, i) => `<button type="button" class="x2-opt" data-dso="${i}">${o}</button>`).join(''));
      txt(stage, 'ds-banner', `Wager ${state.formatMoney(amount)} placed. Solve it to win ${state.formatMoney(amount * 2)}.`);
      const seconds = { easy: 40, medium: 32, hard: 25, insane: 18 }[cur.diff];
      timer = clock(stage, bag, 'ds-bar', 'ds-time', seconds, () => { if (!over && phase === 'play') lose('The clock ran out. Your wager is gone.'); });
      txt(stage, 'x-status', 'SOLVE THE PUZZLE');
    }
    function answer(i) {
      if (locked || over || phase !== 'play') return;
      locked = true; timer?.stop();
      [...stage.querySelectorAll('#ds-opts .x2-opt')].forEach((b, k) => { if (Number(q.options[k]) === Number(q.answer)) b.classList.add('good'); });
      if (Number(q.options[i]) === Number(q.answer)) win(); else lose(`Wrong answer. The correct answer was ${q.answer}.`);
    }
    function win() {
      if (over) return; over = true; bag.clearAll(); timer?.stop(); phase = 'done';
      const prize = stake * 2;
      sfx(ctx, 'win');
      finishGame(stage, ctx, ui, gameId, { won: true, basePay: prize, diff: 'medium', score: prize, heading: 'DOUBLE OR SOLVE — DOUBLED', text: `Your ${state.formatMoney(stake)} wager became ${state.formatMoney(prize)}. ${ui.gambler.loseLine}`, onAgain: () => resetWager() });
      state.noteTournamentWin(gameId);
    }
    function lose(reason) {
      if (over) return; over = true; bag.clearAll(); timer?.stop(); phase = 'done';
      sfx(ctx, 'cut');
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'WAGER LOST', text: `${reason} Your ${state.formatMoney(stake)} stake stays on the table. ${ui.gambler.winLine}`, onAgain: () => resetWager() });
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- SURVIVAL TOURNAMENT
const survival = {
  mount(stage, ctx) {
    const gameId = 'survival'; const bag = makeBag();
    const NAMES = ['MINT', 'CIPHER', 'DEALER', 'ROOK', 'HEX', 'VIPER', 'MADAME VEY'];
    let ui, cur = null, over = false, round = 1, survivors = [], playerIn = true, locked = false, timer = null, q = null, challenge = null;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'TOURNAMENTS · EIGHT PLAYER ELIMINATION',
      text: 'Eight contestants enter. Three wins stand between you and the prize pool. Each round throws a random puzzle or coin game at you. One loss and you are out.',
      rules: 'Each round is one random challenge: a coin call, a high coin pick or a timed puzzle. Win and you advance while the other matches resolve. Lose and you are eliminated.',
      body: `<div class="x2-panel">
        ${statsBar(gameId, { pool: 'sv-pool' }, '8 PLAYERS · 3 ROUNDS')}
        <div class="x2-vs">ROUND <b id="sv-round">1</b> / 3 · SURVIVORS <b id="sv-count">8</b></div>
        <div id="sv-bracket" class="x2-bracket"></div>
        <div class="x2-qbox"><div class="x2-question" id="sv-prompt">…</div><div id="sv-actions" class="x2-betrow wrap"></div></div>
        <div class="x2-toprow"><div class="x2-clock-wrap"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="sv-bar" style="width:100%"></i></div><span id="sv-time" class="x2-timer-txt">--</span></div></div>
        <div class="xbanner" id="sv-banner">Get ready.</div>
      </div>`,
      onStart: (info) => { cur = info; tryEnter(); },
    });
    ui = room.ui; cur = cur || { diff: 'medium' };
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-sv]'); if (b && !locked && !over) answer(b.dataset.sv); });
    function tryEnter() {
      if (over) return;
      const res = state.enterTournament(gameId);
      if (!res.ok) { showInsufficient(); return; }
      ctx.addMoney(0);
      over = false; playerIn = true; round = 1; locked = false;
      survivors = shuffle(['YOU', ...NAMES]);
      paintPool(stage, gameId, 'sv-pool'); paintBracket();
      txt(stage, 'x-status', 'SURVIVAL TOURNAMENT');
      startRound();
    }
    function showInsufficient() {
      const fee = state.GAME_INFO[gameId].fee;
      ui.showOverlay(`<div class="xcard xresult lose"><div class="kicker">TOURNAMENT · ${state.GAME_INFO[gameId].name}</div><h2>ENTRY FEE ${state.formatMoney(fee)}</h2><p>You have ${state.formatMoney(state.getSave().money)}. Win a few Mind or Money rooms first, then come back to the table.</p><div class="xcard-actions"><button type="button" class="btn-outline" id="x-leave">BACK TO VAULT</button></div></div>`);
      const leave = el(stage, 'x-leave'); if (leave) leave.onclick = () => document.getElementById('btn-game-back')?.click();
    }
    function paintBracket() {
      txt(stage, 'sv-round', String(round)); txt(stage, 'sv-count', String(survivors.length));
      html(stage, 'sv-bracket', survivors.map((n) => `<span class="x2-survivor ${n === 'YOU' ? 'you' : ''}">${n}</span>`).join(''));
    }
    function startRound() {
      bag.clearAll(); timer?.stop(); locked = false;
      paintBracket();
      const kind = pick(['flip', 'question', 'high']);
      challenge = kind;
      const zone = el(stage, 'sv-time'); if (zone) zone.textContent = '--';
      const actions = el(stage, 'sv-actions');
      if (kind === 'flip') {
        txt(stage, 'sv-prompt', `ROUND ${round} · COIN FLIP — call the coin. Correct call advances you.`);
        actions.innerHTML = `<button type="button" class="xbet heads" data-sv="H"><b>HEADS</b><small>call H</small></button><button type="button" class="xbet tails" data-sv="T"><b>TAILS</b><small>call T</small></button>`;
        txt(stage, 'sv-banner', 'Call the coin.');
      } else if (kind === 'high') {
        txt(stage, 'sv-prompt', `ROUND ${round} · HIGH COIN — pick a hidden coin. Your value must be higher than your rival's value.`);
        actions.innerHTML = [0, 1, 2].map((i) => `<button type="button" class="xbet" data-sv="high:${i}"><b>COIN ${i + 1}</b><small>hidden</small></button>`).join('');
        txt(stage, 'sv-banner', 'Pick a coin.');
      } else {
        q = getQuestion(cur.diff);
        txt(stage, 'sv-prompt', `ROUND ${round} · ${q.q}`);
        actions.innerHTML = q.options.map((o, i) => `<button type="button" class="x2-opt" data-sv="q:${i}">${o}</button>`).join('');
        txt(stage, 'sv-banner', 'Beat the clock.');
        const seconds = { easy: 11, medium: 9, hard: 7, insane: 5.5 }[cur.diff];
        timer = clock(stage, bag, 'sv-bar', 'sv-time', seconds, () => { if (!locked && !over) resolve(false, 'The clock ran out.'); });
      }
    }
    function answer(v) {
      if (locked || over) return;
      if (v === 'H' || v === 'T') {
        const actual = Math.random() < 0.5 ? 'H' : 'T';
        resolve(actual === v, `The coin landed ${actual === 'H' ? 'HEADS' : 'TAILS'}.`);
      } else if (v.startsWith('high:')) {
        const my = shuffle([5, 10, 25, 50])[Number(v.split(':')[1]) % 4];
        const opp = shuffle([5, 10, 25, 50])[0];
        resolve(my > opp, `You drew ${my}¢. Your rival drew ${opp}¢.`);
      } else if (v.startsWith('q:')) {
        const i = Number(v.split(':')[1]);
        resolve(Number(q.options[i]) === Number(q.answer), `The answer was ${q.answer}.`);
      }
    }
    function resolve(won, msg) {
      if (locked || over) return;
      locked = true; timer?.stop();
      [...stage.querySelectorAll('#sv-actions .x2-opt')].forEach((b, k) => { if (q && Number(q.options[k]) === Number(q.answer)) b.classList.add('good'); });
      if (!won) { sfx(ctx, 'cut'); txt(stage, 'sv-banner', `${msg} You are eliminated.`); bag.after(() => { if (!over) eliminate(msg); }, 1100); return; }
      sfx(ctx, 'win');
      // resolve the rest of the bracket
      const others = survivors.filter((n) => n !== 'YOU');
      const winners = ['YOU'];
      const shuffled = shuffle(others);
      for (let i = 0; i + 1 < shuffled.length; i += 2) winners.push(pick([shuffled[i], shuffled[i + 1]]));
      if (shuffled.length % 2 === 1) winners.push(shuffled[shuffled.length - 1]);
      survivors = winners;
      paintBracket();
      txt(stage, 'sv-banner', `${msg} You survive round ${round}. ${survivors.length} contenders left.`);
      bag.after(() => {
        if (over) return;
        if (round >= 3 || survivors.length <= 1) return champion();
        round++; startRound();
      }, 1400);
    }
    function champion() {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      const pool = state.tournamentPool(gameId);
      state.settleTournament(gameId, true);
      finishGame(stage, prizeCtx(ctx), ui, gameId, { won: true, heading: 'SOLE SURVIVOR', basePay: pool, diff: 'medium', score: pool, text: `Three wins. Seven rivals gone. You are the last survivor and take the ${state.formatMoney(pool)} pool. ${ui.gambler.loseLine}`, onAgain: () => { over = false; tryEnter(); } });
    }
    function eliminate(msg) {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      state.settleTournament(gameId, false);
      finishGame(stage, prizeCtx(ctx), ui, gameId, { won: false, eliminated: true, heading: 'ELIMINATED', text: `${msg} You were knocked out in round ${round}. ${ui.gambler.winLine}`, onAgain: () => { over = false; tryEnter(); } });
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

const MOUNTS = { puzzleduel, coinwars, brainvsbrain, vaultrace, doubleorsolve, survival };

export function mountTournament(stage, ctx, id) {
  const m = MOUNTS[id];
  if (!m) return () => {};
  return m.mount(stage, ctx);
}
