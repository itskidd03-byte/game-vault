export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8];

export const SQUARE_SIZE = 1;
export const TILE_TOP = 0.08;

export const PIECE_NAMES = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const PIECE_GLYPHS = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
  k: '♚',
};

export const SIDE_NAMES = {
  w: 'IVORY',
  b: 'CRIMSON',
};

export const PIECE_SCALES = {
  p: 0.82,
  r: 1.1,
  n: 0.86,
  b: 0.92,
  q: 0.9,
  k: 0.96,
};

export function squareToWorld(square) {
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]);
  return { x: file - 3.5, z: 3.5 - (rank - 1) };
}

export function worldToSquare(x, z) {
  const file = Math.round(x + 3.5);
  const rank = Math.round(3.5 - z) + 1;
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return `${FILES[file]}${rank}`;
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}
