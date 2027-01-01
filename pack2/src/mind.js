// THE MIND ROOM — 15 playable puzzle rooms. Every puzzle is generated at random on start.

import { Chess } from 'chess.js';
import { setupRoom, finishGame, el, state, randInt, pick, shuffle, clamp, makeBag } from './exp2-common.js';

const sfx = (ctx, name, ...args) => { try { ctx.audio?.sfx?.[name]?.(...args); } catch { /* audio is optional */ } };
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
    const pct = Math.max(0, left) / total;
    const bar = el(stage, barId);
    if (bar) bar.style.width = `${Math.max(0, pct * 100)}%`;
    const t = el(stage, textId);
    if (t) t.textContent = `${Math.ceil(Math.max(0, left) / 1000)}s`;
    if (left <= 0) { dead = true; bag.stop(id); onOpen(); }
  }, 100);
  function onOpen() { if (!dead) { dead = true; bag.stop(id); onEnd(); } }
  return { stop() { dead = true; bag.stop(id); }, add(ms) { left += ms; }, left: () => left };
}

// ---------------------------------------------------------------- 1. THE COMBINATION
const combination = {
  mount(stage, ctx) {
    const gameId = 'combination';
    const bag = makeBag();
    let ui, cur = null, secret = [], len = 3, maxTries = 5, tries = [], entry = '', timer = null, over = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · LOCK TABLE',
      text: 'Crack the combination lock. Each guess gets a clue: correct place and correct digit in the wrong place. You have a short clock and a limited number of attempts.',
      rules: 'Digits do not repeat. Read the clues and narrow the lock.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">LOCK CLOCK</div><div class="x2-clock"><i id="cb-bar" style="width:100%"></i></div><span id="cb-time" class="x2-timer-txt">--</span></div>
        <div id="cb-clues" class="xclues"></div>
        <div class="x2-code" id="cb-code"></div>
        <div class="xkeypad" id="cb-pad">
          ${['1','2','3','4','5','6','7','8','9','0'].map((n) => `<button type="button" class="xkey" data-key="${n}">${n}</button>`).join('')}
          <button type="button" class="xkey wide" data-key="clear">CLEAR</button>
          <button type="button" class="xkey wide go" data-key="enter">TRY LOCK</button>
        </div>
        <div class="xbanner" id="cb-banner">Enter the first guess.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    const root = room.root;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-key]');
      if (!b || over) return;
      sfx(ctx, 'click');
      const k = b.dataset.key;
      if (k === 'clear') { entry = ''; paint(); return; }
      if (k === 'enter') { submit(); return; }
      if (entry.length < len) { entry += k; paint(); }
    });

    function paint() {
      html(stage, 'cb-code', Array.from({ length: len }, (_, i) => `<span class="x2-digit ${i < entry.length ? 'on' : ''}">${entry[i] ?? '·'}</span>`).join(''));
      txt(stage, 'cb-banner', entry.length === len ? 'Press TRY LOCK to test the combination.' : `Enter digit ${entry.length + 1} of ${len}.`);
    }

    function submit() {
      if (entry.length < len) { txt(stage, 'cb-banner', 'The lock needs all digits.'); return; }
      let exact = 0, misplaced = 0;
      for (let i = 0; i < len; i++) {
        if (entry[i] === secret[i]) exact++;
        else if (secret.includes(entry[i])) misplaced++;
      }
      tries.push({ guess: entry, exact, misplaced });
      sfx(ctx, exact === len ? 'win' : 'card');
      if (exact === len) { finish(true); return; }
      paintClues();
      if (tries.length >= maxTries) { finish(false, `The lock jammed after ${maxTries} wrong guesses. The code was ${secret.join('')}.`); return; }
      entry = '';
      paint();
      txt(stage, 'cb-banner', `${tries.length} of ${maxTries} attempts used.`);
    }

    function paintClues() {
      html(stage, 'cb-clues', tries.map((t) => `<div class="xclue"><b>${t.guess}</b><span>${t.exact} correct place · ${t.misplaced} wrong place</span></div>`).join(''));
    }

    function finish(won, why = '') {
      if (over) return;
      over = true;
      bag.clearAll();
      timer?.stop();
      if (won) {
        finishGame(stage, ctx, ui, gameId, {
          won: true, heading: 'LOCK OPENED', diff: cur.diff, score: Math.max(10, (maxTries - tries.length) * 30 + Math.max(0, Math.round(timer.left() / 1000))),
          text: `The code was ${secret.join('')}. The lock drops open in ${tries.length} guess${tries.length === 1 ? '' : 'es'}. ${ui.gambler.loseLine}`,
          onAgain: () => startGame(),
        });
      } else {
        finishGame(stage, ctx, ui, gameId, {
          won: false, heading: 'LOCK JAMMED', diff: cur.diff,
          text: `${why || 'The clock ran out.'} ${ui.gambler.winLine}`,
          onAgain: () => startGame(),
        });
      }
    }

    function startGame() {
      bag.clearAll();
      over = false; entry = ''; tries = []; cur = cur || { diff: 'medium' };
      const d = cur.diff;
      len = d === 'easy' || d === 'medium' ? 3 : 4;
      maxTries = d === 'easy' ? 6 : d === 'medium' ? 5 : 4;
      timer?.stop();
      secret = shuffle('0123456789'.split('')).slice(0, len);
      paintClues(); paint();
      const sum = secret.reduce((a, b) => a + Number(b), 0);
      const seconds = { easy: 100, medium: 85, hard: 70, insane: 55 }[d];
      timer = clock(stage, bag, 'cb-bar', 'cb-time', seconds, () => finish(false, 'The lock timer hit zero.'));
      txt(stage, 'cb-bar', '');
      txt(stage, 'cb-banner', `Lock set: ${len} digits. Digit sum clue: ${sum}. Enter the first guess.`);
      txt(stage, 'x-status', 'LOCK ACTIVE');
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 2. SLIDING NUMBERS
const sliding = {
  mount(stage, ctx) {
    const gameId = 'sliding';
    const bag = makeBag();
    let ui, cur = null, n = 3, tiles = [], blank = 0, moves = 0, ai = 0, aiTime = 40, timer = null, over = false, tickId = null;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · TILE TABLE',
      text: 'Slide the numbered tiles back into order. The Mint AI works its own grid at the same time. Finish the full sequence before the AI finishes.',
      rules: 'Click a tile next to the empty slot to slide it. The goal is 1, 2, 3 … in order.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CIPHER vs YOU</div><div class="x2-clock"><i id="sl-ai" style="width:0%"></i></div><span class="x2-timer-txt">AI</span></div>
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="sl-bar" style="width:100%"></i></div><span id="sl-time" class="x2-timer-txt">--</span></div>
        <div id="sl-board" class="x2-slide"></div>
        <div class="x2-stats"><span>MOVES <b id="sl-moves">0</b></span><span>AI <b id="sl-aip">0%</b></span></div>
        <div class="xbanner" id="sl-banner">Slide the tiles.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-idx]');
      if (!b || over) return;
      const idx = Number(b.dataset.idx);
      const r = Math.floor(idx / n), c = idx % n;
      const br = Math.floor(blank / n), bc = blank % n;
      if (Math.abs(r - br) + Math.abs(c - bc) !== 1) { sfx(ctx, 'click'); return; }
      [tiles[idx], tiles[blank]] = [tiles[blank], tiles[idx]];
      blank = idx; moves++;
      sfx(ctx, 'card');
      paint();
      if (isSolved()) win();
    });
    function isSolved() { return tiles.every((v, i) => v === (i === n * n - 1 ? 0 : i + 1)); }
    function paint() {
      html(stage, 'sl-board', tiles.map((v, i) => `<button type="button" class="x2-tile ${v === 0 ? 'blank' : ''}" data-idx="${i}" ${v === 0 ? 'disabled' : ''} style="grid-template-columns:repeat(${n},1fr)">${v === 0 ? '' : v}</button>`).join(''));
      el(stage, 'sl-board').style.gridTemplateColumns = `repeat(${n}, 1fr)`;
      txt(stage, 'sl-moves', String(moves));
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'SEQUENCE RESTORED', diff: cur.diff, score: Math.max(20, 300 - moves * 3 - Math.round(ai)),
        text: `You solved the ${n}×${n} grid in ${moves} moves while the AI was ${Math.round(ai)}% done. ${ui.gambler.loseLine}`,
        onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: false, heading: reason === 'ai' ? 'CIPHER FINISHED FIRST' : 'TIME UP', diff: cur.diff,
        text: `${reason === 'ai' ? 'The AI completed its grid first.' : 'The clock ran out with tiles still out of order.'} ${ui.gambler.winLine}`,
        onAgain: () => startGame(),
      });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; moves = 0; ai = 0;
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      n = d === 'easy' || d === 'medium' ? 3 : 4;
      aiTime = { easy: 75, medium: 55, hard: 42, insane: 30 }[d];
      tiles = Array.from({ length: n * n }, (_, i) => (i === n * n - 1 ? 0 : i + 1));
      blank = n * n - 1;
      let prev = -1;
      for (let i = 0; i < 90 + n * 20; i++) {
        const r = Math.floor(blank / n), c = blank % n;
        const opts = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([rr, cc]) => rr >= 0 && rr < n && cc >= 0 && cc < n).map(([rr, cc]) => rr * n + cc).filter((x) => x !== prev);
        const idx = pick(opts);
        [tiles[idx], tiles[blank]] = [tiles[blank], tiles[idx]];
        prev = blank; blank = idx;
      }
      if (isSolved()) { prev = blank; const idx = blank === 0 ? 1 : 0; [tiles[idx], tiles[blank]] = [tiles[blank], tiles[idx]]; blank = idx; }
      paint();
      txt(stage, 'x-status', 'REORDER THE GRID');
      const seconds = { easy: 100, medium: 85, hard: 70, insane: 55 }[d];
      timer = clock(stage, bag, 'sl-bar', 'sl-time', seconds, () => lose('time'));
      tickId = bag.every(() => {
        if (over) return;
        ai = Math.min(100, ai + (100 / aiTime) * 0.25);
        const bar = el(stage, 'sl-ai'); if (bar) bar.style.width = `${ai}%`;
        txt(stage, 'sl-aip', `${Math.round(ai)}%`);
        if (ai >= 100) lose('ai');
      }, 250);
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 3. CHECKMATE CHALLENGE
const MATE_FENS = [
  '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
  '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
  '7k/6pp/8/8/8/8/8/R6K w - - 0 1',
  '6k1/8/6K1/8/8/8/8/R7 w - - 0 1',
];
const PIECE_GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚', P: '♙', N: '♘', B: '♗', R: '♖', Q: '♕', K: '♔' };

const checkmate = {
  mount(stage, ctx) {
    const gameId = 'checkmate';
    const bag = makeBag();
    let ui, cur = null, chess = null, selected = null, legal = [], movesLeft = 2, timer = null, over = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · CHESS TABLE',
      text: 'Find the checkmate. You play White against Rook. Every move you make must lead to mate inside the move limit. One wrong line and the Executioner takes the board.',
      rules: 'Click a white piece, then click a green target square. White moves first. Mate before your moves run out.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="cm-bar" style="width:100%"></i></div><span id="cm-time" class="x2-timer-txt">--</span></div>
        <div class="x2-chesswrap">
          <div id="cm-board" class="x2-chess"></div>
          <div class="xchess-side">
            <h3 class="xchess-title">MATE IN ONE</h3>
            <div class="xchess-status" id="cm-status">White to move.</div>
            <div class="x2-stats"><span>MOVES LEFT <b id="cm-moves">2</b></span></div>
            <div class="xsmall" id="cm-taken"></div>
          </div>
        </div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const sq = e.target.closest('[data-sq]');
      if (!sq || over) return;
      const square = sq.dataset.sq;
      const piece = chess.get(square);
      if (selected) {
        if (legal.some((m) => m.to === square)) { playerMove(selected, square); return; }
        if (piece && piece.color === 'w') { select(square); return; }
        selected = null; legal = []; paint();
        return;
      }
      if (piece && piece.color === 'w') { select(square); sfx(ctx, 'click'); }
    });
    function select(sq) {
      selected = sq;
      legal = chess.moves({ square: sq, verbose: true });
      paint();
      txt(stage, 'cm-status', `Selected ${sq}. Choose a green square.`);
    }
    function paint() {
      const board = chess.board();
      let out = '';
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        const sq = 'abcdefgh'[c] + (8 - r);
        const dark = (r + c) % 2 === 1;
        const isSel = selected === sq;
        const isTarget = legal.some((m) => m.to === sq);
        out += `<button type="button" class="x2-sq ${dark ? 'dark' : 'light'} ${isSel ? 'sel' : ''} ${isTarget ? 'target' : ''}" data-sq="${sq}">${cell ? `<span class="x2-piece ${cell.color}">${PIECE_GLYPH[cell.color === 'w' ? cell.type.toUpperCase() : cell.type]}</span>` : ''}</button>`;
      }
      html(stage, 'cm-board', out);
      txt(stage, 'cm-moves', String(movesLeft));
    }
    function playerMove(from, to) {
      try { chess.move({ from, to, promotion: 'q' }); } catch { return; }
      sfx(ctx, 'card');
      selected = null; legal = []; movesLeft--;
      if (chess.isCheckmate()) { win(); return; }
      if (movesLeft <= 0) { lose('You ran out of moves and the mate slipped away.'); return; }
      bag.after(() => {
        if (over) return;
        const reply = chess.moves({ verbose: true });
        if (!reply.length) { if (chess.isCheckmate()) win(); else lose('The position died without a mate.'); return; }
        chess.move(pick(reply));
        sfx(ctx, 'click');
        movesLeft = Math.max(0, movesLeft);
        paint();
        txt(stage, 'cm-status', 'Your move. Find the mate.');
        txt(stage, 'cm-taken', `Last reply: ${chess.history().slice(-1)[0] || ''}`);
        if (movesLeft <= 0) lose('The Executioner survived your move limit.');
      }, 450);
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop(); sfx(ctx, 'win');
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'CHECKMATE', diff: cur.diff, score: Math.max(40, 250 + Math.round(timer.left() / 1000) * 2),
        text: `Mate in ${chess.history().length} plies. ${chess.history().slice(-1)[0]} ends the game. ${ui.gambler.loseLine}`,
        onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop(); sfx(ctx, 'lose');
      finishGame(stage, ctx, ui, gameId, {
        won: false, heading: 'BOARD LOST', diff: cur.diff, text: `${reason} Rook tips his king toward you. ${ui.gambler.winLine}`,
        onAgain: () => startGame(),
      });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; selected = null; legal = [];
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      movesLeft = d === 'easy' ? 3 : d === 'medium' ? 2 : d === 'hard' ? 2 : 1;
      chess = new Chess(pick(MATE_FENS));
      paint();
      txt(stage, 'cm-status', 'White to move. Find the checkmate.');
      txt(stage, 'cm-taken', '');
      txt(stage, 'x-status', 'MATE IN ONE');
      const seconds = { easy: 100, medium: 80, hard: 55, insane: 35 }[d];
      timer = clock(stage, bag, 'cm-bar', 'cm-time', seconds, () => lose('The clock ran out.'));
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 4. WIRE MASTER
const wires = {
  mount(stage, ctx) {
    const gameId = 'wires';
    const bag = makeBag();
    let ui, cur = null, cfg = null, wiresData = [], paths = {}, active = null, used = new Set(), timer = null, over = false;
    const CFG = { easy: { rows: 4, cols: 5, pairs: 2 }, medium: { rows: 6, cols: 6, pairs: 3 }, hard: { rows: 6, cols: 7, pairs: 3 }, insane: { rows: 8, cols: 7, pairs: 4 } };
    const COLORS = ['#ff6b5a', '#ffd27a', '#7dffb0', '#8fd4ff', '#ff9ae0', '#c8a0ff'];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · CIRCUIT TABLE',
      text: 'Connect every pair of matching terminals with a wire. Wires cannot share a cell or cross. Tap a terminal to start, tap empty cells to draw, then tap its twin terminal to finish.',
      rules: 'Each cell holds one wire only. Use CLEAR WIRES to start again.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="wr-bar" style="width:100%"></i></div><span id="wr-time" class="x2-timer-txt">--</span></div>
        <div id="wr-board" class="x2-wiregrid"></div>
        <div class="x2-stats"><span id="wr-progress">WIRES 0 / 0</span><button type="button" class="btn-outline small" id="wr-clear">CLEAR WIRES</button></div>
        <div class="xbanner" id="wr-banner">Tap a terminal to begin.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'wr-clear').onclick = () => { if (over) return; paths = {}; active = null; used = new Set(); sfx(ctx, 'click'); paint(); txt(stage, 'wr-banner', 'Wires cleared.'); };
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-wr]');
      if (!b || over) return;
      const r = Number(b.dataset.r), c = Number(b.dataset.c);
      cellClick(r, c);
    });
    function key(r, c) { return `${r},${c}`; }
    function terminalAt(r, c) { return wiresData.find((w) => (w.a.r === r && w.a.c === c) || (w.b.r === r && w.b.c === c)); }
    function pathEndsAt(r, c) {
      for (const w of wiresData) {
        if (paths[w.id]?.length) { const p = paths[w.id]; const last = p[p.length - 1]; if (last.r === r && last.c === c) return w; }
      }
      return null;
    }
    function cellClick(r, c) {
      const term = terminalAt(r, c);
      if (active == null) {
        if (!term) { txt(stage, 'wr-banner', 'Start on a coloured terminal.'); return; }
        if (paths[term.id]?.done) { txt(stage, 'wr-banner', 'That wire is already connected.'); return; }
        active = term.id; paths[term.id] = [{ r, c }];
        used.add(key(r, c));
        sfx(ctx, 'click'); paint(); txt(stage, 'wr-banner', 'Now tap an empty cell next to the wire tip.');
        return;
      }
      const w = wiresData.find((x) => x.id === active);
      const p = paths[w.id];
      const tip = p[p.length - 1];
      const dist = Math.abs(tip.r - r) + Math.abs(tip.c - c);
      if (dist !== 1) { txt(stage, 'wr-banner', 'Wires must run to a neighbouring cell.'); return; }
      const startCell = w.start === 'a' ? w.a : w.b;
      const endCell = w.start === 'a' ? w.b : w.a;
      if (r === endCell.r && c === endCell.c) {
        paths[w.id].done = true; active = null; sfx(ctx, 'win'); paint(); checkWin(); return;
      }
      if (r === startCell.r && c === startCell.c) { txt(stage, 'wr-banner', 'That is the start of this wire. Reach the matching twin.'); return; }
      if (term) { txt(stage, 'wr-banner', 'Blocked by another terminal.'); return; }
      if (used.has(key(r, c))) { txt(stage, 'wr-banner', 'A wire already uses that cell.'); return; }
      p.push({ r, c }); used.add(key(r, c));
      if (Math.abs(r - endCell.r) + Math.abs(c - endCell.c) === 1) {
        txt(stage, 'wr-banner', 'One step from the twin. Tap the twin terminal to finish.');
      } else {
        txt(stage, 'wr-banner', 'Keep drawing. Tap the twin terminal when you are next to it.');
      }
      sfx(ctx, 'card'); paint();
    }
    function checkWin() {
      if (wiresData.every((w) => paths[w.id]?.done)) win();
    }
    function paint() {
      let out = '';
      for (let r = 0; r < cfg.rows; r++) for (let c = 0; c < cfg.cols; c++) {
        const term = terminalAt(r, c);
        const owner = wiresData.find((w) => paths[w.id]?.some((p) => p.r === r && p.c === c));
        const cls = [];
        let label = '';
        if (owner) {
          const color = COLORS[owner.idx % COLORS.length];
          cls.push('wire');
          if (paths[owner.id]?.done) cls.push('done');
          if (active === owner.id) cls.push('live');
          if (paths[owner.id]?.length && paths[owner.id][paths[owner.id].length - 1].r === r && paths[owner.id][paths[owner.id].length - 1].c === c) cls.push('tip');
        }
        if (term) {
          cls.push('terminal');
          label = owner ? '●' : '◉';
        }
        const style = term ? `--wire:${COLORS[term.idx % COLORS.length]}` : owner ? `--wire:${COLORS[owner.idx % COLORS.length]}` : '';
        out += `<button type="button" class="x2-wcell ${cls.join(' ')}" data-wr="1" data-r="${r}" data-c="${c}" style="${style}">${label}</button>`;
      }
      html(stage, 'wr-board', out);
      el(stage, 'wr-board').style.gridTemplateColumns = `repeat(${cfg.cols}, 1fr)`;
      const done = wiresData.filter((w) => paths[w.id]?.done).length;
      txt(stage, 'wr-progress', `WIRES ${done} / ${wiresData.length}`);
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'CIRCUIT COMPLETE', diff: cur.diff, score: Math.max(20, 220 + Math.round(timer.left() / 1000) * 2),
        text: `All ${wiresData.length} terminal pairs connected without a cross. ${ui.gambler.loseLine}`,
        onAgain: () => startGame(),
      });
    }
    function lose() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'CIRCUIT DEAD', diff: cur.diff, text: `The clock killed the board. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; paths = {}; used = new Set(); active = null;
      cur = cur || { diff: 'medium' };
      cfg = CFG[cur.diff];
      wiresData = [];
      // Each pair lives in its own horizontal 2-row band, so a solution always exists.
      for (let i = 0; i < cfg.pairs; i++) {
        const rTop = i * 2, rBot = rTop + 1;
        const ra = pick([rTop, rBot]);
        const rb = pick([rTop, rBot]);
        const turnCol = randInt(1, cfg.cols - 2);
        const a = { r: ra, c: 0 }, b = { r: rb, c: cfg.cols - 1 };
        // Store the guaranteed solution only as a hint generator; player draws their own path.
        wiresData.push({ id: i, idx: i, a, b, start: 'a', turnCol });
      }
      paint();
      txt(stage, 'wr-banner', 'Tap a terminal to begin.');
      txt(stage, 'x-status', 'DRAW THE WIRES');
      const seconds = { easy: 100, medium: 85, hard: 70, insane: 55 }[cur.diff];
      timer = clock(stage, bag, 'wr-bar', 'wr-time', seconds, () => lose());
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 5. SHAPE SHIFTER
const shapes = {
  mount(stage, ctx) {
    const gameId = 'shapes';
    const bag = makeBag();
    let ui, cur = null, cols = 6, rows = 6, pieces = [], placed = {}, target = new Set(), selected = null, mistakes = 0, timer = null, over = false;
    const COLORS = ['#ff6b5a', '#ffd27a', '#7dffb0', '#8fd4ff', '#ff9ae0'];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · SHAPE TABLE',
      text: 'Rebuild the dark silhouette using every geometric piece. Select a piece, then tap the top-left cell of its slot in the silhouette. Pieces never overlap and never rotate.',
      rules: 'Tap a piece in the tray, then tap the matching top-left cell in the silhouette. Five mistakes break the table.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="sh-bar" style="width:100%"></i></div><span id="sh-time" class="x2-timer-txt">--</span></div>
        <div id="sh-board" class="x2-shapegrid"></div>
        <div class="xlabel">PIECES</div>
        <div id="sh-tray" class="x2-shapetray"></div>
        <div class="xbanner" id="sh-banner">Select a piece.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const p = e.target.closest('[data-piece]');
      if (p && !over) { selected = Number(p.dataset.piece); sfx(ctx, 'click'); paint(); txt(stage, 'sh-banner', 'Now tap the top-left cell of its slot in the silhouette.'); return; }
      const c = e.target.closest('[data-sh]');
      if (c && !over) place(Number(c.dataset.r), Number(c.dataset.c));
    });
    function pieceAt(r, c) { return target.has(`${r},${c}`); }
    function occupied(r, c) { return Object.entries(placed).some(([pid, pos]) => pieces[Number(pid)].cells.some((x) => pos.r + x.r === r && pos.c + x.c === c)); }
    function place(r, c) {
      if (selected == null) { txt(stage, 'sh-banner', 'Select a piece from the tray first.'); return; }
      if (placed[selected]) { txt(stage, 'sh-banner', 'That piece is already on the board.'); return; }
      const pc = pieces[selected];
      const ok = pc.cells.every((x) => pieceAt(r + x.r, c + x.c) && !occupied(r + x.r, c + x.c));
      if (!ok) {
        mistakes++;
        sfx(ctx, 'cut');
        txt(stage, 'sh-banner', `That piece does not fit there. Mistakes: ${mistakes} / 5.`);
        if (mistakes >= 5) lose('Too many bad placements. The silhouette collapsed.');
        return;
      }
      placed[selected] = { r, c };
      selected = null; sfx(ctx, 'card');
      paint();
      if (Object.keys(placed).length === pieces.length) win();
      else txt(stage, 'sh-banner', `Piece placed. ${pieces.length - Object.keys(placed).length} left.`);
    }
    function paint() {
      let out = '';
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const inShape = target.has(`${r},${c}`);
        const owner = Object.entries(placed).find(([pid, pos]) => pieces[Number(pid)].cells.some((x) => pos.r + x.r === r && pos.c + x.c === c));
        const style = owner ? `--pc:${COLORS[Number(owner[0]) % COLORS.length]}` : '';
        out += `<button type="button" class="x2-shcell ${inShape ? 'target' : 'off'} ${owner ? 'filled' : ''}" data-sh="1" data-r="${r}" data-c="${c}" style="${style}"></button>`;
      }
      html(stage, 'sh-board', out);
      el(stage, 'sh-board').style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      html(stage, 'sh-tray', pieces.map((p, i) => {
        const w = Math.max(...p.cells.map((x) => x.c)) + 1, h = Math.max(...p.cells.map((x) => x.r)) + 1;
        const cells = Array.from({ length: w * h }, (_, k) => { const r = Math.floor(k / w), c = k % w; return p.cells.some((x) => x.r === r && x.c === c) ? '<i></i>' : '<span></span>'; }).join('');
        return `<button type="button" class="x2-shpiece ${placed[i] ? 'used' : ''} ${selected === i ? 'sel' : ''}" data-piece="${i}" style="--pc:${COLORS[i % COLORS.length]}" ${placed[i] ? 'disabled' : ''}><div class="x2-minigrid" style="grid-template-columns:repeat(${w}, 1fr)">${cells}</div></button>`;
      }).join(''));
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'SILHOUETTE RESTORED', diff: cur.diff, score: Math.max(25, 300 - mistakes * 30 + Math.round(timer.left() / 1000)),
        text: `All ${pieces.length} pieces locked in with ${mistakes} mistake${mistakes === 1 ? '' : 's'}. ${ui.gambler.loseLine}`,
        onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'SHAPE BROKEN', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; selected = null; placed = {}; mistakes = 0;
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      cols = d === 'easy' ? 5 : 6; rows = d === 'easy' ? 5 : 6;
      const totalCells = { easy: 6, medium: 8, hard: 10, insane: 12 }[d];
      const pieceSizes = { easy: [3, 3], medium: [4, 4], hard: [3, 3, 4], insane: [3, 3, 3, 3] }[d];
      // Grow a connected target polyomino.
      target = new Set();
      const sr = randInt(1, rows - 2), sc = randInt(1, cols - 2);
      target.add(`${sr},${sc}`);
      while (target.size < totalCells) {
        const cells = [...target].map((k) => k.split(',').map(Number));
        const opts = [];
        for (const [r, c] of cells) for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !target.has(`${nr},${nc}`)) opts.push([nr, nc]);
        }
        const [nr, nc] = pick(opts); target.add(`${nr},${nc}`);
      }
      // Partition the target into connected pieces of the chosen sizes.
      let remaining = new Set(target);
      pieces = [];
      for (const size of pieceSizes) {
        const start = pick([...remaining]);
        const cells = [{ r: Number(start.split(',')[0]), c: Number(start.split(',')[1]) }];
        remaining.delete(start);
        while (cells.length < size && remaining.size) {
          const opts = [];
          for (const cell of cells) for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const k = `${cell.r + dr},${cell.c + dc}`;
            if (remaining.has(k)) opts.push([cell.r + dr, cell.c + dc, k]);
          }
          if (!opts.length) break;
          const [r, c, k] = pick(opts);
          cells.push({ r, c }); remaining.delete(k);
        }
        pieces.push({ cells });
      }
      // Any orphan silhouette cells go to the last piece so the union always covers the target.
      if (remaining.size && pieces.length) {
        for (const k of remaining) { const [r, c] = k.split(',').map(Number); pieces[pieces.length - 1].cells.push({ r, c }); }
        remaining = new Set();
      }
      pieces = pieces.map((p) => {
        const minR = Math.min(...p.cells.map((x) => x.r)), minC = Math.min(...p.cells.map((x) => x.c));
        return { cells: p.cells.map((x) => ({ r: x.r - minR, c: x.c - minC })) };
      });
      pieces = shuffle(pieces);
      paint();
      txt(stage, 'sh-banner', 'Select a piece, then tap the top-left cell of its slot.');
      txt(stage, 'x-status', 'REBUILD THE SILHOUETTE');
      const seconds = { easy: 95, medium: 80, hard: 65, insane: 50 }[d];
      timer = clock(stage, bag, 'sh-bar', 'sh-time', seconds, () => lose('The clock ran out.'));
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 6. MEMORY TEST
const SYMBOLS = ['◆', '▲', '●', '■', '★', '✦', '✚', '☾'];
const memorytest = {
  mount(stage, ctx) {
    const gameId = 'memorytest';
    const bag = makeBag();
    let ui, cur = null, seq = [], input = [], round = 0, targetRounds = 4, showMs = 700, inputTimer = null, over = false, showing = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · MEMORY TABLE',
      text: 'Watch the symbols flash one at a time. When the stage goes dark, tap the symbols back in the exact order. Each round adds one more symbol.',
      rules: 'A wrong symbol or a dead input clock ends the run.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">INPUT CLOCK</div><div class="x2-clock"><i id="mt-bar" style="width:100%"></i></div><span id="mt-time" class="x2-timer-txt">--</span></div>
        <div class="x2-stats"><span>ROUND <b id="mt-round">1</b> / <b id="mt-total">4</b></span><span>LENGTH <b id="mt-len">3</b></span></div>
        <div class="x2-memstage" id="mt-stage">READY</div>
        <div id="mt-pad" class="x2-mempad">
          ${SYMBOLS.map((s) => `<button type="button" class="x2-sym" data-sym="${s}">${s}</button>`).join('')}
        </div>
        <div class="xbanner" id="mt-banner">Watch the sequence.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sym]');
      if (!b || over || showing) return;
      const s = b.dataset.sym;
      input.push(s);
      sfx(ctx, 'click');
      txt(stage, 'mt-stage', s);
      if (seq[input.length - 1] !== s) { lose('Wrong symbol. The pattern slipped.'); return; }
      if (input.length === seq.length) {
        round++;
        if (round >= targetRounds) { win(); return; }
        sfx(ctx, 'card');
        inputTimer?.stop();
        txt(stage, 'mt-banner', `Round cleared. Next sequence is longer.`);
        bag.after(() => showRound(), 800);
      }
    });
    function win() {
      if (over) return;
      over = true; bag.clearAll(); inputTimer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'MEMORY HELD', diff: cur.diff, score: Math.round(150 + seq.length * 35),
        text: `You repeated every sequence through round ${targetRounds} (${seq.length} symbols). ${ui.gambler.loseLine}`,
        onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); inputTimer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MEMORY BROKEN', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function showRound() {
      if (over) return;
      showing = true; input = [];
      txt(stage, 'mt-total', String(targetRounds));
      txt(stage, 'mt-round', String(round + 1));
      txt(stage, 'mt-len', String(seq.length));
      txt(stage, 'mt-banner', 'Watch closely…');
      txt(stage, 'x-status', 'MEMORIZE');
      txt(stage, 'mt-stage', '…');
      let i = 0;
      const step = () => {
        if (over) return;
        if (i < seq.length) {
          txt(stage, 'mt-stage', seq[i]);
          sfx(ctx, 'click');
          bag.after(() => { txt(stage, 'mt-stage', '·'); i++; bag.after(step, Math.max(120, showMs * 0.35)); }, showMs);
        } else {
          showing = false;
          txt(stage, 'mt-stage', '?');
          txt(stage, 'mt-banner', 'Your turn. Repeat the sequence.');
          txt(stage, 'x-status', 'REPEAT SEQUENCE');
          inputTimer?.stop();
          inputTimer = clock(stage, bag, 'mt-bar', 'mt-time', Math.max(4, Math.ceil(seq.length * 0.9)), () => lose('The input clock ran out.'));
        }
      };
      step();
    }
    function startGame() {
      bag.clearAll(); inputTimer?.stop(); over = false; showing = false; round = 0; input = [];
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      targetRounds = { easy: 3, medium: 4, hard: 5, insane: 6 }[d];
      showMs = { easy: 900, medium: 760, hard: 600, insane: 470 }[d];
      seq = Array.from({ length: 3 }, () => pick(SYMBOLS));
      txt(stage, 'mt-total', String(targetRounds));
      showRound();
    }
    return () => { bag.clearAll(); inputTimer?.stop(); };
  },
};

// ---------------------------------------------------------------- 7. THE LABYRINTH
const labyrinth = {
  mount(stage, ctx) {
    const gameId = 'labyrinth';
    const bag = makeBag();
    let ui, cur = null, cols = 7, rows = 7, maze = [], player = { r: 0, c: 0 }, exit = { r: 6, c: 6 }, hazard = { r: 3, c: 3 }, timer = null, over = false, stepCount = 0, hazardEvery = 2;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · MAZE FLOOR',
      text: 'Guide the white ball to the exit. The traps move on their own. Walls stop you; the skull stops everything.',
      rules: 'Use the arrow buttons or arrow keys. Reach ★ to win. Do not share a cell with ☠.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="lb-bar" style="width:100%"></i></div><span id="lb-time" class="x2-timer-txt">--</span></div>
        <div id="lb-board" class="x2-maze"></div>
        <div class="x2-dpad">
          <button type="button" class="xmove" data-dir="up">▲</button>
          <div><button type="button" class="xmove" data-dir="left">◀</button><button type="button" class="xmove" data-dir="down">▼</button><button type="button" class="xmove" data-dir="right">▶</button></div>
        </div>
        <div class="xbanner" id="lb-banner">Find the exit. Watch the skull.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    const root = room.root;
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-dir]'); if (b && !over) move(b.dataset.dir); });
    const keyHandler = (e) => {
      if (over) return;
      const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
      if (map[e.code]) { e.preventDefault(); move(map[e.code]); }
    };
    window.addEventListener('keydown', keyHandler);
    function idx(r, c) { return r * cols + c; }
    function cellAt(r, c) { return maze[idx(r, c)]; }
    function move(dir) {
      if (!cellAt(player.r, player.c)) return;
      const walls = cellAt(player.r, player.c);
      let nr = player.r, nc = player.c;
      if (dir === 'up' && !walls.n) nr--; else if (dir === 'down' && !walls.s) nr++;
      else if (dir === 'left' && !walls.w) nc--; else if (dir === 'right' && !walls.e) nc++;
      else { txt(stage, 'lb-banner', 'A wall blocks that way.'); return; }
      player = { r: nr, c: nc }; stepCount++;
      sfx(ctx, 'click');
      if (player.r === hazard.r && player.c === hazard.c) { lose('The skull caught you in the dark.'); return; }
      if (player.r === exit.r && player.c === exit.c) { win(); return; }
      if (stepCount % hazardEvery === 0) moveHazard();
      if (!over && player.r === hazard.r && player.c === hazard.c) { lose('The skull caught you.'); return; }
      paint();
    }
    function moveHazard() {
      const h = cellAt(hazard.r, hazard.c);
      if (!h) return;
      const opts = [];
      if (!h.n) opts.push([hazard.r - 1, hazard.c]);
      if (!h.s) opts.push([hazard.r + 1, hazard.c]);
      if (!h.w) opts.push([hazard.r, hazard.c - 1]);
      if (!h.e) opts.push([hazard.r, hazard.c + 1]);
      if (!opts.length) return;
      let [nr, nc] = pick(opts);
      // Bias toward the player at higher difficulty.
      if (Math.random() < (cur.diff === 'insane' ? 0.65 : cur.diff === 'hard' ? 0.5 : 0.3)) {
        opts.sort((a, b) => (Math.abs(a[0] - player.r) + Math.abs(a[1] - player.c)) - (Math.abs(b[0] - player.r) + Math.abs(b[1] - player.c)));
        [nr, nc] = opts[0];
      }
      hazard = { r: nr, c: nc };
    }
    function paint() {
      let out = '';
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const cell = cellAt(r, c);
        const cls = ['x2-mcell'];
        if (cell.n) cls.push('wn'); if (cell.s) cls.push('ws'); if (cell.w) cls.push('ww'); if (cell.e) cls.push('we');
        let label = '';
        if (player.r === r && player.c === c) { label = '●'; cls.push('ball'); }
        else if (hazard.r === r && hazard.c === c) { label = '☠'; cls.push('hazard-cell'); }
        else if (exit.r === r && exit.c === c) { label = '★'; cls.push('exit'); }
        out += `<div class="${cls.join(' ')}">${label}</div>`;
      }
      html(stage, 'lb-board', out);
      el(stage, 'lb-board').style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    }
    function generateMaze() {
      maze = Array.from({ length: rows * cols }, () => ({ n: true, s: true, e: true, w: true, v: false }));
      const stack = [[0, 0]];
      cellAt(0, 0).v = true;
      while (stack.length) {
        const [r, c] = stack[stack.length - 1];
        const neighbors = [];
        if (r > 0 && !cellAt(r - 1, c).v) neighbors.push(['n', r - 1, c, 's']);
        if (r < rows - 1 && !cellAt(r + 1, c).v) neighbors.push(['s', r + 1, c, 'n']);
        if (c > 0 && !cellAt(r, c - 1).v) neighbors.push(['w', r, c - 1, 'e']);
        if (c < cols - 1 && !cellAt(r, c + 1).v) neighbors.push(['e', r, c + 1, 'w']);
        if (!neighbors.length) { stack.pop(); continue; }
        const [d, nr, nc, back] = pick(neighbors);
        cellAt(r, c)[d] = false;
        cellAt(nr, nc)[back] = false;
        cellAt(nr, nc).v = true;
        stack.push([nr, nc]);
      }
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'MAZE CLEARED', diff: cur.diff, score: Math.max(30, 260 - stepCount * 2 + Math.round(timer.left() / 1000) * 2),
        text: `You escaped in ${stepCount} steps. ${ui.gambler.loseLine}`, onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop(); sfx(ctx, 'cut');
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'TRAP SPRUNG', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; stepCount = 0;
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      cols = rows = { easy: 7, medium: 9, hard: 11, insane: 13 }[d];
      hazardEvery = d === 'easy' ? 2 : d === 'medium' ? 2 : 1;
      generateMaze();
      player = { r: 0, c: 0 }; exit = { r: rows - 1, c: cols - 1 }; hazard = { r: Math.floor(rows / 2), c: Math.floor(cols / 2) };
      paint();
      txt(stage, 'x-status', 'FIND THE EXIT');
      const seconds = { easy: 100, medium: 85, hard: 70, insane: 55 }[d];
      timer = clock(stage, bag, 'lb-bar', 'lb-time', seconds, () => lose('The maze went dark.'));
    }
    return () => { bag.clearAll(); timer?.stop(); window.removeEventListener('keydown', keyHandler); };
  },
};

// ---------------------------------------------------------------- 8. SYMBOL DECODER
const DECODE_SYMS = ['★', '▲', '●', '◆', '✦', '☾', '♠', '♦'];
const decoder = {
  mount(stage, ctx) {
    const gameId = 'decoder';
    const bag = makeBag();
    let ui, cur = null, map = {}, targetSym = '', options = [], timer = null, over = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · CIPHER TABLE',
      text: 'Every symbol has a secret number. Use the true equations on the wall to work out the value of the star symbol.',
      rules: 'Each symbol is a different number from 1 upward. Pick the value of the target symbol.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="dc-bar" style="width:100%"></i></div><span id="dc-time" class="x2-timer-txt">--</span></div>
        <div class="x2-question" id="dc-target">? = ?</div>
        <div id="dc-clues" class="xclues"></div>
        <div id="dc-options" class="xcount-options"></div>
        <div class="xbanner" id="dc-banner">Read the clues and pick the value.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-val]');
      if (!b || over) return;
      const val = Number(b.dataset.val);
      if (val === map[targetSym]) {
        sfx(ctx, 'win');
        win();
      } else {
        sfx(ctx, 'cut');
        lose(`You picked ${val}. The correct value was ${map[targetSym]}.`);
      }
    });
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'CODE BROKEN', diff: cur.diff, score: Math.max(25, 200 + Math.round(timer.left() / 1000) * 2),
        text: `The star symbol equals ${map[targetSym]}. ${ui.gambler.loseLine}`, onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'WRONG CODE', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false;
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      const n = { easy: 4, medium: 5, hard: 6, insane: 7 }[d];
      const syms = shuffle(DECODE_SYMS).slice(0, n);
      const vals = shuffle(Array.from({ length: n }, (_, i) => i + 1));
      map = Object.fromEntries(syms.map((s, i) => [s, vals[i]]));
      targetSym = pick(syms);
      const others = syms.filter((s) => s !== targetSym);
      const known = shuffle(others).slice(0, Math.max(1, n - 3));
      const clues = [];
      for (const s of known) clues.push(`<div class="xclue"><b>${s}</b><span>= ${map[s]}</span></div>`);
      const sumCount = n <= 5 ? 2 : 3;
      for (let i = 0; i < sumCount; i++) {
        const a = syms[i], b = syms[(i + 1 + (i % 2)) % n === i ? (i + 2) % n : (i + 1 + (i % 2)) % n];
        if (a === b) continue;
        clues.push(`<div class="xclue"><b>${a} + ${b}</b><span>= ${map[a] + map[b]}</span></div>`);
      }
      if (!clues.some((c) => c.includes(targetSym))) {
        const partner = known[0];
        clues.push(`<div class="xclue"><b>${targetSym} + ${partner}</b><span>= ${map[targetSym] + map[partner]}</span></div>`);
      }
      const set = new Set([map[targetSym]]);
      while (set.size < 4) { const v = randInt(1, n); set.add(v); }
      options = shuffle([...set]);
      txt(stage, 'dc-target', `${targetSym} = ?`);
      html(stage, 'dc-clues', shuffle(clues).join(''));
      html(stage, 'dc-options', options.map((v) => `<button type="button" class="xopt" data-val="${v}">${v}</button>`).join(''));
      txt(stage, 'dc-banner', 'Read the clues and pick the value.');
      txt(stage, 'x-status', 'DECODE THE SYMBOLS');
      const seconds = { easy: 75, medium: 60, hard: 45, insane: 32 }[d];
      timer = clock(stage, bag, 'dc-bar', 'dc-time', seconds, () => lose('The cipher table went dark.'));
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 9. GEAR GRINDER
const DIRS = ['n', 'e', 's', 'w'];
const DR = { n: -1, e: 0, s: 1, w: 0 };
const DC = { n: 0, e: 1, s: 0, w: -1 };
const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
const gears = {
  mount(stage, ctx) {
    const gameId = 'gears';
    const bag = makeBag();
    let ui, cur = null, n = 5, startCell = { r: 0, c: 0 }, endCell = { r: 0, c: 4 }, tiles = new Map(), rot = {}, timer = null, over = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · MACHINE TABLE',
      text: 'Rotate the gears until power runs from the left mechanism to the target gear on the right. Powered gears glow gold.',
      rules: 'Tap any gear to turn it 90 degrees. Arms must meet arm-to-arm to pass power.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="gr-bar" style="width:100%"></i></div><span id="gr-time" class="x2-timer-txt">--</span></div>
        <div class="x2-gearwrap"><span class="x2-source">⚡</span><div id="gr-board" class="x2-gearb"></div><span class="x2-dest">◎</span></div>
        <div class="x2-stats"><span>ROTATIONS <b id="gr-rot">0</b></span><span id="gr-prog">POWER 0%</span></div>
        <div class="xbanner" id="gr-banner">Turn the gears. Light the target.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-gear]');
      if (!b || over) return;
      const k = b.dataset.gear;
      rot[k] = ((rot[k] || 0) + 1) % 4;
      sfx(ctx, 'click');
      paint();
      if (poweredSet().has(`${endCell.r},${endCell.c}`)) win();
    });
    function armsAt(k) {
      const base = tiles.get(k);
      if (!base) return [];
      const r = rot[k] || 0;
      return base.map((d) => DIRS[(DIRS.indexOf(d) + r) % 4]);
    }
    function poweredSet() {
      const powered = new Set();
      const startKey = `${startCell.r},${startCell.c}`;
      if (!tiles.has(startKey) || !armsAt(startKey).includes('w')) return powered;
      const queue = [startKey]; powered.add(startKey);
      while (queue.length) {
        const k = queue.shift();
        const [r, c] = k.split(',').map(Number);
        for (const d of armsAt(k)) {
          const nr = r + DR[d], nc = c + DC[d], nk = `${nr},${nc}`;
          if (!tiles.has(nk)) continue;
          if (!armsAt(nk).includes(OPP[d])) continue;
          if (!powered.has(nk)) { powered.add(nk); queue.push(nk); }
        }
      }
      return powered;
    }
    function paint() {
      const power = poweredSet();
      let out = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const k = `${r},${c}`;
        if (!tiles.has(k)) { out += `<div class="x2-gearcell empty"></div>`; continue; }
        const arms = armsAt(k);
        const rotDeg = (rot[k] || 0) * 90;
        const on = power.has(k);
        out += `<button type="button" class="x2-gearbtn ${on ? 'powered' : ''} ${k === `${endCell.r},${endCell.c}` ? 'targetgear' : ''}" data-gear="${k}"><span class="x2-gear" style="transform:rotate(${rotDeg}deg)"><i class="arm n ${arms.includes('n') ? 'on' : ''}"></i><i class="arm e ${arms.includes('e') ? 'on' : ''}"></i><i class="arm s ${arms.includes('s') ? 'on' : ''}"></i><i class="arm w ${arms.includes('w') ? 'on' : ''}"></i></span></button>`;
      }
      html(stage, 'gr-board', out);
      el(stage, 'gr-board').style.gridTemplateColumns = `repeat(${n}, 1fr)`;
      txt(stage, 'gr-rot', String(Object.values(rot).reduce((a, b) => a + b, 0)));
      txt(stage, 'gr-prog', `POWER ${Math.round((power.size / Math.max(1, tiles.size)) * 100)}%`);
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'POWER FLOWING', diff: cur.diff, score: Math.max(25, 240 + Math.round(timer.left() / 1000) * 2 - Object.values(rot).reduce((a, b) => a + b, 0)),
        text: `Power reached the target gear. ${ui.gambler.loseLine}`, onAgain: () => startGame(),
      });
    }
    function lose() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MACHINE SEIZED', diff: cur.diff, text: `The gears ground to a stop. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; tiles = new Map(); rot = {};
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      n = { easy: 4, medium: 5, hard: 6, insane: 7 }[d];
      startCell = { r: randInt(0, n - 1), c: 0 };
      endCell = { r: randInt(0, n - 1), c: n - 1 };
      // Build a simple random path that moves right, with vertical steps, never revisiting.
      const path = [];
      const visited = new Set();
      let r = startCell.r, c = 0;
      path.push([r, c]); visited.add(`${r},${c}`);
      while (c < n - 1) {
        const stepsRight = randInt(1, 2);
        for (let i = 0; i < stepsRight && c < n - 1; i++) { c++; if (!visited.has(`${r},${c}`)) { path.push([r, c]); visited.add(`${r},${c}`); } }
        if (c >= n - 1) break;
        const wantR = endCell.r;
        if (r !== wantR && Math.random() < 0.75) {
          const dir = wantR > r ? 1 : -1;
          const nr = r + dir;
          if (nr >= 0 && nr < n && !visited.has(`${nr},${c}`)) { r = nr; path.push([r, c]); visited.add(`${r},${c}`); }
        }
      }
      while (r !== endCell.r) {
        const dir = endCell.r > r ? 1 : -1;
        const nr = r + dir;
        if (nr >= 0 && nr < n && !visited.has(`${nr},${c}`)) { r = nr; path.push([r, c]); visited.add(`${r},${c}`); }
        else break;
      }
      // Guarantee the end cell is on the path at the last column.
      if (!path.some(([pr, pc]) => pr === endCell.r && pc === endCell.c)) {
        // rebuild a simple guaranteed path: horizontal on start row to end column, then vertical to end row
        path.length = 0; visited.clear();
        r = startCell.r; c = 0;
        const turnCol = randInt(1, n - 2);
        for (let x = 0; x <= turnCol; x++) { path.push([r, x]); visited.add(`${r},${x}`); }
        const dir = endCell.r >= r ? 1 : -1;
        while (r !== endCell.r) { r += dir; path.push([r, turnCol]); visited.add(`${r},${turnCol}`); }
        for (let x = turnCol + 1; x < n; x++) { path.push([r, x]); visited.add(`${r},${x}`); }
        endCell = { r, c: n - 1 };
      }
      for (let i = 0; i < path.length; i++) {
        const [pr, pc] = path[i]; const k = `${pr},${pc}`;
        const conns = [];
        if (i > 0) { const [qr, qc] = path[i - 1]; conns.push(qr < pr ? 'n' : qr > pr ? 's' : qc < pc ? 'w' : 'e'); }
        if (i < path.length - 1) { const [qr, qc] = path[i + 1]; conns.push(qr < pr ? 'n' : qr > pr ? 's' : qc < pc ? 'w' : 'e'); }
        if (k === `${startCell.r},${startCell.c}`) conns.push('w');
        if (pr === endCell.r && pc === endCell.c) conns.push('e');
        tiles.set(k, [...new Set(conns)]);
        rot[k] = randInt(0, 3);
      }
      // Decoy gears that are not connected to the solution.
      const decoys = { easy: 1, medium: 2, hard: 3, insane: 4 }[d];
      let added = 0, guard = 0;
      while (added < decoys && guard++ < 100) {
        const rr = randInt(0, n - 1), cc = randInt(0, n - 1); const k = `${rr},${cc}`;
        if (tiles.has(k)) continue;
        const dirs = shuffle(['n', 'e', 's', 'w']).slice(0, 2);
        tiles.set(k, dirs); rot[k] = randInt(0, 3); added++;
      }
      let attempts = 0;
      while (poweredSet().has(`${endCell.r},${endCell.c}`) && attempts++ < 20) {
        for (const k of tiles.keys()) if (k !== `${startCell.r},${startCell.c}` && k !== `${endCell.r},${endCell.c}`) rot[k] = (rot[k] + 1) % 4;
      }
      paint();
      txt(stage, 'x-status', 'ROTATE THE GEARS');
      const seconds = { easy: 95, medium: 80, hard: 65, insane: 50 }[d];
      timer = clock(stage, bag, 'gr-bar', 'gr-time', seconds, () => lose());
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 10. MATCHSTICK MADNESS
const SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const SEG_POS = { a: [15, 5, 70, 8], b: [77, 15, 8, 42], c: [77, 58, 8, 42], d: [15, 90, 70, 8], e: [8, 58, 8, 42], f: [8, 15, 8, 42], g: [15, 48, 70, 8] };
const segDigit = (set) => Object.keys(SEGS).find((d) => SEGS[d].split('').sort().join('') === [...set].sort().join(''));
const matchstick = {
  mount(stage, ctx) {
    const gameId = 'matchstick';
    const bag = makeBag();
    let ui, cur = null, sticks = [], initial = [], selected = null, movesLeft = 0, timer = null, over = false, eq = null;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · MATCH TABLE',
      text: 'The equation is wrong. Move the matchsticks to make it true. Tap a lit matchstick, then tap an empty slot. You have a fixed number of moves and a clock.',
      rules: 'Only the six digits can change. The + and = signs stay fixed. When the digits form a true sum, the lock opens.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="ms-bar" style="width:100%"></i></div><span id="ms-time" class="x2-timer-txt">--</span></div>
        <div class="x2-matchwrap" id="ms-board"></div>
        <div class="x2-stats"><span>MOVES LEFT <b id="ms-moves">1</b></span><button type="button" class="btn-outline small" id="ms-reset">RESET</button></div>
        <div class="xbanner" id="ms-banner">Tap a lit matchstick, then an empty slot.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'ms-reset').onclick = () => {
      if (over) return;
      sticks = initial.map((s) => [...s]); selected = null; movesLeft = maxMoves();
      sfx(ctx, 'click'); paint(); txt(stage, 'ms-banner', 'Board reset. Move the matchsticks.');
    };
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-seg]');
      if (!b || over) return;
      const gi = Number(b.dataset.digit), seg = b.dataset.seg;
      if (sticks[gi].includes(seg)) {
        selected = selected && selected.gi === gi && selected.seg === seg ? null : { gi, seg };
        sfx(ctx, 'click'); paint(); return;
      }
      if (!selected) { txt(stage, 'ms-banner', 'Pick a lit matchstick first.'); return; }
      if (movesLeft <= 0) { txt(stage, 'ms-banner', 'No moves left. Press RESET to try again.'); return; }
      sticks[selected.gi] = sticks[selected.gi].filter((s) => s !== selected.seg);
      sticks[gi].push(seg);
      selected = null; movesLeft--;
      sfx(ctx, 'card'); paint();
      const digits = sticks.map((set) => segDigit(set));
      const val = (arr) => (arr.includes(undefined) ? null : arr.map((d) => Number(d)));
      const nums = val(digits);
      if (nums) {
        const [x, y, z] = nums;
        if (x + y === z) { win(); return; }
      }
      if (movesLeft <= 0) {
        const msg = nums ? `${nums[0]} + ${nums[1]} = ${nums[2]} is still wrong.` : 'Those sticks do not make three real digits.';
        lose(msg);
      } else {
        txt(stage, 'ms-banner', nums ? `${nums[0]} + ${nums[1]} = ${nums[2]} is not true yet.` : 'One matchstick must move to a valid slot.');
      }
    });
    function maxMoves() { return cur.diff === 'easy' || cur.diff === 'medium' ? 1 : 2; }
    function paint() {
      const digitHtml = (gi) => {
        const set = sticks[gi];
        return `<div class="x2-mdigit">${'abcdefg'.split('').map((seg) => {
          const [left, top, w, h] = SEG_POS[seg];
          const on = set.includes(seg);
          return `<button type="button" class="x2-match ${on ? 'on' : 'off'} ${selected && selected.gi === gi && selected.seg === seg ? 'sel' : ''}" data-seg="${seg}" data-digit="${gi}" style="left:${left}%;top:${top}%;width:${w}%;height:${h}%"></button>`;
        }).join('')}</div>`;
      };
      html(stage, 'ms-board', `${digitHtml(0)}<span class="x2-msign">+</span>${digitHtml(1)}<span class="x2-msign">=</span>${digitHtml(2)}`);
      txt(stage, 'ms-moves', String(movesLeft));
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      const digits = sticks.map((set) => segDigit(set));
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'EQUATION TRUE', diff: cur.diff, score: Math.max(25, 220 + Math.round(timer.left() / 1000) * 2),
        text: `${digits[0]} + ${digits[1]} = ${digits[2]}. The matchsticks agree. ${ui.gambler.loseLine}`,
        onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'EQUATION DEAD', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; cur = cur || { diff: 'medium' };
      const d = cur.diff;
      // Pick a true single-digit equation and scramble it with valid digit-to-digit stick moves.
      let solved = null;
      for (let i = 0; i < 100 && !solved; i++) {
        const a = randInt(1, 8), b = randInt(1, 9 - a), c = a + b;
        if (c <= 9 && a >= 1 && b >= 1) solved = [a, b, c];
      }
      solved = solved || [3, 4, 7];
      const base = solved.map((n) => SEGS[n].split(''));
      const targetMoves = maxMoves();
      let scrambled = null;
      for (let attempt = 0; attempt < 60 && !scrambled; attempt++) {
        let sets = base.map((s) => [...s]);
        let ok = true;
        for (let m = 0; m < targetMoves; m++) {
          const options = [];
          for (let gi = 0; gi < 3; gi++) for (const seg of sets[gi]) {
            const without = sets[gi].filter((s) => s !== seg);
            if (!segDigit(without)) continue;
            for (let gj = 0; gj < 3; gj++) for (const empty of 'abcdefg'.split('')) {
              if (sets[gj].includes(empty)) continue;
              const added = [...sets[gj], empty];
              const dig = segDigit(added);
              if (!dig) continue;
              // avoid turning 0 into 0 by moving a stick inside the same digit
              if (gi === gj) { if (segDigit(without) === segDigit(added)) continue; }
              options.push({ gi, seg, gj, empty });
            }
          }
          if (!options.length) { ok = false; break; }
          const mv = pick(options);
          sets[mv.gi] = sets[mv.gi].filter((s) => s !== mv.seg);
          sets[mv.gj].push(mv.empty);
        }
        if (!ok) continue;
        const digs = sets.map((s) => segDigit(s));
        if (!digs.includes(undefined) && digs[0] + digs[1] !== digs[2]) scrambled = sets;
      }
      sticks = (scrambled || base.map((s) => [...s])).map((s) => [...s]);
      if (!scrambled) {
        // guaranteed fallback: 7 + 5 = 5. Move segment 'a' from the 7 to the last 5 (add 'e') to make 1 + 5 = 6.
        sticks = [SEGS[7].split(''), SEGS[5].split(''), SEGS[5].split('')];
      }
      initial = sticks.map((s) => [...s]);
      movesLeft = maxMoves(); selected = null;
      paint();
      txt(stage, 'x-status', 'FIX THE EQUATION');
      const seconds = { easy: 90, medium: 75, hard: 60, insane: 45 }[d];
      timer = clock(stage, bag, 'ms-bar', 'ms-time', seconds, () => lose('The clock burned out.'));
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 11. SAFE CRACKER
const safecracker = {
  mount(stage, ctx) {
    const gameId = 'safecracker';
    const bag = makeBag();
    let ui, cur = null, code = [], entry = '', triesLeft = 2, clues = [], solvedAttempts = 0, timer = null, over = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · SAFE TABLE',
      text: 'A wall of logic clues guards a three-digit safe. Work out the code and open it before your two attempts run out. The prize inside is random.',
      rules: 'Clues are all true. Enter three digits and press OPEN SAFE. A wrong try only tells you how many digits are in the right place.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="sc-bar" style="width:100%"></i></div><span id="sc-time" class="x2-timer-txt">--</span></div>
        <div id="sc-clues" class="xclues"></div>
        <div class="x2-code" id="sc-code"></div>
        <div class="xkeypad" id="sc-pad">
          ${['1','2','3','4','5','6','7','8','9','0'].map((n) => `<button type="button" class="xkey" data-key="${n}">${n}</button>`).join('')}
          <button type="button" class="xkey wide" data-key="clear">CLEAR</button>
          <button type="button" class="xkey wide go" data-key="enter">OPEN SAFE</button>
        </div>
        <div class="xbanner" id="sc-banner">Read the clues.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-key]');
      if (!b || over) return;
      sfx(ctx, 'click');
      const k = b.dataset.key;
      if (k === 'clear') { entry = ''; paint(); return; }
      if (k === 'enter') { submit(); return; }
      if (entry.length < 3) { entry += k; paint(); }
    });
    function paint() {
      html(stage, 'sc-code', Array.from({ length: 3 }, (_, i) => `<span class="x2-digit ${i < entry.length ? 'on' : ''}">${entry[i] ?? '·'}</span>`).join(''));
    }
    function makeClues(c) {
      const [a, b, d] = c.map(Number);
      const p1 = b - a, p2 = d - b;
      const rel = (n) => n > 0 ? `${n} greater than` : n < 0 ? `${-n} less than` : 'equal to';
      return shuffle([
        `The first digit is ${a % 2 === 0 ? 'even' : 'odd'}.`,
        `The digits add up to ${a + b + d}.`,
        `The second digit is ${rel(p1)} the first digit.`,
        `The last digit is ${rel(p2)} the second digit.`,
      ]);
    }
    function submit() {
      if (entry.length < 3) { txt(stage, 'sc-banner', 'The safe needs three digits.'); return; }
      const bulls = entry.split('').filter((d, i) => d === code[i]).length;
      triesLeft--;
      if (bulls === 3) { win(); return; }
      sfx(ctx, 'cut');
      if (triesLeft <= 0) { lose(`Wrong code. ${bulls} digit${bulls === 1 ? '' : 's'} was in the right place. The safe locks.`); return; }
      entry = ''; paint();
      txt(stage, 'sc-banner', `Wrong code. ${bulls} digit${bulls === 1 ? '' : 's'} in the right place. One attempt left.`);
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop(); sfx(ctx, 'win');
      const prize = Math.round((state.GAME_INFO[gameId].payout * cur.cfg.mult) * (0.8 + Math.random() * 0.7));
      const secsLeft = Math.round(timer.left() / 1000);
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'SAFE OPEN', diff: cur.diff, basePay: cur.basePay ?? state.GAME_INFO[gameId].payout,
        score: Math.max(30, 250 + secsLeft * 2),
        text: `The safe clicks open on ${code.join('')}. Inside: a random cash prize of ${state.formatMoney(prize)}. ${ui.gambler.loseLine}`,
        extraHtml: `<div class="xwin-box">SAFE PRIZE: ${state.formatMoney(prize)}</div>`,
        onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'SAFE LOCKED', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; entry = '';
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      triesLeft = d === 'easy' ? 3 : 2;
      const digs = shuffle('0123456789'.split('')).slice(0, 3);
      code = digs;
      clues = makeClues(code);
      html(stage, 'sc-clues', clues.map((cl) => `<div class="xclue"><b>CLUE</b><span>${cl}</span></div>`).join(''));
      paint();
      txt(stage, 'sc-banner', `${triesLeft} attempts. Read the clues and enter the three-digit code.`);
      txt(stage, 'x-status', 'CRACK THE SAFE');
      const seconds = { easy: 95, medium: 80, hard: 65, insane: 50 }[d];
      timer = clock(stage, bag, 'sc-bar', 'sc-time', seconds, () => lose('The clock ran out before the safe opened.'));
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 12. COLOR CHAOS
const TUBE_COLORS = ['#ff5a7a', '#ffc857', '#53d769', '#54a8ff', '#c58bff', '#ff8f4d'];
const colorchaos = {
  mount(stage, ctx) {
    const gameId = 'colorchaos';
    const bag = makeBag();
    let ui, cur = null, tubes = [], initial = [], capacity = 4, picked = null, movesLeft = 0, moveLimit = 0, timer = null, over = false, numColors = 3;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · COLOR TABLE',
      text: 'Pour the colored liquids until every tube holds one color only. Tap a tube to lift its top liquid, then tap another tube to pour. Empty tubes help. You have a fixed number of pours.',
      rules: 'You can pour onto the same color or into an empty tube. A colored tube cannot pour onto a different color. RESET restores the starting layout.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="cc-bar" style="width:100%"></i></div><span id="cc-time" class="x2-timer-txt">--</span></div>
        <div id="cc-tubes" class="x2-tubes"></div>
        <div class="x2-stats"><span>POURS LEFT <b id="cc-moves">0</b></span><button type="button" class="btn-outline small" id="cc-reset">RESET GLASS</button></div>
        <div class="xbanner" id="cc-banner">Tap a tube to pick up its top color.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'cc-reset').onclick = () => {
      if (over) return;
      tubes = initial.map((t) => [...t]); picked = null; movesLeft = moveLimit; sfx(ctx, 'click'); paint(); txt(stage, 'cc-banner', 'Liquids restored. Tap a tube to pour.');
    };
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tube]');
      if (!b || over) return;
      tubeClick(Number(b.dataset.tube));
    });
    function isSolved() {
      return tubes.every((t) => t.length === 0 || (t.length === capacity && t.every((c) => c === t[0])));
    }
    function tubeClick(i) {
      const t = tubes[i];
      if (picked == null) {
        if (!t.length) { txt(stage, 'cc-banner', 'That tube is empty.'); return; }
        picked = i; sfx(ctx, 'click'); paint();
        txt(stage, 'cc-banner', 'Now tap another tube to pour.');
        return;
      }
      if (picked === i) { picked = null; sfx(ctx, 'click'); paint(); txt(stage, 'cc-banner', 'Pour cancelled.'); return; }
      const src = tubes[picked], dst = tubes[i];
      if (!src.length) { picked = null; paint(); return; }
      const color = src[src.length - 1];
      const run = [];
      for (let k = src.length - 1; k >= 0 && src[k] === color; k--) run.push(color);
      if (dst.length >= capacity) { txt(stage, 'cc-banner', 'That tube is full.'); return; }
      if (dst.length && dst[dst.length - 1] !== color) { txt(stage, 'cc-banner', 'You can only pour on the same color or into an empty tube.'); return; }
      const space = capacity - dst.length;
      const amount = Math.min(run.length, space);
      for (let k = 0; k < amount; k++) { src.pop(); dst.push(color); }
      picked = null; movesLeft--;
      sfx(ctx, 'card'); paint();
      if (isSolved()) { win(); return; }
      if (movesLeft <= 0) { lose('Zero pours left and the colors are still mixed.'); return; }
      txt(stage, 'cc-banner', `Pour made. ${movesLeft} pours left.`);
    }
    function paint() {
      html(stage, 'cc-tubes', tubes.map((t, i) => {
        const stack = Array.from({ length: capacity }, (_, k) => k).reverse().map((k) => {
          const c = t[k];
          return `<span class="x2-liquid" style="${c ? `background:${c}` : ''}"></span>`;
        }).join('');
        return `<button type="button" class="x2-tube ${picked === i ? 'picked' : ''}" data-tube="${i}"><span class="x2-tubeglass">${stack}</span></button>`;
      }).join(''));
      txt(stage, 'cc-moves', String(Math.max(0, movesLeft)));
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'COLORS SORTED', diff: cur.diff, score: Math.max(25, 240 + movesLeft * 20 + Math.round(timer.left() / 1000)),
        text: `Every tube is sorted with ${movesLeft} pour${movesLeft === 1 ? '' : 's'} to spare. ${ui.gambler.loseLine}`, onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MIXED UP', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function pourValid(tubesIn) {
      const moves = [];
      for (let i = 0; i < tubesIn.length; i++) {
        const src = tubesIn[i]; if (!src.length) continue;
        const color = src[src.length - 1];
        const srcUniform = src.every((c) => c === color);
        for (let j = 0; j < tubesIn.length; j++) {
          if (i === j) continue;
          const dst = tubesIn[j];
          if (dst.length >= capacity) continue;
          if (dst.length && dst[dst.length - 1] !== color) continue;
          moves.push([i, j]);
        }
      }
      return moves;
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; picked = null;
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      numColors = { easy: 3, medium: 4, hard: 5, insane: 5 }[d];
      capacity = 4;
      moveLimit = { easy: 14, medium: 18, hard: 22, insane: 26 }[d];
      tubes = TUBE_COLORS.slice(0, numColors).map((c) => Array.from({ length: capacity }, () => c));
      const empty = { easy: 2, medium: 2, hard: 2, insane: 2 }[d];
      for (let i = 0; i < empty; i++) tubes.push([]);
      // Reverse-scramble by random legal pours so the layout is always solvable.
      let lastPair = '';
      let steps = 0;
      for (let tries = 0; tries < 120 && steps < 28 + numColors * 6; tries++) {
        const opts = pourValid(tubes).filter(([i, j]) => `${i}>${j}` !== lastPair);
        if (!opts.length) break;
        const [i, j] = pick(opts);
        const src = tubes[i], color = src[src.length - 1];
        let run = 0; for (let k = src.length - 1; k >= 0 && src[k] === color; k--) run++;
        const amount = Math.min(run, capacity - tubes[j].length);
        for (let k = 0; k < amount; k++) { src.pop(); tubes[j].push(color); }
        lastPair = `${j}>${i}`;
        steps++;
      }
      if (isSolved()) {
        const j = tubes.findIndex((t) => t.length);
        const i = tubes.findIndex((t) => t.length === 0);
        if (j >= 0 && i >= 0) tubes[i].push(tubes[j].pop());
      }
      initial = tubes.map((t) => [...t]);
      moveLimit = Math.max(moveLimit, steps + 4);
      movesLeft = moveLimit;
      paint();
      txt(stage, 'x-status', 'SORT THE COLORS');
      const seconds = { easy: 110, medium: 95, hard: 80, insane: 65 }[d];
      timer = clock(stage, bag, 'cc-bar', 'cc-time', seconds, () => lose('The clock ran out with the colors still mixed.'));
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 13. IMPOSSIBLE CROSSING
const CROSSING_THEMES = [
  { boat: 'FERRYMAN', items: [{ id: 'fox', name: 'FOX', glyph: '🦊' }, { id: 'goat', name: 'GOAT', glyph: '🐐' }, { id: 'cabbage', name: 'CABBAGE', glyph: '🥬' }], rules: 'FOX eats GOAT. GOAT eats CABBAGE.', bad: [['fox', 'goat'], ['goat', 'cabbage']] },
  { boat: 'FERRYMAN', items: [{ id: 'cat', name: 'CAT', glyph: '🐈' }, { id: 'mouse', name: 'MOUSE', glyph: '🐭' }, { id: 'cheese', name: 'CHEESE', glyph: '🧀' }], rules: 'CAT eats MOUSE. MOUSE eats CHEESE.', bad: [['cat', 'mouse'], ['mouse', 'cheese']] },
  { boat: 'FERRYMAN', items: [{ id: 'wolf', name: 'WOLF', glyph: '🐺' }, { id: 'chick', name: 'CHICK', glyph: '🐤' }, { id: 'grain', name: 'GRAIN', glyph: '🌾' }], rules: 'WOLF eats CHICK. CHICK eats GRAIN.', bad: [['wolf', 'chick'], ['chick', 'grain']] },
  { boat: 'FERRYMAN', items: [{ id: 'guard', name: 'GUARD', glyph: '👮' }, { id: 'thief', name: 'THIEF', glyph: '🦹' }, { id: 'clerk', name: 'CLERK', glyph: '🧑‍💼' }], rules: 'THIEF robs CLERK. GUARD stops THIEF? No: GUARD watches CLERK, so never leave GUARD with THIEF.', bad: [['guard', 'thief'], ['thief', 'clerk']] },
];
const crossing = {
  mount(stage, ctx) {
    const gameId = 'crossing';
    const bag = makeBag();
    let ui, cur = null, theme = null, left = [], right = [], boatSide = 'L', boatItem = null, crossings = 0, maxCrossings = 7, timer = null, over = false, initialTheme = null;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · RIVER DOCK',
      text: 'Ferry all three passengers across the river. The boat carries you and one passenger. On either bank, the wrong pair left alone ends in disaster.',
      rules: 'Tap a passenger on your bank to put them in the boat, then press CROSS. Tap them again to take them out before crossing.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="cr-bar" style="width:100%"></i></div><span id="cr-time" class="x2-timer-txt">--</span></div>
        <div class="x2-river" id="cr-river"></div>
        <div class="x2-stats"><span>CROSSINGS <b id="cr-count">0</b> / <b id="cr-max">7</b></span><button type="button" class="btn-outline small" id="cr-reset">RESET DOCK</button></div>
        <div class="xbanner" id="cr-banner"></div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'cr-reset').onclick = () => { if (over) return; resetDock(); txt(stage, 'cr-banner', 'Dock reset. Try a new order.'); };
    room.root.addEventListener('click', (e) => {
      const item = e.target.closest('[data-item]');
      if (item && !over) toggleBoat(item.dataset.item);
      if (e.target.closest('#cr-cross') && !over) cross();
    });
    function bankOf(id) { return left.includes(id) ? 'L' : right.includes(id) ? 'R' : boatItem === id ? boatSide : null; }
    function resetDock() {
      left = theme.items.map((i) => i.id); right = []; boatSide = 'L'; boatItem = null; crossings = 0;
      sfx(ctx, 'click'); paint();
    }
    function toggleBoat(id) {
      if (boatItem === id) { boatItem = null; if (boatSide === 'L') left.push(id); else right.push(id); sfx(ctx, 'click'); paint(); return; }
      if (boatItem) { txt(stage, 'cr-banner', 'The boat carries one passenger. Drop the current one first.'); return; }
      if (boatSide === 'L') {
        if (!left.includes(id)) { txt(stage, 'cr-banner', 'That passenger is on the far bank.'); return; }
        left = left.filter((x) => x !== id); boatItem = id;
      } else {
        if (!right.includes(id)) { txt(stage, 'cr-banner', 'That passenger is on the near bank.'); return; }
        right = right.filter((x) => x !== id); boatItem = id;
      }
      sfx(ctx, 'click'); paint();
      txt(stage, 'cr-banner', 'Passenger aboard. Press CROSS RIVER.');
    }
    function checkBank(items, label) {
      for (const [a, b] of theme.bad) {
        if (items.includes(a) && items.includes(b)) return `${theme.items.find((x) => x.id === a).name} and ${theme.items.find((x) => x.id === b).name} were left alone on the ${label} bank.`;
      }
      return null;
    }
    function cross() {
      if (boatItem) { if (boatSide === 'L') right.push(boatItem); else left.push(boatItem); boatItem = null; }
      boatSide = boatSide === 'L' ? 'R' : 'L';
      crossings++;
      sfx(ctx, 'card');
      const nearBank = boatSide === 'L' ? right : left;
      const label = boatSide === 'L' ? 'far' : 'near';
      const fail = checkBank(nearBank, label);
      if (fail) { paint(); lose(fail); return; }
      paint();
      if (right.length === theme.items.length) { win(); return; }
      if (crossings >= maxCrossings) { lose(`You reached the crossing limit of ${maxCrossings}.`); return; }
      txt(stage, 'cr-banner', `You are on the ${boatSide === 'L' ? 'near' : 'far'} bank. Crossings: ${crossings}.`);
    }
    function paint() {
      const glyphs = (bar) => bar.map((id) => {
        const it = theme.items.find((x) => x.id === id);
        return `<span class="x2-riveritem">${it.glyph} ${it.name}</span>`;
      }).join('') || '<span class="x2-riveritem empty">—</span>';
      html(stage, 'cr-river', `
        <div class="x2-bank"><div class="xlabel">NEAR BANK</div><div class="x2-bank-items">${left.map((id) => { const it = theme.items.find((x) => x.id === id); return `<button type="button" class="x2-riveritem" data-item="${id}">${it.glyph} ${it.name}</button>`; }).join('') || '<span class="x2-riveritem empty">—</span>'}</div></div>
        <div class="x2-water ${boatSide === 'L' ? 'boat-left' : 'boat-right'}"><div class="x2-boat">⛵ ${boatItem ? theme.items.find((x) => x.id === boatItem).glyph + ' ' + theme.items.find((x) => x.id === boatItem).name : theme.boat}<button type="button" class="btn-primary small" id="cr-cross">CROSS RIVER</button></div></div>
        <div class="x2-bank"><div class="xlabel">FAR BANK</div><div class="x2-bank-items">${right.map((id) => { const it = theme.items.find((x) => x.id === id); return `<button type="button" class="x2-riveritem" data-item="${id}">${it.glyph} ${it.name}</button>`; }).join('') || '<span class="x2-riveritem empty">—</span>'}</div></div>
      `);
      txt(stage, 'cr-count', String(crossings));
      txt(stage, 'cr-max', String(maxCrossings));
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'ALL ASHORE', diff: cur.diff, score: Math.max(30, 200 + (maxCrossings - crossings) * 30 + Math.round(timer.left() / 1000)),
        text: `Everyone crossed in ${crossings} crossings with no broken rules. ${ui.gambler.loseLine}`, onAgain: () => startGame(),
      });
    }
    function lose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'CROSSING FAILED', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false;
      cur = cur || { diff: 'medium' };
      theme = pick(CROSSING_THEMES);
      maxCrossings = { easy: 9, medium: 8, hard: 7, insane: 7 }[cur.diff];
      resetDock();
      txt(stage, 'cr-banner', theme.rules + ' Boat capacity: you and one passenger.');
      txt(stage, 'x-status', 'CROSS THE RIVER');
      const seconds = { easy: 95, medium: 80, hard: 65, insane: 50 }[cur.diff];
      timer = clock(stage, bag, 'cr-bar', 'cr-time', seconds, () => lose('The river fog swallowed the dock.'));
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 14. LASER LOGIC
const REFLECT = {
  '/': { n: 'e', e: 'n', s: 'w', w: 's' },
  '\\': { n: 'w', w: 'n', s: 'e', e: 's' },
};
const laser = {
  mount(stage, ctx) {
    const gameId = 'laser';
    const bag = makeBag();
    let ui, cur = null, n = 5, emitter = { r: 0, c: -1, dir: 'e' }, targets = [], mirrors = new Map(), timer = null, over = false, over2 = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · LASER TABLE',
      text: 'Rotate mirrors to steer the laser through every crystal. Tap a mirror to flip it between / and \\. The beam must touch every crystal at once.',
      rules: 'The beam starts at the emitter on the edge. Red cells carry the beam. Hit all crystals to unlock the door.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="ls-bar" style="width:100%"></i></div><span id="ls-time" class="x2-timer-txt">--</span></div>
        <div id="ls-board" class="x2-laserb"></div>
        <div class="x2-stats"><span id="ls-prog">CRYSTALS 0 / 0</span><span id="ls-em">EMITTER: EAST</span></div>
        <div class="xbanner" id="ls-banner">Tap a mirror to rotate it.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-laser]');
      if (!b || over) return;
      const k = b.dataset.laser;
      if (!mirrors.has(k)) return;
      mirrors.set(k, mirrors.get(k) === '/' ? '\\' : '/');
      sfx(ctx, 'click'); paint();
      if (crystalsLit().length === targets.length) win();
    });
    function crystalsLit() {
      const lit = new Set();
      let r = emitter.r, c = emitter.c, dir = emitter.dir;
      const dr = { n: -1, e: 0, s: 1, w: 0 }, dc = { n: 0, e: 1, s: 0, w: -1 };
      const seen = new Set();
      for (let step = 0; step < 200; step++) {
        r += dr[dir]; c += dc[dir];
        if (r < 0 || r >= n || c < 0 || c >= n) break;
        const state = `${r},${c},${dir}`;
        if (seen.has(state)) break;
        seen.add(state);
        const key = `${r},${c}`;
        if (targets.some((t) => t.r === r && t.c === c)) lit.add(key);
        if (mirrors.has(key)) dir = REFLECT[mirrors.get(key)][dir];
      }
      return [...lit];
    }
    function paint() {
      const lit = new Set(crystalsLit());
      let out = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const k = `${r},${c}`;
        const m = mirrors.get(k);
        const isT = targets.some((t) => t.r === r && t.c === c);
        const isE = emitter.r === r && emitter.c === c;
        let label = '';
        if (m) label = `<span class="x2-mirror">${m}</span>`;
        if (isT) label += `<span class="x2-crystal ${lit.has(k) ? 'lit' : ''}">◈</span>`;
        if (isE) label = '<span class="x2-emitter">⚡</span>';
        const cls = ['x2-lcell'];
        if (isT) cls.push('crystal');
        if (isT && lit.has(k)) cls.push('lit');
        if (m) cls.push('mirrorcell');
        out += `<button type="button" class="${cls.join(' ')}" data-laser="${k}" ${isE ? 'disabled' : ''}>${label}</button>`;
      }
      html(stage, 'ls-board', out);
      el(stage, 'ls-board').style.gridTemplateColumns = `repeat(${n}, 1fr)`;
      txt(stage, 'ls-prog', `CRYSTALS ${lit.size} / ${targets.length}`);
      txt(stage, 'ls-em', `EMITTER: ${emitter.dir === 'e' ? 'EAST' : 'SOUTH'}`);
    }
    function win() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'BEAM LOCKED', diff: cur.diff, score: Math.max(25, 240 + Math.round(timer.left() / 1000) * 2),
        text: `All ${targets.length} crystal${targets.length === 1 ? '' : 's'} lit at the same time. ${ui.gambler.loseLine}`, onAgain: () => startGame(),
      });
    }
    function lose() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'BEAM LOST', diff: cur.diff, text: `The clock killed the emitter. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; mirrors = new Map(); targets = [];
      cur = cur || { diff: 'medium' };
      const d = cur.diff;
      n = { easy: 5, medium: 6, hard: 7, insane: 8 }[d];
      const mirrorCount = { easy: 4, medium: 5, hard: 6, insane: 7 }[d];
      const targetCount = { easy: 1, medium: 2, hard: 2, insane: 3 }[d];
      // Build a guaranteed path from the left edge moving east, bouncing at random interior mirror cells.
      let r = randInt(1, n - 2), c = -1, dir = 'e';
      emitter = { r, c, dir };
      const dr = { n: -1, e: 0, s: 1, w: 0 }, dc = { n: 0, e: 1, s: 0, w: -1 };
      const placed = [];
      const visited = new Set();
      let guard = 0;
      while (placed.length < mirrorCount && guard++ < 100) {
        // Advance a random distance east/south/north then place a mirror that turns the beam back into the grid.
        const prevR = r, prevC = c;
        let steps = randInt(1, 3);
        let nr = r, nc = c;
        let ok = true;
        for (let s = 0; s < steps; s++) {
          nr += dr[dir]; nc += dc[dir];
          if (nr < 0 || nr >= n || nc < 0 || nc >= n) { ok = false; break; }
        }
        if (!ok || nc <= 0) { // reset row and try turning sooner
          r = prevR; c = prevC; dir = dir === 'e' ? pick(['n', 's']) : 'e';
          if (placed.length === 0) { r = randInt(1, n - 2); c = -1; dir = 'e'; }
          continue;
        }
        r = nr; c = nc;
        const key = `${r},${c}`;
        if (visited.has(key)) { continue; }
        visited.add(key);
        // Choose an outgoing direction that stays inside the grid.
        const outs = ['e', 's', 'n', 'w'].filter((od) => {
          const tr = r + dr[od] * 2, tc = c + dc[od] * 2;
          return od !== dir && tr >= 0 && tr < n && tc >= 0 && tc < n;
        });
        if (!outs.length) break;
        const outDir = pick(outs);
        const slash = (dir === 'e' && outDir === 'n') || (dir === 'w' && outDir === 's') || (dir === 'n' && outDir === 'e') || (dir === 's' && outDir === 'w') ? '/' : '\\';
        mirrors.set(key, slash);
        placed.push({ r, c });
        dir = outDir;
        // record some beam cells as targets
        if (placed.length % 2 === 0 && targets.length < targetCount) {
          const tr = r + dr[dir], tc = c + dc[dir];
          if (tr >= 0 && tr < n && tc >= 0 && tc < n && !mirrors.has(`${tr},${tc}`) && !targets.some((t) => t.r === tr && t.c === tc)) targets.push({ r: tr, c: tc });
        }
      }
      if (!mirrors.size) { mirrors.set(`${Math.floor(n / 2)},${Math.floor(n / 2)}`, '\\'); placed.push({ r: Math.floor(n / 2), c: Math.floor(n / 2) }); }
      // Ensure at least one target lies on the path by tracing with solved orientations and picking beam cells.
      function traceCells() {
        const cells = [];
        let rr = emitter.r, cc = emitter.c, dd = emitter.dir;
        const seen = new Set();
        for (let step = 0; step < 120; step++) {
          rr += dr[dd]; cc += dc[dd];
          if (rr < 0 || rr >= n || cc < 0 || cc >= n) break;
          const k = `${rr},${cc}`;
          if (seen.has(k)) break;
          seen.add(k);
          cells.push({ r: rr, c: cc });
          if (mirrors.has(k)) dd = REFLECT[mirrors.get(k)][dd];
        }
        return cells;
      }
      let beamCells = traceCells();
      targets = [];
      const cand = beamCells.filter((x) => !mirrors.has(`${x.r},${x.c}`) && !(x.r === emitter.r && x.c === emitter.c));
      for (let i = 0; i < Math.min(targetCount, cand.length); i++) {
        const idx = Math.floor(((i + 1) / (Math.min(targetCount, cand.length) + 1)) * cand.length);
        const cell = cand[idx];
        if (cell && !targets.some((t) => t.r === cell.r && t.c === cell.c)) targets.push(cell);
      }
      if (!targets.length) targets.push({ r: emitter.r, c: Math.min(n - 1, 1) });
      // Scramble mirrors (at least one wrong).
      let guard2 = 0;
      let lit = 0;
      do {
        for (const k of mirrors.keys()) mirrors.set(k, Math.random() < 0.5 ? '/' : '\\');
        lit = crystalsLit().length;
        guard2++;
      } while (lit === targets.length && guard2 < 20);
      // Decoy mirrors away from the solution path.
      const decoys = { easy: 1, medium: 1, hard: 2, insane: 2 }[d];
      for (let i = 0; i < decoys; i++) {
        const rr = randInt(0, n - 1), cc = randInt(0, n - 1), k = `${rr},${cc}`;
        if (mirrors.has(k) || targets.some((t) => t.r === rr && t.c === cc)) continue;
        if (beamCells.some((b) => b.r === rr && b.c === cc)) continue;
        mirrors.set(k, pick(['/', '\\']));
      }
      paint();
      txt(stage, 'x-status', 'ROTATE THE MIRRORS');
      const seconds = { easy: 90, medium: 75, hard: 60, insane: 45 }[d];
      timer = clock(stage, bag, 'ls-bar', 'ls-time', seconds, () => lose());
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 15. THE FINAL RIDDLE
const RIDDLES = [
  { q: 'I have keys but no locks. I have space but no room. You can enter, but not go in. What am I?', a: 'A KEYBOARD', wrong: ['A MAP', 'A CLOCK', 'A DRAWER'] },
  { q: 'The more you take, the more you leave behind. What am I?', a: 'FOOTSTEPS', wrong: ['SHADOWS', 'SECONDS', 'COINS'] },
  { q: 'What has a head, a tail, is brown, and has no legs?', a: 'A PENNY', wrong: ['A SNAKE', 'A COMET', 'A RIVER'] },
  { q: 'I speak without a mouth and hear without ears. What am I?', a: 'AN ECHO', wrong: ['A GHOST', 'A RADIO', 'A BELL'] },
  { q: 'What goes up but never comes down?', a: 'YOUR AGE', wrong: ['A BALLOON', 'SMOKE', 'A LADDER'] },
];
const finalriddle = {
  mount(stage, ctx) {
    const gameId = 'finalriddle';
    const bag = makeBag();
    let ui, cur = null, stageNo = 0, strikes = 0, memoryCode = [], memoryInput = [], memoryShown = false, puzzle = null, q = null, timer = null, over = false, lockTimer = null, ans = 0;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MIND ROOM · ESCAPE DOOR',
      text: 'Three locks stand between you and the way out: a number sequence, a memory lock and the final riddle. Wrong answers cost time and a strike. Three strikes or a dead clock ends the escape.',
      rules: 'Stage 1: pick the next number. Stage 2: watch the symbols then repeat them. Stage 3: answer the riddle.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">ESCAPE CLOCK</div><div class="x2-clock"><i id="fr-bar" style="width:100%"></i></div><span id="fr-time" class="x2-timer-txt">--</span></div>
        <div class="x2-stats"><span>STAGE <b id="fr-stage">1</b> / 3</span><span>STRIKES <b id="fr-strikes">0</b> / 3</span></div>
        <div class="x2-question" id="fr-question">STAGE 1</div>
        <div id="fr-options" class="xcount-options"></div>
        <div class="xbanner" id="fr-banner">Read the clue.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-opt]');
      if (opt && !over) answer(opt.dataset.opt);
      const sym = e.target.closest('[data-sym]');
      if (sym && !over) memoryTap(sym.dataset.sym);
    });
    function finishWin() {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop(); lockTimer?.stop();
      finishGame(stage, ctx, ui, gameId, {
        won: true, heading: 'ESCAPED THE MIND ROOM', diff: cur.diff, score: Math.max(40, 300 + Math.round(timer.left() / 1000) * 2 - strikes * 30),
        text: `All three locks open with ${strikes} strike${strikes === 1 ? '' : 's'} on the door. ${ui.gambler.loseLine}`, onAgain: () => startGame(),
      });
    }
    function finishLose(reason) {
      if (over) return;
      over = true; bag.clearAll(); timer?.stop(); lockTimer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'TRAPPED INSIDE', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function penalty(reason) {
      strikes++;
      sfx(ctx, 'cut');
      timer?.add(-8000);
      txt(stage, 'fr-strikes', String(strikes));
      txt(stage, 'fr-banner', `${reason} −8 seconds. Strikes: ${strikes} / 3.`);
      if (strikes >= 3) finishLose('Three strikes. The escape door locks for good.');
    }
    function goStage() {
      lockTimer?.stop();
      txt(stage, 'fr-stage', String(stageNo + 1));
      if (stageNo === 0) {
        puzzle = { q: '', answer: 0, options: [] };
        q = null;
        const a = randInt(2, 15), d = randInt(2, 9);
        const seq = [a, a + d, a + 2 * d, a + 3 * d]; ans = a + 4 * d;
        const set = new Set([ans]); while (set.size < 4) set.add(ans + randInt(-6, 6));
        txt(stage, 'fr-question', `${seq.join(', ')}, ?`);
        html(stage, 'fr-options', shuffle([...set]).map((v) => `<button type="button" class="xopt" data-opt="${v}">${v}</button>`).join(''));
        txt(stage, 'fr-banner', 'Stage 1: what comes next?');
      } else if (stageNo === 1) {
        memoryCode = Array.from({ length: 4 }, () => pick(SYMBOLS.slice(0, 6)));
        memoryInput = []; memoryShown = true;
        txt(stage, 'fr-question', memoryCode.join(' '));
        html(stage, 'fr-options', '');
        txt(stage, 'fr-banner', 'Memorize the symbols. They vanish in a moment.');
        bag.after(() => {
          if (over || memoryShown !== true) return;
          memoryShown = false;
          txt(stage, 'fr-question', 'REPEAT THE SYMBOLS');
          html(stage, 'fr-options', SYMBOLS.slice(0, 6).map((s) => `<button type="button" class="xopt" data-sym="${s}">${s}</button>`).join(''));
          txt(stage, 'fr-banner', 'Click the symbols in the same order.');
        }, { easy: 2600, medium: 2200, hard: 1800, insane: 1400 }[cur.diff]);
      } else {
        q = pick(RIDDLES);
        txt(stage, 'fr-question', q.q);
        html(stage, 'fr-options', shuffle([q.a, ...q.wrong]).map((o) => `<button type="button" class="xopt" data-opt="${o}">${o}</button>`).join(''));
        txt(stage, 'fr-banner', 'Stage 3: the final riddle.');
      }
    }
    function memoryTap(sym) {
      if (stageNo !== 1 || memoryShown) return;
      memoryInput.push(sym);
      sfx(ctx, 'click');
      txt(stage, 'fr-question', memoryInput.join(' '));
      if (memoryCode[memoryInput.length - 1] !== sym) {
        penalty('Wrong symbol in the memory lock.');
        if (!over) goStage();
        return;
      }
      if (memoryInput.length === memoryCode.length) {
        stageNo++; sfx(ctx, 'card');
        txt(stage, 'fr-banner', 'Memory lock open. Next stage.');
        bag.after(() => { if (!over) goStage(); }, 500);
      }
    }
    function answer(val) {
      if (stageNo === 0) {
        if (Number(val) === ans) { stageNo++; sfx(ctx, 'card'); bag.after(() => { if (!over) goStage(); }, 450); }
        else { penalty('Wrong number.'); }
      } else if (stageNo === 2) {
        if (val === q.a) { finishWin(); }
        else { penalty('Wrong answer.'); if (!over) goStage(); }
      }
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); lockTimer?.stop(); over = false; stageNo = 0; strikes = 0; memoryShown = false; memoryInput = [];
      cur = cur || { diff: 'medium' };
      txt(stage, 'fr-strikes', '0');
      goStage();
      txt(stage, 'x-status', 'ESCAPE THE ROOM');
      const seconds = { easy: 100, medium: 85, hard: 70, insane: 55 }[cur.diff];
      timer = clock(stage, bag, 'fr-bar', 'fr-time', seconds, () => finishLose('The escape clock hit zero.'));
    }
    return () => { bag.clearAll(); timer?.stop(); lockTimer?.stop(); };
  },
};

const MOUNTS = { combination, sliding, checkmate, wires, shapes, memorytest, labyrinth, decoder, gears, matchstick, safecracker, colorchaos, crossing, laser, finalriddle };

export function mountMindGame(stage, ctx, id) {
  const m = MOUNTS[id];
  if (!m) return () => {};
  return m.mount(stage, ctx);
}
