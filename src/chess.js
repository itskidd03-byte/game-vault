// Chess table: full-rules chess vs the house AI. Pay win: +$150.
import { Chess } from 'chess.js';
import { sfx } from './audio.js';

const GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const PAYOUT = 150;
const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];
const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

function squareIndex(sq) {
  const f = sq.charCodeAt(0) - 97;
  const r = Number(sq[1]) - 1;
  return (7 - r) * 8 + f;
}

function evaluate(game) {
  let score = 0;
  for (const row of game.board()) {
    for (const p of row) {
      if (!p) continue;
      let v = VALUES[p.type] || 0;
      if (p.type === 'p') v += PAWN_PST[squareIndex(p.square)] * (p.color === 'w' ? 1 : -1) * 0.05;
      if (p.type === 'n') v += KNIGHT_PST[squareIndex(p.square)] * (p.color === 'w' ? 1 : -1) * 0.05;
      score += p.color === 'w' ? v : -v;
    }
  }
  return score;
}

// Simple depth-2 alpha-beta search for Crimson (black).
function chooseAIMove(game) {
  const moves = game.moves({ verbose: true });
  if (!moves.length) return null;
  let best = null;
  let bestScore = Infinity;
  // order captures first for better pruning
  moves.sort((a, b) => (b.captured ? VALUES[b.captured] : 0) - (a.captured ? VALUES[a.captured] : 0));
  for (const m of moves) {
    game.move(m);
    let score;
    if (game.isCheckmate()) score = -100000;
    else if (game.isDraw()) score = 0;
    else {
      // White's best reply
      let whiteBest = Infinity;
      const replies = game.moves({ verbose: true });
      for (const r of replies) {
        game.move(r);
        let s = evaluate(game);
        if (game.isCheckmate()) s = 100000;
        else if (game.isDraw()) s = 0;
        game.undo();
        if (s < whiteBest) whiteBest = s;
      }
      score = whiteBest + (Math.random() - 0.5) * 24;
    }
    game.undo();
    if (score < bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function mountChess(stage, ctx) {
  const game = new Chess();
  let selected = null;
  let targets = [];
  let lastMove = null;
  let history = [];
  let busy = false;
  let ended = false;
  let timer = null;
  let flipped = false;

  stage.innerHTML = `
    <div class="mg chess-wrap">
      <div class="chess-board" id="chess-board" aria-label="Chess board"></div>
      <div class="chess-side mg-panel">
        <div class="kicker">DEADLY GAMBIT</div>
        <h3>CHESS TABLE</h3>
        <div class="info-line"><span>You</span><span>IVORY (White)</span></div>
        <div class="info-line"><span>House AI</span><span>CRIMSON (Black)</span></div>
        <div class="info-line"><span>Win payout</span><span>+$${PAYOUT}</span></div>
        <div class="info-line"><span>Draw</span><span>+$20</span></div>
        <div class="mg-status" id="chess-status">Your move. White opens.</div>
        <div class="chess-log mg-panel" id="chess-log"></div>
        <div class="mg-actions">
          <button class="btn-outline gold" id="chess-new" type="button">NEW MATCH</button>
          <button class="btn-outline" id="chess-back" type="button">LEAVE TABLE</button>
        </div>
        <div class="mg-small">Tap a white piece, then tap a green target dot. A red ring is a capture.</div>
      </div>
    </div>
  `;
  const boardEl = stage.querySelector('#chess-board');
  const statusEl = stage.querySelector('#chess-status');
  const logEl = stage.querySelector('#chess-log');

  function setStatus(html) {
    statusEl.innerHTML = html;
  }

  function render() {
    const board = game.board();
    const rows = flipped ? [...board].reverse() : board;
    boardEl.innerHTML = '';
    for (const row of rows) {
      const cells = flipped ? [...row].reverse() : row;
      for (const cell of cells) {
        const sq = cell ? cell.square : null;
        // build square coordinates from position if empty
        void sq;
      }
    }
    // Build squares from coordinates to keep empty squares reliable.
    const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
    const files = flipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (const rank of ranks) {
      for (const file of files) {
        const square = file + rank;
        const p = game.get(square);
        const light = ((file.charCodeAt(0) - 97) + rank) % 2 === 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sq ${light ? 'light' : 'dark'}`;
        btn.dataset.square = square;
        btn.setAttribute('aria-label', square + (p ? ` ${p.color === 'w' ? 'white' : 'black'} ${p.type}` : ' empty'));
        if (selected === square) btn.classList.add('sel');
        if (lastMove && (lastMove.from === square || lastMove.to === square)) btn.classList.add('last');
        const kingSq = game.findPiece ? null : null;
        void kingSq;
        if (game.isCheck() && p && p.type === 'k' && p.color === game.turn()) btn.classList.add('check');
        if (p) {
          const span = document.createElement('span');
          span.className = `pc ${p.color}`;
          span.textContent = GLYPH[p.type];
          btn.appendChild(span);
        }
        if (targets.includes(square)) {
          const t = p ? 'capture' : 'move';
          btn.classList.add(t);
          const dot = document.createElement('span');
          dot.className = 'dot';
          btn.appendChild(dot);
        }
        btn.addEventListener('click', () => onSquare(square));
        boardEl.appendChild(btn);
      }
    }
    logEl.innerHTML = history.length
      ? history.map((h, i) => `<span><b>${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'}</b> ${h}</span>`).join('')
      : '<span>No moves yet.</span>';
  }

  function afterMove() {
    render();
    if (game.isCheckmate()) {
      const loserIsWhite = game.turn() === 'w';
      endGame(!loserIsWhite, loserIsWhite ? 'CHECKMATE — the house wins.' : 'CHECKMATE — you broke the house.');
      return;
    }
    if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition() || game.isInsufficientMaterial()) {
      endGame(null, game.isStalemate() ? 'STALEMATE — a draw.' : 'DRAW — the table splits the pot.');
      return;
    }
    if (game.turn() === 'b') {
      busy = true;
      setStatus('CRIMSON is thinking<span class="thinking">...</span>');
      timer = setTimeout(() => {
        timer = null;
        if (ended) return;
        const m = chooseAIMove(game);
        if (m) {
          game.move(m);
          history.push(m.san);
          lastMove = { from: m.from, to: m.to };
          sfx.card();
          sfx.click();
        }
        busy = false;
        if (!ended) {
          if (game.isCheck()) setStatus('<b>CHECK.</b> Your king is under attack.');
          else setStatus('Your move.');
          afterMove();
        }
      }, 320);
    } else {
      if (game.isCheck()) setStatus('<b>CHECK</b> — defend your king.');
      else setStatus('Your move.');
    }
  }

  function onSquare(square) {
    if (busy || ended) return;
    if (game.turn() !== 'w') return;
    if (selected && targets.includes(square)) {
      const piece = game.get(square);
      const move = { from: selected, to: square };
      if (piece && piece.type === 'p' && (square[1] === '8' || square[1] === '1')) move.promotion = 'q';
      let done = null;
      try {
        done = game.move(move);
      } catch {
        done = null;
      }
      if (done) {
        history.push(done.san);
        lastMove = { from: done.from, to: done.to };
        selected = null;
        targets = [];
        sfx.click();
        if (done.captured) sfx.chip();
        afterMove();
        return;
      }
      selected = null;
      targets = [];
      render();
      return;
    }
    const p = game.get(square);
    if (p && p.color === 'w') {
      selected = square;
      targets = game.moves({ square, verbose: true }).map((m) => m.to);
      sfx.click();
    } else {
      selected = null;
      targets = [];
    }
    render();
  }

  function endGame(win, message) {
    ended = true;
    busy = false;
    if (timer) { clearTimeout(timer); timer = null; }
    let payout = 0;
    if (win === true) payout = PAYOUT;
    else if (win === null) payout = 20;
    if (payout > 0) ctx.addMoney(payout, win === null ? 'Chess — draw' : 'Chess — win');
    ctx.record('chess', win, payout);
    sfx[win ? 'win' : 'lose']();
    if (win) setStatus('<b>CHECKMATE — YOU WIN.</b>');
    else if (win === null) setStatus('<b>DRAW.</b>');
    else setStatus('<b>DEFEAT.</b>');
    const box = document.createElement('div');
    box.className = 'result-box';
    box.innerHTML = `
      <div class="result-card ${win ? '' : 'lose'}">
        <div class="kicker">CHESS TABLE</div>
        <h2>${win === true ? 'VICTORY' : win === null ? 'DRAW' : 'DEFEAT'}</h2>
        <p>${message}</p>
        <div class="result-payout">${win === true ? `+$${PAYOUT} EARNED` : win === null ? '+$20 EARNED' : 'NO PAYOUT'}</div>
        <div class="mg-actions">
          <button class="btn-primary" id="chess-again" type="button">PLAY AGAIN</button>
          <button class="btn-outline" id="chess-leave" type="button">BACK TO VAULT</button>
        </div>
      </div>
    `;
    stage.appendChild(box);
    box.querySelector('#chess-again').addEventListener('click', () => { box.remove(); restart(); });
    box.querySelector('#chess-leave').addEventListener('click', () => ctx.exit());
  }

  function restart() {
    game.reset();
    selected = null;
    targets = [];
    lastMove = null;
    history = [];
    busy = false;
    ended = false;
    if (timer) { clearTimeout(timer); timer = null; }
    setStatus('Your move. White opens.');
    render();
  }

  stage.querySelector('#chess-new').addEventListener('click', () => {
    if (!ended) {
      const box = document.querySelector('#game-stage .result-box');
      if (box) box.remove();
    }
    restart();
  });
  stage.querySelector('#chess-back').addEventListener('click', () => ctx.exit());

  render();

  return () => {
    if (timer) clearTimeout(timer);
  };
}
