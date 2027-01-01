// The Countdown — three puzzles, one dying clock, hazards for every wrong answer.
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, consequenceHtml, flashEl, shake, randInt, pick } from './exp-common.js';
import { applyHealthLoss } from './consequences.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const TOTAL_TIME = { beginner: 50, experienced: 40, expert: 30 };

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Build a multiple-choice puzzle. Every puzzle is generated so the answer is deterministic.
export function makePuzzle(diff = 'experienced') {
  const tier = diff === 'beginner' ? 0 : diff === 'expert' ? 2 : 1;
  const kind = pick(['arith', 'sequence', 'missing']);
  let question = '', answer = 0;
  if (kind === 'arith') {
    const a = randInt(4, 9 + tier * 6), b = randInt(3, 7 + tier * 4), c = randInt(2, 5 + tier * 4);
    if (tier === 0) { question = `${a} + ${b} = ?`; answer = a + b; }
    else if (tier === 1) { question = `${a} × ${b} − ${c} = ?`; answer = a * b - c; }
    else { question = `(${a} + ${b}) × ${c} ÷ 2 = ?`; answer = Math.round(((a + b) * c) / 2); }
  } else if (kind === 'sequence') {
    const start = randInt(2, 9), step = randInt(2, 4 + tier * 2);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    question = `${seq.join(', ')}, ?`;
    answer = start + step * 4;
  } else {
    const a = randInt(3, 12 + tier * 5), b = randInt(2, 6 + tier * 3);
    question = `${a} × ? = ${a * b}`;
    answer = b;
  }
  const options = new Set([answer]);
  while (options.size < 4) {
    const delta = randInt(1, Math.max(4, Math.round(Math.abs(answer) * 0.3) + tier * 3));
    const cand = answer + (Math.random() < 0.5 ? -delta : delta);
    if (cand > 0 && cand !== answer) options.add(cand);
  }
  return { question, answer, options: shuffle([...options]) };
}

export function mountCountdown(stage, ctx) {
  const gameId = 'countdown';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xcount-layout">
      <div class="xcount-clock">
        <div class="xcount-digit" id="cd-time">40.0</div>
        <div class="xcount-label">SECONDS BEFORE THE ROOM CLOSES</div>
        <div class="xcount-bar"><i id="cd-bar" style="width:100%"></i></div>
        <div class="xcount-progress" id="cd-progress">PUZZLE 1 / 3</div>
      </div>
      <div class="xcount-puzzle">
        <div class="xlabel">SOLVE THE SEQUENCE</div>
        <div class="xcount-question" id="cd-question">—</div>
        <div class="xcount-options" id="cd-options"></div>
        <div class="xbanner" id="cd-banner">Answer before the clock dies. Wrong answers cost time and set off a hazard.</div>
        <div class="xcon-slot" id="cd-consequence"></div>
      </div>
    </div>
  `);

  let diff = 'experienced';
  let active = false, timeLeft = 40, total = 40, idx = 0, puzzle = null, tick = null, lastHazard = 0;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function banner(t) { el(stage, 'cd-banner').textContent = t; }
  function paintClock() {
    el(stage, 'cd-time').textContent = Math.max(0, timeLeft).toFixed(1);
    el(stage, 'cd-time').classList.toggle('danger', timeLeft <= 10);
    el(stage, 'cd-bar').style.width = Math.max(0, (timeLeft / total) * 100) + '%';
  }
  function start() {
    active = true; idx = 0;
    total = TOTAL_TIME[diff] || 40;
    timeLeft = total;
    el(stage, 'cd-consequence').innerHTML = '';
    ui.setStatus('CLOCK RUNNING');
    clearInterval(tick);
    const started = performance.now();
    tick = setInterval(() => {
      if (!active) return;
      // timeLeft is decremented by wrong answers too, so track via remaining
      timeLeft -= 0.1;
      paintClock();
      if (timeLeft <= 0) {
        timeLeft = 0;
        finishLoss('The clock hits zero. The room seals with you inside.');
      }
    }, 100);
    paintClock();
    nextPuzzle();
  }
  function nextPuzzle() {
    if (!active) return;
    puzzle = makePuzzle(diff);
    el(stage, 'cd-progress').textContent = `PUZZLE ${idx + 1} / 3`;
    el(stage, 'cd-question').textContent = puzzle.question;
    el(stage, 'cd-options').innerHTML = puzzle.options.map((o) => `<button type="button" class="xopt" data-v="${o}">${o}</button>`).join('');
    banner(`Puzzle ${idx + 1} of 3. Pick the right answer.`);
    ui.setStatus(`PUZZLE ${idx + 1} / 3`);
  }
  function answer(val) {
    if (!active || !puzzle) return;
    if (val !== puzzle.answer) {
      // Wrong: time penalty + hazard
      timeLeft -= 8;
      ctx.audio.sfx.cut?.();
      shake(stage, 200);
      flashEl(el(stage, 'cd-options'), 'hazard', 300);
      const hp = applyHealthLoss(5);
      lastHazard++;
      banner(`WRONG. −8 seconds and a hazard burns you (−5 health). ${hp.health} health left.`);
      el(stage, 'cd-time').classList.add('shake');
      setTimeout(() => el(stage, 'cd-time')?.classList.remove('shake'), 350);
      paintClock();
      if (timeLeft <= 0) finishLoss('The wrong answer burns the last seconds. The room seals.');
      return;
    }
    ctx.audio.sfx.win?.() || ctx.audio.sfx.click();
    idx++;
    if (idx >= 3) return finishWin();
    banner('Correct. Next puzzle — faster now.');
    nextPuzzle();
  }
  function finishWin() {
    if (!active) return;
    active = false; clearInterval(tick);
    const bonus = Math.max(0, Math.round(timeLeft));
    ctx.record(gameId, true, PAYOUT);
    ctx.audio.sfx.win();
    ui.setStatus('LOCK OPENED');
    later(() => result(stage, ui, {
      gameId, won: true, heading: 'COUNTDOWN BEATEN', payout: PAYOUT,
      text: `Three puzzles solved with ${Math.max(0, timeLeft).toFixed(1)} seconds left. ${ui.gambler.loseLine}`, onAgain: () => start(),
    }), 800);
    void bonus;
  }
  function finishLoss(reason) {
    if (!active) return;
    active = false; clearInterval(tick);
    ctx.record(gameId, false, 0);
    ctx.audio.sfx.lose?.();
    const c = loseConsequence(gameId, 2);
    el(stage, 'cd-consequence').innerHTML = consequenceHtml(c);
    banner(reason);
    ui.setStatus('TIME UP');
    later(() => result(stage, ui, {
      gameId, won: false, heading: 'TIME UP',
      text: `${reason} ${ui.gambler.winLine}`, consequence: c, onAgain: () => start(),
    }), 900);
  }

  el(stage, 'cd-options').addEventListener('click', (e) => {
    const b = e.target.closest('.xopt');
    if (b) answer(Number(b.dataset.v));
  });

  intro(stage, ui, {
    gameId,
    text: 'Solve three puzzles before the clock runs out. Each wrong answer removes 8 seconds and triggers a hazard that costs 5 health. Beat the clock to win. If the timer reaches zero, the room seals.',
    rules: '<b>Win run:</b> +$180 · <b>Wrong answer:</b> −8 seconds and −5 health · <b>Timeout:</b> fictional consequence',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; clearInterval(tick); timers.forEach(clearTimeout); };
}
