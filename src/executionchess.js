// Execution Chess — full chess against the Executioner with battlefield capture effects.
import { Chess } from 'chess.js';
import * as state from './state.js';
import { frame, el, intro, result, loseConsequence, eliminationConsequence, consequenceHtml, flashEl, shake } from './exp-common.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function mountExecutionChess(stage, ctx) {
  const gameId = 'executionchess';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xchess-layout">
      <div class="xchess-board-wrap">
        <div class="xchess-board" id="ec-board"></div>
        <div class="xchess-fx" id="ec-fx"></div>
      </div>
      <div class="xchess-side">
        <div class="kicker">THE BOARD</div>
        <h3 class="xchess-title">EXECUTIONER'S GAME</h3>
        <div class="xchess-status" id="ec-status">Your move. White opens.</div>
        <div class="xchess-caps"><div>CAPTURED BY YOU</div><div class="xcards-row" id="ec-taken-p"></div></div>
        <div class="xchess-caps"><div>CAPTURED BY ROOK</div><div class="xcards-row" id="ec-taken-ai"></div></div>
        <div class="xcon-slot" id="ec-consequence"></div>
        <div class="xactions"><button type="button" class="btn-outline" id="ec-new">NEW MATCH</button></div>
        <div class="xsmall">Each capture triggers a miniature battlefield blast. Checkmate ends the match.</div>
      </div>
    </div>
  `);

  let diff = 'experienced';
  let game = null, active = false, busy = false, selected = null, legal = [], over = false;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function status(t) { el(stage, 'ec-status').textContent = t; }
  function coords(sq) { return { file: 'abcdefgh'.indexOf(sq[0]), rank: 8 - Number(sq[1]) }; }

  function paint() {
    const board = game.board();
    const flip = false;
    const host = el(stage, 'ec-board');
    let html = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        const sq = 'abcdefgh'[c] + (8 - r);
        const dark = (r + c) % 2 === 1;
        const sel = selected === sq;
        const target = legal.includes(sq);
        let piece = '';
        if (cell) piece = `<span class="ec-piece ${cell.color}">${GLYPH[cell.type]}</span>`;
        html += `<button type="button" class="ec-sq ${dark ? 'dark' : 'light'}${sel ? ' sel' : ''}${target ? ' target' : ''}" data-sq="${sq}">${piece}</button>`;
      }
    }
    host.innerHTML = html;
  }
  function paintTaken() {
    const hist = game.history({ verbose: true });
    const tp = [], ta = [];
    for (const m of hist) {
      if (m.captured) {
        const glyph = GLYPH[m.captured];
        if (m.color === 'w') tp.push(`<span class="ec-cap w">${glyph}</span>`);
        else ta.push(`<span class="ec-cap b">${glyph}</span>`);
      }
    }
    el(stage, 'ec-taken-p').innerHTML = tp.join('');
    el(stage, 'ec-taken-ai').innerHTML = ta.join('');
  }

  function showBoom(sq, captured) {
    const { file, rank } = coords(sq);
    const fx = document.createElement('div');
    fx.className = 'ec-boom';
    fx.style.left = `${(file + 0.5) * 12.5}%`;
    fx.style.top = `${(rank + 0.5) * 12.5}%`;
    fx.textContent = captured ? '✸' : '·';
    el(stage, 'ec-fx').appendChild(fx);
    setTimeout(() => fx.remove(), 650);
    if (captured) {
      shake(stage, 240);
      flashEl(el(stage, 'ec-fx'), 'blast', 380);
      ctx.audio.sfx.cut?.() || ctx.audio.sfx.click();
    }
  }

  function evaluate() {
    // material + light center/activity terms from White's perspective
    let score = 0;
    const board = game.board();
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      let v = VALUE[cell.type] * 100;
      // center bonus
      if (cell.type !== 'k' && r >= 2 && r <= 5 && c >= 2 && c <= 5) v += 12;
      score += cell.color === 'w' ? v : -v;
    }
    return score;
  }

  function bestMoveForBlack(depth) {
    const moves = game.moves({ verbose: true });
    if (!moves.length) return null;
    let best = null, bestScore = Infinity;
    for (const m of moves) {
      game.move({ from: m.from, to: m.to, promotion: 'q' });
      let score;
      if (depth <= 1) {
        score = evaluate();
      } else {
        // assume White replies with its best-looking capture / move
        const replies = game.moves({ verbose: true });
        let worstForBlack = Infinity;
        for (const r of replies) {
          game.move({ from: r.from, to: r.to, promotion: 'q' });
          const s = evaluate();
          game.undo();
          if (s < worstForBlack) worstForBlack = s;
        }
        score = (worstForBlack + evaluate()) / 2;
        if (score === Infinity) score = evaluate();
      }
      if (diff === 'beginner') score += (Math.random() - 0.5) * 70;
      game.undo();
      if (score < bestScore) { bestScore = score; best = m; }
    }
    return best;
  }

  function aiMove() {
    if (over || !active) return;
    busy = true;
    const depth = diff === 'beginner' ? 1 : 2;
    status('Rook studies the board…');
    later(() => {
      if (!active || over) return;
      const m = bestMoveForBlack(depth);
      if (!m) { busy = false; return checkEnd(); }
      game.move({ from: m.from, to: m.to, promotion: 'q' });
      paint();
      paintTaken();
      showBoom(m.to, m.captured);
      if (m.captured) status(`Rook's ${m.piece.toUpperCase()} takes your ${m.captured.toUpperCase()} at ${m.to}.`);
      else status(`Rook moves ${m.san}.`);
      busy = false;
      if (!checkEnd()) {
        selected = null; legal = [];
        paint();
        status(game.inCheck() ? 'CHECK. Your move — find the escape.' : 'Your move.');
        ui.setStatus('YOUR MOVE');
      }
    }, 380);
  }

  function checkEnd() {
    if (game.isCheckmate()) {
      over = true; active = false;
      if (game.turn() === 'b') return finish(true);
      else return finish(false);
    }
    if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition() || game.isInsufficientMaterial()) {
      over = true; active = false;
      return finishDraw();
    }
    return false;
  }

  function finish(won) {
    if (won) {
      ctx.audio.sfx.win();
      ctx.record(gameId, true, PAYOUT);
      result(stage, ui, {
        gameId, won: true, heading: 'CHECKMATE — ROOK FALLS', payout: PAYOUT,
        text: `You trapped the Executioner's king. ${ui.gambler.loseLine}`, onAgain: () => start(),
      });
    } else {
      ctx.audio.sfx.lose?.();
      ctx.audio.sfx.cut();
      const c = eliminationConsequence();
      el(stage, 'ec-consequence').innerHTML = consequenceHtml(c);
      ctx.record(gameId, false, 0);
      result(stage, ui, {
        gameId, won: false, eliminated: true, heading: 'CHECKMATE — THE BOARD GOES DARK',
        text: `Rook's pieces close around your king. ${ui.gambler.winLine}`,
        consequence: c, onAgain: () => start(),
      });
    }
  }
  function finishDraw() {
    ctx.audio.sfx.card();
    ctx.record(gameId, true, 20);
    result(stage, ui, {
      gameId, won: true, heading: 'DRAW ON THE BOARD', payout: 20,
      text: 'Neither side can force the kill. Rook tips his king. The house pays a small draw fee.', onAgain: () => start(),
    });
  }

  function onSquare(sq) {
    if (!active || over || busy || game.turn() !== 'w') return;
    const piece = game.get(sq);
    if (selected && legal.includes(sq)) {
      const from = selected;
      let move;
      try { move = game.move({ from, to: sq, promotion: 'q' }); } catch { move = null; }
      selected = null; legal = [];
      if (!move) { paint(); return; }
      paint();
      paintTaken();
      showBoom(sq, move.captured);
      if (move.captured) status(`Your ${move.piece.toUpperCase()} takes Rook's ${move.captured.toUpperCase()} at ${sq}!`);
      else status(`You play ${move.san}.`);
      ui.setStatus('ROOK MOVES');
      if (!checkEnd()) aiMove();
      return;
    }
    if (piece && piece.color === 'w') {
      selected = sq;
      legal = game.moves({ square: sq, verbose: true }).map((m) => m.to);
      ctx.audio.sfx.click();
      paint();
    } else {
      selected = null; legal = [];
      paint();
    }
  }

  function start() {
    game = new Chess();
    active = true; over = false; busy = false; selected = null; legal = [];
    el(stage, 'ec-consequence').innerHTML = '';
    el(stage, 'ec-fx').innerHTML = '';
    paint(); paintTaken();
    status('Your move. White opens. Each captured piece detonates on the board.');
    ui.setStatus('YOUR MOVE');
  }

  el(stage, 'ec-board').addEventListener('click', (e) => {
    const b = e.target.closest('.ec-sq');
    if (b) onSquare(b.dataset.sq);
  });
  el(stage, 'ec-new').onclick = () => { ctx.audio.sfx.click(); ui.hideOverlay(); start(); };

  intro(stage, ui, {
    gameId,
    text: 'Full chess against the Executioner. Every capture triggers a miniature battlefield blast on the square. Checkmate ends the match: win for cash, or lose and face a fictional elimination consequence.',
    rules: '<b>Win match:</b> +$250 · <b>Draw:</b> +$20 · <b>Checkmate loss:</b> fictional elimination',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
