// Small alpha-beta chess engine for the Crimson side.
// Uses the chess.js move generator so every move it picks is legal.

const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100000;
const FILE_CENTER = [0.2, 0.6, 0.9, 1.0, 1.0, 0.9, 0.6, 0.2];
const RANK_CENTER = [0.1, 0.35, 0.65, 0.9, 0.9, 0.65, 0.35, 0.1];

function toMove(m) {
  return m.promotion ? { from: m.from, to: m.to, promotion: m.promotion } : { from: m.from, to: m.to };
}

// Positive score = good for Black (the AI).
function evaluate(chess) {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? MATE : -MATE;
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const sign = piece.color === 'b' ? 1 : -1;
      let value = VALUES[piece.type];

      // Central control is worth a little for the mobile pieces.
      if (piece.type !== 'k' && piece.type !== 'p') {
        value += (FILE_CENTER[c] + RANK_CENTER[r]) * (piece.type === 'n' || piece.type === 'b' ? 18 : 8);
      }

      // Push pawns toward promotion.
      if (piece.type === 'p') {
        const progress = piece.color === 'b' ? r - 1 : 6 - r; // 0 at the starting rank
        value += progress * progress * 4.5 + FILE_CENTER[c] * 10;
      }

      // Castled / safer king in the corners with pawn cover.
      if (piece.type === 'k') {
        const file = c;
        if (file === 6 || file === 2) value += 26;
        value -= FILE_CENTER[c] * 12;
      }

      score += sign * value;
    }
  }
  return score;
}

function orderMoves(moves) {
  for (const m of moves) {
    let s = 0;
    if (m.captured) s += 10 * VALUES[m.captured] - VALUES[m.piece];
    if (m.promotion) s += VALUES[m.promotion] + 200;
    if (m.san && m.san.includes('+')) s += 60;
    if (m.san && m.san.includes('#')) s += 10000;
    m._order = s;
  }
  moves.sort((a, b) => b._order - a._order);
}

function search(chess, depth, alpha, beta) {
  if (chess.isCheckmate()) {
    // Side to move is mated. If White is to move, Black delivered mate.
    return chess.turn() === 'w' ? MATE + depth : -MATE - depth;
  }
  if (chess.isDraw()) return 0;
  if (depth <= 0) return evaluate(chess);

  const moves = chess.moves({ verbose: true });
  orderMoves(moves);
  const blackToMove = chess.turn() === 'b';

  if (blackToMove) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(toMove(m));
      const s = search(chess, depth - 1, alpha, beta);
      chess.undo();
      if (s > best) best = s;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  let best = Infinity;
  for (const m of moves) {
    chess.move(toMove(m));
    const s = search(chess, depth - 1, alpha, beta);
    chess.undo();
    if (s < best) best = s;
    if (best < beta) beta = best;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * Pick a move for the AI side. Returns { from, to, promotion? } or null.
 * @param {import('chess.js').Chess} chess
 * @param {number} depth - total plies searched, default 3.
 * @param {'easy'|'normal'|'hard'} level - difficulty level.
 */
export function chooseAIMove(chess, depth = 3, level = 'normal') {
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;

  // Easy: sometimes pick any legal move, so new players can win.
  if (level === 'easy') {
    if (Math.random() < 0.32) {
      return toMove(moves[Math.floor(Math.random() * moves.length)]);
    }
    depth = Math.min(depth, 2);
  } else if (level === 'hard') {
    depth = Math.max(depth, 4);
  }

  orderMoves(moves);
  const noise = level === 'easy' ? 140 : level === 'hard' ? 1.5 : 5;
  const aiTurn = chess.turn();
  const wantsHigh = aiTurn === 'b';
  // Evaluation is always from Black's point of view.
  const sign = wantsHigh ? 1 : -1;

  let bestScore = -Infinity;
  let best = [];
  for (const m of moves) {
    const mv = toMove(m);
    // The search uses a fixed Black/White sign, so for a White AI the best
    // score is the lowest one. Convert to "good for the mover" here.
    chess.move(mv);
    const raw = search(chess, depth - 1, -Infinity, Infinity);
    chess.undo();
    const score = raw * sign + (Math.random() - 0.5) * noise;
    if (score > bestScore + 0.001) {
      bestScore = score;
      best = [mv];
    } else if (Math.abs(score - bestScore) <= 0.001) {
      best.push(mv);
    }
  }
  return best[Math.floor(Math.random() * best.length)] || null;
}
