// THE MONEY ROOM — 15 playable coin rooms with animated 3D coins.
import { setupRoom, finishGame, el, state, randInt, pick, shuffle, clamp, makeBag, coinHtml } from './exp2-common.js';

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

function flip(elCoin, face, dur = 1.1) {
  if (!elCoin) return;
  const cur = Number(elCoin.dataset.rot || 0);
  const target = cur + 720 + (face === 'T' ? 180 : 0);
  elCoin.dataset.rot = String(target);
  elCoin.style.transition = `transform ${dur}s cubic-bezier(.2,.7,.2,1)`;
  elCoin.style.transform = `rotateY(${target}deg)`;
}

function coinFace(design = null) { return coinHtml('H', '', design); }

// ---------------------------------------------------------------- 1. COIN FLIP
const coinflip = {
  mount(stage, ctx) {
    const gameId = 'coinflip'; const bag = makeBag();
    let ui, cur = null, pScore = 0, aScore = 0, target = 2, flipping = false, over = false, aiSide = 'H', playerSide = 'H';
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · COIN TABLE',
      text: 'Call the coin against Mint. Heads or tails. Call it right and you take the point. First to the target score wins the table.',
      rules: 'Pick HEADS or TAILS. The coin flips in 3D. Wrong calls give the point to Mint.',
      body: `<div class="x2-panel">
        <div class="x2-coinrow"><div class="x2-scene"><div id="cf-coin" class="c3d-wrap">${coinFace()}</div><div class="x2-coinshadow"></div></div><div class="x2-coininfo"><div class="x2-vs">YOU <b id="cf-p">0</b> — <b id="cf-a">0</b> MINT</div><div class="xbanner" id="cf-banner">Call the coin.</div><div class="x2-betrow"><button type="button" class="xbet heads" data-cf="H"><b>HEADS</b><small>H</small></button><button type="button" class="xbet tails" data-cf="T"><b>TAILS</b><small>T</small></button></div></div></div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-cf]'); if (b) callCoin(b.dataset.cf); });
    function update() { txt(stage, 'cf-p', String(pScore)); txt(stage, 'cf-a', String(aScore)); }
    function startGame() {
      bag.clearAll(); over = false; flipping = false; pScore = 0; aScore = 0;
      cur = cur || { diff: 'medium' };
      target = { easy: 2, medium: 2, hard: 3, insane: 3 }[cur.diff];
      const coin = el(stage, 'cf-coin'); if (coin) { coin.style.transition = 'none'; coin.style.transform = 'rotateY(0deg)'; coin.dataset.rot = '0'; const c = coin.querySelector('.c3d'); if (c) { c.style.transition = 'none'; c.style.transform = 'rotateY(0deg)'; c.dataset.rot = '0'; } }
      update(); txt(stage, 'cf-banner', 'Call the coin: HEADS or TAILS.'); txt(stage, 'x-status', 'CALL THE COIN');
    }
    function callCoin(side) {
      if (over || flipping) return;
      flipping = true; playerSide = side; aiSide = Math.random() < 0.5 ? 'H' : 'T';
      sfx(ctx, 'click'); txt(stage, 'cf-banner', `You called ${side === 'H' ? 'HEADS' : 'TAILS'}. Mint called ${aiSide === 'H' ? 'HEADS' : 'TAILS'}. The coin is in the air…`);
      const result = Math.random() < 0.5 ? 'H' : 'T';
      const c = el(stage, 'cf-coin')?.querySelector('.c3d');
      flip(c, result, 1.15);
      bag.after(() => {
        if (over) return;
        flipping = false;
        if (playerSide === result) { pScore++; sfx(ctx, 'win'); txt(stage, 'cf-banner', `${result === 'H' ? 'HEADS' : 'TAILS'}! You called it. Point to you.`); }
        else { aScore++; sfx(ctx, 'cut'); txt(stage, 'cf-banner', `${result === 'H' ? 'HEADS' : 'TAILS'}. Mint takes the point.`); }
        update();
        if (pScore >= target) return win();
        if (aScore >= target) return lose();
        bag.after(() => { if (!over) { txt(stage, 'cf-banner', 'Call the next flip.'); } }, 500);
      }, 1250);
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'COIN CALLED', diff: cur.diff, score: pScore * 100, text: `You beat Mint ${pScore}–${aScore}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose(reason = '') {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MINT TAKES IT', diff: cur.diff, text: `${reason || `Mint called the coin better and won ${aScore}–${pScore}.`} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => bag.clearAll();
  },
};

// ---------------------------------------------------------------- 2. COIN SLIDE
const coinslide = {
  mount(stage, ctx) {
    const gameId = 'coinslide'; const bag = makeBag();
    let ui, cur = null, marker = 0, dir = 1, running = false, target = 70, pTotal = 0, aTotal = 0, roundNo = 0, rounds = 3, tick = null, over = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · SLIDE TABLE',
      text: 'Stop the power bar and slide your coin toward the gold line. Closest to the line wins points. Go over the line and you bust. Three slides each against Mint.',
      rules: 'Press SLIDE to stop the marker. Going past the gold line scores zero. Highest total after three slides wins.',
      body: `<div class="x2-panel">
        <div class="x2-stats"><span>ROUND <b id="cs-round">1</b> / <b id="cs-rounds">3</b></span><span>YOU <b id="cs-p">0</b> · MINT <b id="cs-a">0</b></span></div>
        <div class="x2-slidetrack" id="cs-track"><div class="x2-slidetarget" id="cs-target"></div><div class="x2-slidecoin" id="cs-coin">${coinFace()}</div></div>
        <div class="x2-powerbar"><i id="cs-bar" style="width:0%"></i></div>
        <div class="xactions"><button type="button" class="btn-primary big" id="cs-btn">SLIDE</button></div>
        <div class="xbanner" id="cs-banner">Stop the bar near the gold line.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'cs-btn').onclick = () => { if (running && !over) stopSlide(); };
    function startGame() {
      bag.clearAll(); over = false; pTotal = 0; aTotal = 0; roundNo = 1;
      cur = cur || { diff: 'medium' };
      rounds = cur.diff === 'insane' ? 4 : 3;
      txt(stage, 'cs-rounds', String(rounds));
      newRound();
    }
    function newRound() {
      running = true; marker = 0; dir = 1;
      target = randInt(60, 82);
      const tEl = el(stage, 'cs-target'); if (tEl) tEl.style.left = `${target}%`;
      const coin = el(stage, 'cs-coin'); if (coin) { coin.style.transition = 'none'; coin.style.left = '2%'; }
      const bar = el(stage, 'cs-bar'); if (bar) bar.style.width = '0%';
      txt(stage, 'cs-round', String(roundNo));
      txt(stage, 'cs-banner', `Slide ${roundNo} of ${rounds}: stop near ${target}.`);
      txt(stage, 'x-status', 'SLIDING');
      const speed = { easy: 0.9, medium: 1.2, hard: 1.55, insane: 1.95 }[cur.diff];
      tick = bag.every(() => {
        if (!running) return;
        marker += dir * speed;
        if (marker >= 100) { marker = 100; dir = -1; }
        if (marker <= 0) { marker = 0; dir = 1; }
        const b = el(stage, 'cs-bar'); if (b) b.style.width = `${marker}%`;
      }, 16);
    }
    function stopSlide() {
      running = false; bag.stop(tick);
      const power = marker;
      const bust = power > target;
      const score = bust ? 0 : Math.max(0, Math.round(100 - Math.abs(target - power)));
      const coin = el(stage, 'cs-coin'); if (coin) { coin.style.transition = 'left .45s cubic-bezier(.2,.7,.2,1)'; coin.style.left = `${Math.max(2, power)}%`; }
      sfx(ctx, bust ? 'cut' : 'card');
      txt(stage, 'cs-banner', bust ? `BUST! Power ${Math.round(power)} went over the line at ${target}.` : `Coin stopped at ${Math.round(power)}. ${score} points.`);
      const aiStop = clamp(target - randInt(0, Math.max(2, Math.round((100 - target) * ({ easy: 0.45, medium: 0.35, hard: 0.25, insane: 0.15 }[cur.diff])))) + randInt(-6, 6), 0, 100);
      const aiScore = aiStop > target ? 0 : Math.max(0, Math.round(100 - Math.abs(target - aiStop)));
      pTotal += score; aTotal += aiScore;
      txt(stage, 'cs-p', String(pTotal)); txt(stage, 'cs-a', String(aTotal));
      bag.after(() => {
        if (over) return;
        if (roundNo >= rounds) {
          if (pTotal > aTotal) win(); else lose();
        } else { roundNo++; newRound(); }
      }, 1500);
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'CLOSEST TO THE LINE', diff: cur.diff, score: pTotal, text: `You slid ${pTotal} points to Mint's ${aTotal}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'BUST OR BEATEN', diff: cur.diff, text: `Mint finished on ${aTotal}. You had ${pTotal}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => { bag.clearAll(); if (tick) bag.stop(tick); };
  },
};

// ---------------------------------------------------------------- 3. COIN STACK
const coinstack = {
  mount(stage, ctx) {
    const gameId = 'coinstack'; const bag = makeBag();
    let ui, cur = null, marker = 0, dir = 1, height = 0, wobble = 0, targetHeight = 4, maxCoins = 8, tick = null, over = false, running = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · STACK TABLE',
      text: 'Stop the marker in the sweet spot to drop a coin on the stack. Each coin makes the stack less stable. Reach the target height before it collapses.',
      rules: 'Press STACK to place a coin. A clean drop adds little wobble. A miss adds a lot. Eight coins maximum.',
      body: `<div class="x2-panel">
        <div class="x2-stackwrap"><div class="x2-stackcol" id="cs2-stack"></div><div class="x2-coininfo"><div class="x2-vs">HEIGHT <b id="cs2-h">0</b> / <b id="cs2-t">4</b></div><div class="xrow">WOBBLE<div class="xbar-mini red"><i id="cs2-wob" style="width:0%"></i></div></div><div class="xbanner" id="cs2-banner">Tap when the marker hits the green zone.</div><div class="xactions"><button type="button" class="btn-primary big" id="cs2-btn">STACK</button></div></div></div>
        <div class="x2-zonebar"><div class="x2-zonegood" id="cs2-good"></div><div class="x2-zonemarker" id="cs2-mark"></div></div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'cs2-btn').onclick = () => { if (running && !over) place(); };
    function paint() {
      html(stage, 'cs2-stack', Array.from({ length: height }, () => `<span class="x2-stackedcoin">${coinFace('H')}</span>`).join(''));
      txt(stage, 'cs2-h', String(height)); txt(stage, 'cs2-t', String(targetHeight));
      const wob = el(stage, 'cs2-wob'); if (wob) wob.style.width = `${Math.min(100, wobble)}%`;
      const zone = halfWidth();
      const good = el(stage, 'cs2-good'); if (good) { good.style.left = `${50 - zone}%`; good.style.width = `${zone * 2}%`; }
    }
    function halfWidth() { return Math.max(6, 22 - height * 2.2); }
    function startGame() {
      bag.clearAll(); over = false; height = 0; wobble = 0; marker = 0; dir = 1; running = true;
      cur = cur || { diff: 'medium' };
      targetHeight = { easy: 3, medium: 4, hard: 5, insane: 6 }[cur.diff];
      maxCoins = 8;
      paint(); txt(stage, 'cs2-banner', `Reach height ${targetHeight} without collapsing.`);
      txt(stage, 'x-status', 'STACK THE COINS');
      const speed = { easy: 1.0, medium: 1.35, hard: 1.7, insane: 2.1 }[cur.diff];
      tick = bag.every(() => {
        if (!running) return;
        marker += dir * speed;
        if (marker >= 100) { marker = 100; dir = -1; }
        if (marker <= 0) { marker = 0; dir = 1; }
        const m = el(stage, 'cs2-mark'); if (m) m.style.left = `${marker}%`;
        const good = el(stage, 'cs2-good'); if (good) good.classList.toggle('hit', Math.abs(marker - 50) <= halfWidth());
      }, 16);
    }
    function place() {
      const dist = Math.abs(marker - 50);
      const good = dist <= halfWidth();
      sfx(ctx, good ? 'card' : 'cut');
      if (good) wobble += 6 + height * 2.5;
      else wobble += 26 + height * 3 + dist * 0.3;
      height++;
      if (wobble >= 100) {
        paint(); running = false;
        txt(stage, 'cs2-banner', 'The stack wobbles and collapses!');
        return lose('Your coin tower collapsed.');
      }
      paint();
      if (height >= targetHeight) { running = false; return win(); }
      if (height >= maxCoins) { running = false; return lose(`Out of coins at height ${height}.`); }
      txt(stage, 'cs2-banner', good ? 'Clean placement. Stack holds.' : 'Rough placement. The stack sways.');
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'STACK STANDS', diff: cur.diff, score: height * 50, text: `Your stack reached ${height} coins with ${Math.round(wobble)}% wobble. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose(reason) {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'STACK DOWN', diff: cur.diff, text: `${reason} Height ${height}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => { bag.clearAll(); if (tick) bag.stop(tick); };
  },
};

// ---------------------------------------------------------------- 4. COIN TOSS
const cointoss = {
  mount(stage, ctx) {
    const gameId = 'cointoss'; const bag = makeBag();
    let ui, cur = null, marker = 0, dir = 1, score = 0, tosses = 0, aiTarget = 6, running = false, tick = null, over = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · TOSS LANE',
      text: 'Time your toss to land the coin in the cups. The center ring pays three points, the middle ring pays two, the rim pays one. Five tosses. Beat Mint.',
      rules: 'Press TOSS to stop the marker. The closer the marker is to the center, the more points.',
      body: `<div class="x2-panel">
        <div class="x2-stats"><span>TOSS <b id="ct-n">1</b> / 5</span><span>YOU <b id="ct-score">0</b> · MINT TARGET <b id="ct-ai">6</b></span></div>
        <div class="x2-tosslane"><div class="x2-cup rings"><span>1</span><b>2</b><i>3</i></div><div class="x2-tosscoin" id="ct-coin">${coinFace()}</div></div>
        <div class="x2-zonebar"><div class="x2-zonegood" style="left:22%;width:56%"></div><div class="x2-zonegreat" style="left:44%;width:12%"></div><div class="x2-zonemarker" id="ct-mark"></div></div>
        <div class="xactions"><button type="button" class="btn-primary big" id="ct-btn">TOSS</button></div>
        <div class="xbanner" id="ct-banner">Stop the marker in the center ring.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'ct-btn').onclick = () => { if (running && !over) toss(); };
    function startGame() {
      bag.clearAll(); over = false; marker = 0; dir = 1; score = 0; tosses = 0; running = true;
      cur = cur || { diff: 'medium' };
      aiTarget = { easy: 4, medium: 6, hard: 8, insane: 10 }[cur.diff];
      txt(stage, 'ct-score', '0'); txt(stage, 'ct-ai', String(aiTarget)); txt(stage, 'ct-n', '1');
      txt(stage, 'ct-banner', 'Stop the marker in the center ring for three points.');
      txt(stage, 'x-status', 'TOSS THE COIN');
      const speed = { easy: 1.0, medium: 1.4, hard: 1.8, insane: 2.25 }[cur.diff];
      tick = bag.every(() => {
        if (!running) return;
        marker += dir * speed;
        if (marker >= 100) { marker = 100; dir = -1; }
        if (marker <= 0) { marker = 0; dir = 1; }
        const m = el(stage, 'ct-mark'); if (m) m.style.left = `${marker}%`;
      }, 16);
    }
    function toss() {
      const dist = Math.abs(marker - 50);
      const pts = dist <= 6 ? 3 : dist <= 16 ? 2 : dist <= 28 ? 1 : 0;
      score += pts; tosses++;
      const coin = el(stage, 'ct-coin'); if (coin) { coin.classList.remove('toss'); void coin.offsetWidth; coin.classList.add('toss'); }
      sfx(ctx, pts ? 'card' : 'cut');
      txt(stage, 'ct-score', String(score));
      txt(stage, 'ct-banner', pts === 3 ? 'PERFECT RING! Three points!' : pts === 2 ? 'Good ring. Two points.' : pts === 1 ? 'Rim cup. One point.' : 'Missed the cups.');
      if (tosses >= 5) {
        running = false; bag.stop(tick);
        bag.after(() => {
          if (over) return;
          if (score > aiTarget) win(); else lose();
        }, 1000);
      } else {
        txt(stage, 'ct-n', String(tosses + 1));
      }
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'COINS IN THE CUPS', diff: cur.diff, score, text: `You scored ${score} against Mint's ${aiTarget}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'SHORT TOSS', diff: cur.diff, text: `You scored ${score}. Mint's target was ${aiTarget}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => { bag.clearAll(); if (tick) bag.stop(tick); };
  },
};

// ---------------------------------------------------------------- 5. COIN CATCH
const coincatch = {
  mount(stage, ctx) {
    const gameId = 'coincatch'; const bag = makeBag();
    let ui, cur = null, tray = 2, pScore = 0, aScore = 0, drops = 0, totalDrops = 12, running = false, over = false, spawnId = null, clockObj = null, spawnTimer = null;
    const COLS = 5;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · CATCH GALLERY',
      text: 'Coins fall from the dark. Move the tray left and right and catch as many as you can. Mint runs its own tray. Twelve coins fall.',
      rules: 'Use ◀ ▶ buttons or arrow keys. A caught coin is one point. Most caught coins wins.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="cc2-bar" style="width:100%"></i></div><span id="cc2-time" class="x2-timer-txt">--</span></div>
        <div class="x2-stats"><span>YOU <b id="cc2-p">0</b> · MINT <b id="cc2-a">0</b></span><span>FALLING <b id="cc2-left">12</b></span></div>
        <div class="x2-catchfield" id="cc2-field"><div class="x2-fallcoin" id="cc2-fall">${coinFace()}</div><div class="x2-tray" id="cc2-tray">▬</div></div>
        <div class="x2-dpad"><button type="button" class="xmove" data-cc2="left">◀</button><button type="button" class="xmove" data-cc2="right">▶</button></div>
        <div class="xbanner" id="cc2-banner">Catch the falling coins.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    const keyHandler = (e) => { if (!running || over) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') { tray = clamp(tray - 1, 0, COLS - 1); paintTray(); } if (e.code === 'ArrowRight' || e.code === 'KeyD') { tray = clamp(tray + 1, 0, COLS - 1); paintTray(); } };
    window.addEventListener('keydown', keyHandler);
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-cc2]'); if (!b || !running || over) return; tray = clamp(tray + (b.dataset.cc2 === 'left' ? -1 : 1), 0, COLS - 1); sfx(ctx, 'click'); paintTray(); });
    function paintTray() { const t = el(stage, 'cc2-tray'); if (t) { t.style.left = `${(tray + 0.5) * (100 / COLS)}%`; } }
    function paintScore() { txt(stage, 'cc2-p', String(pScore)); txt(stage, 'cc2-a', String(aScore)); txt(stage, 'cc2-left', String(Math.max(0, totalDrops - drops))); }
    function startGame() {
      bag.clearAll(); over = false; running = true; tray = 2; pScore = 0; aScore = 0; drops = 0;
      cur = cur || { diff: 'medium' };
      totalDrops = 12;
      paintScore(); paintTray();
      const fall = el(stage, 'cc2-fall'); if (fall) fall.style.opacity = '0';
      txt(stage, 'cc2-banner', 'Catch the falling coins.');
      txt(stage, 'x-status', 'CATCH THE COINS');
      const catchProb = { easy: 0.28, medium: 0.42, hard: 0.55, insane: 0.68 }[cur.diff];
      const totalTime = { easy: 26, medium: 24, hard: 22, insane: 20 }[cur.diff];
      const dropEvery = { easy: 1600, medium: 1450, hard: 1300, insane: 1150 }[cur.diff];
      clockObj = clock(stage, bag, 'cc2-bar', 'cc2-time', totalTime, () => finish());
      const drop = () => {
        if (!running || over) return;
        if (drops >= totalDrops) return;
        drops++;
        const col = randInt(0, COLS - 1);
        const f = el(stage, 'cc2-fall'); const field = el(stage, 'cc2-field');
        if (f) { f.style.opacity = '1'; f.style.left = `${(col + 0.5) * (100 / COLS)}%`; f.classList.remove('falling'); void f.offsetWidth; f.classList.add('falling'); }
        const fallMs = Math.max(650, dropEvery - 250);
        if (f) { f.style.animationDuration = `${fallMs}ms`; }
        bag.after(() => {
          if (!running || over) return;
          if (tray === col) { pScore++; sfx(ctx, 'chip'); txt(stage, 'cc2-banner', 'Caught!'); }
          else { txt(stage, 'cc2-banner', 'Missed one.'); }
          if (Math.random() < catchProb) aScore++;
          paintScore();
          const ff = el(stage, 'cc2-fall'); if (ff) ff.style.opacity = '0';
          if (drops >= totalDrops) bag.after(() => { if (running && !over) finish(); }, 400);
        }, fallMs);
      };
      bag.after(() => drop(), 450);
      spawnTimer = bag.every(() => { if (drops < totalDrops && running && !over) drop(); }, dropEvery);
    }
    function finish() {
      if (over || !running) return;
      running = false; over = true; bag.clearAll(); clockObj?.stop(); clearInterval(spawnTimer);
      if (pScore > aScore) {
        finishGame(stage, ctx, ui, gameId, { won: true, heading: 'BEST CATCHER', diff: cur.diff, score: pScore * 40, text: `You caught ${pScore} coins. Mint caught ${aScore}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
      } else {
        finishGame(stage, ctx, ui, gameId, { won: false, heading: 'COINS ON THE FLOOR', diff: cur.diff, text: `You caught ${pScore}. Mint caught ${aScore}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
      }
    }
    return () => { bag.clearAll(); clockObj?.stop(); window.removeEventListener('keydown', keyHandler); };
  },
};

// ---------------------------------------------------------------- 6. COIN MATCH
const coinmatch = {
  mount(stage, ctx) {
    const gameId = 'coinmatch'; const bag = makeBag();
    let ui, cur = null, target = 0, coins = [], selected = new Set(), sum = 0, round = 0, rounds = 3, timer = null, over = false, aiBar = 0, aiTick = null;
    const VALS = [1, 5, 10, 25, 50];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · MATCH TABLE',
      text: 'Pick the coins that add up to the target total. Every round gives a new target. Mint is solving at the same time. Finish all rounds before its meter fills.',
      rules: 'Tap coins to add or remove them. Press SUBMIT when the sum matches the target exactly. A wrong total costs time.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">MINT SOLVER</div><div class="x2-clock"><i id="cm2-ai" style="width:0%"></i></div><span class="x2-timer-txt">AI</span></div>
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="cm2-bar" style="width:100%"></i></div><span id="cm2-time" class="x2-timer-txt">--</span></div>
        <div class="x2-stats"><span>ROUND <b id="cm2-round">1</b> / <b id="cm2-rounds">3</b></span><span>TARGET <b id="cm2-target">0</b></span><span>SUM <b id="cm2-sum">0</b></span></div>
        <div id="cm2-coins" class="x2-coinrow wrap"></div>
        <div class="xactions"><button type="button" class="btn-primary" id="cm2-submit">SUBMIT TOTAL</button><button type="button" class="btn-outline gold small" id="cm2-clear">CLEAR</button></div>
        <div class="xbanner" id="cm2-banner">Pick coins to match the target.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-cm2]'); if (b && !over) toggle(Number(b.dataset.cm2)); });
    el(stage, 'cm2-clear').onclick = () => { if (over) return; selected = new Set(); sum = 0; paint(); };
    el(stage, 'cm2-submit').onclick = () => { if (!over) submit(); };
    function toggle(i) {
      if (selected.has(i)) { selected.delete(i); sum -= coins[i]; } else { selected.add(i); sum += coins[i]; }
      sfx(ctx, 'click'); paint();
    }
    function paint() {
      html(stage, 'cm2-coins', coins.map((v, i) => `<button type="button" class="x2-valcoin ${selected.has(i) ? 'sel' : ''}" data-cm2="${i}"><span>${v}</span><small>¢</small></button>`).join(''));
      txt(stage, 'cm2-sum', String(sum)); txt(stage, 'cm2-target', String(target)); txt(stage, 'cm2-round', String(round + 1)); txt(stage, 'cm2-rounds', String(rounds));
    }
    function newRound() {
      selected = new Set(); sum = 0;
      const solution = shuffle(VALS).slice(0, randInt(3, 4));
      target = solution.reduce((a, b) => a + b, 0);
      coins = shuffle([...solution, ...Array.from({ length: 6 - solution.length }, () => pick(VALS))]);
      paint(); txt(stage, 'cm2-banner', `Make exactly ${target}.`);
    }
    function submit() {
      if (sum === target) {
        round++; sfx(ctx, 'win'); aiBar = Math.max(0, aiBar - 8);
        if (round >= rounds) return win();
        txt(stage, 'cm2-banner', 'Exact match! Next target.');
        newRound();
      } else {
        timer?.add(-4000); sfx(ctx, 'cut');
        txt(stage, 'cm2-banner', sum > target ? 'Too high! −4 seconds. Remove some coins.' : 'Too low! −4 seconds. Add more coins.');
      }
    }
    function win() {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'EVERY TOTAL MATCHED', diff: cur.diff, score: Math.max(30, Math.round(timer.left() / 20) + rounds * 40), text: `You matched ${rounds} targets before Mint. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose(reason) {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MINT SOLVED FIRST', diff: cur.diff, text: `${reason || 'Mint finished its solver first.'} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; round = 0; aiBar = 0;
      cur = cur || { diff: 'medium' };
      rounds = { easy: 2, medium: 3, hard: 4, insane: 5 }[cur.diff];
      newRound();
      txt(stage, 'x-status', 'MATCH THE TARGET');
      const seconds = { easy: 55, medium: 45, hard: 38, insane: 30 }[cur.diff];
      const aiSeconds = { easy: 50, medium: 40, hard: 32, insane: 25 }[cur.diff];
      timer = clock(stage, bag, 'cm2-bar', 'cm2-time', seconds, () => lose('The clock ran out.'));
      aiTick = bag.every(() => {
        if (over) return;
        aiBar = Math.min(100, aiBar + (100 / aiSeconds) * 0.1);
        const b = el(stage, 'cm2-ai'); if (b) b.style.width = `${aiBar}%`;
        if (aiBar >= 100) lose('Mint solved the targets first.');
      }, 100);
    }
    return () => { bag.clearAll(); timer?.stop(); if (aiTick) bag.stop(aiTick); };
  },
};

// ---------------------------------------------------------------- 7. COIN MEMORY
const coinmemory = {
  mount(stage, ctx) {
    const gameId = 'coinmemory'; const bag = makeBag();
    let ui, cur = null, cells = 0, hidden = [], guesses = [], pickVal = null, checks = 2, showing = true, timer = null, over = false, revealedCount = 0;
    const VALS = [1, 5, 10, 25];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · MEMORY VAULT',
      text: 'Study the coin grid. When the coins turn face down, rebuild the exact arrangement from memory. You get two checks. The clock starts when the lights go out.',
      rules: 'Pick a coin value from the tray, then tap a face-down slot. Press CHECK when every slot is filled.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="cmm-bar" style="width:100%"></i></div><span id="cmm-time" class="x2-timer-txt">--</span></div>
        <div class="x2-stats"><span>CHECKS LEFT <b id="cmm-checks">2</b></span><span id="cmm-note">MEMORIZE</span></div>
        <div id="cmm-grid" class="x2-memgrid"></div>
        <div id="cmm-palette" class="x2-palette"></div>
        <div class="xactions"><button type="button" class="btn-primary" id="cmm-check" disabled>CHECK GRID</button><button type="button" class="btn-outline gold small" id="cmm-reset">CLEAR GRID</button></div>
        <div class="xbanner" id="cmm-banner">Watch the coin values…</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const pal = e.target.closest('[data-pal]');
      if (pal && !over && !showing) { pickVal = Number(pal.dataset.pal); sfx(ctx, 'click'); paint(); return; }
      const cell = e.target.closest('[data-cmc]');
      if (cell && !over && !showing) {
        if (pickVal == null) { txt(stage, 'cmm-banner', 'Pick a coin value from the tray first.'); return; }
        guesses[Number(cell.dataset.cmc)] = pickVal; sfx(ctx, 'click'); paint();
      }
    });
    el(stage, 'cmm-reset').onclick = () => { if (over || showing) return; guesses = Array(cells).fill(0); paint(); txt(stage, 'cmm-banner', 'Grid cleared.'); };
    el(stage, 'cmm-check').onclick = () => { if (!over && !showing) submit(); };
    function paint() {
      let out = '';
      for (let i = 0; i < cells; i++) {
        const v = showing ? hidden[i] : guesses[i];
        out += `<button type="button" class="x2-memslot ${v ? 'filled' : ''} ${showing ? 'shown' : ''}" data-cmc="${i}">${v ? `<span class="x2-valcoin small"><span>${v}</span><small>¢</small></span>` : '?'}</button>`;
      }
      html(stage, 'cmm-grid', out);
      el(stage, 'cmm-grid').style.gridTemplateColumns = `repeat(${Math.sqrt(cells) | 0}, 1fr)`;
      html(stage, 'cmm-palette', VALS.map((v) => `<button type="button" class="x2-valcoin ${pickVal === v ? 'sel' : ''}" data-pal="${v}"><span>${v}</span><small>¢</small></button>`).join(''));
      const chk = el(stage, 'cmm-check'); if (chk) chk.disabled = showing || guesses.some((g) => !g);
    }
    function submit() {
      let wrong = 0;
      for (let i = 0; i < cells; i++) if (guesses[i] !== hidden[i]) wrong++;
      checks--;
      txt(stage, 'cmm-checks', String(checks));
      if (wrong === 0) { win(); return; }
      sfx(ctx, 'cut');
      if (checks <= 0) { lose(`Wrong on ${wrong} slot${wrong === 1 ? '' : 's'} and no checks left.`); return; }
      // mark wrong guesses so the player can fix them
      for (let i = 0; i < cells; i++) if (guesses[i] !== hidden[i]) guesses[i] = 0;
      paint();
      txt(stage, 'cmm-banner', `${wrong} slot${wrong === 1 ? '' : 's'} wrong. They were cleared. One check left.`);
    }
    function win() {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'MEMORY VAULT OPEN', diff: cur.diff, score: Math.max(30, 200 + checks * 60 + Math.round(timer.left() / 20)), text: `Every coin value matched with ${checks} check${checks === 1 ? '' : 's'} spare. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose(reason) {
      if (over) return; over = true; bag.clearAll(); timer?.stop();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MEMORY MISMATCH', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); timer?.stop(); over = false; showing = true; pickVal = null; checks = 2;
      cur = cur || { diff: 'medium' };
      cells = { easy: 4, medium: 6, hard: 8, insane: 9 }[cur.diff];
      hidden = Array.from({ length: cells }, () => pick(VALS));
      guesses = Array(cells).fill(0);
      txt(stage, 'cmm-checks', '2'); txt(stage, 'cmm-note', 'MEMORIZE'); txt(stage, 'x-status', 'MEMORIZE THE GRID');
      paint();
      const showMs = { easy: 3200, medium: 2700, hard: 2200, insane: 1700 }[cur.diff];
      txt(stage, 'cmm-banner', 'Watch the coin values…');
      bag.after(() => {
        if (over) return;
        showing = false; txt(stage, 'cmm-note', 'REBUILD'); txt(stage, 'cmm-banner', 'Lights out. Rebuild the grid from memory.'); paint();
        const seconds = { easy: 60, medium: 50, hard: 42, insane: 34 }[cur.diff];
        timer = clock(stage, bag, 'cmm-bar', 'cmm-time', seconds, () => lose('The clock ran out before the grid was rebuilt.'));
      }, showMs);
    }
    return () => { bag.clearAll(); timer?.stop(); };
  },
};

// ---------------------------------------------------------------- 8. HIGHEST COIN
const highestcoin = {
  mount(stage, ctx) {
    const gameId = 'highestcoin'; const bag = makeBag();
    let ui, cur = null, values = [], pScore = 0, aScore = 0, target = 2, busy = false, over = false, pickIdx = -1, aiIdx = -1;
    const VALS = [1, 5, 10, 25, 50, 100];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · HIGH COIN TABLE',
      text: 'Six coins lie face down. Pick one. Mint picks one. The higher value takes the round. First to two rounds wins the table.',
      rules: 'Tap a face-down coin. Values are revealed and the higher coin scores. Ties replay the round.',
      body: `<div class="x2-panel">
        <div class="x2-vs">YOU <b id="hc-p">0</b> — <b id="hc-a">0</b> MINT · FIRST TO <b id="hc-t">2</b></div>
        <div id="hc-cups" class="x2-cups"></div>
        <div class="xbanner" id="hc-banner">Pick a hidden coin.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-hc]'); if (b && !busy && !over) pickCup(Number(b.dataset.hc)); });
    function paint(reveal = false) {
      html(stage, 'hc-cups', values.map((v, i) => {
        const showP = reveal && i === pickIdx, showA = reveal && i === aiIdx;
        return `<button type="button" class="x2-cup ${showP ? 'you' : ''} ${showA ? 'ai' : ''} ${reveal ? 'revealed' : ''}" data-hc="${i}" ${reveal || busy ? 'disabled' : ''}><span class="x2-cuplid">${showP ? `YOU ${v}¢` : showA ? `MINT ${v}¢` : '🪙'}</span></button>`;
      }).join(''));
      txt(stage, 'hc-p', String(pScore)); txt(stage, 'hc-a', String(aScore)); txt(stage, 'hc-t', String(target));
    }
    function startGame() {
      bag.clearAll(); over = false; busy = false; pScore = 0; aScore = 0;
      cur = cur || { diff: 'medium' };
      target = 2;
      newRound();
    }
    function newRound() {
      values = shuffle(VALS); pickIdx = -1; aiIdx = -1; busy = false;
      paint(); txt(stage, 'hc-banner', 'Pick a hidden coin.'); txt(stage, 'x-status', 'PICK A COIN');
    }
    function pickCup(i) {
      busy = true; pickIdx = i;
      const remaining = values.map((_, k) => k).filter((k) => k !== i);
      aiIdx = pick(remaining);
      sfx(ctx, 'card');
      paint(true);
      const pv = values[i], av = values[aiIdx];
      bag.after(() => {
        if (over) return;
        if (pv > av) { pScore++; sfx(ctx, 'win'); txt(stage, 'hc-banner', `Your ${pv}¢ beats Mint's ${av}¢. Point to you.`); }
        else if (pv < av) { aScore++; sfx(ctx, 'cut'); txt(stage, 'hc-banner', `Mint's ${av}¢ beats your ${pv}¢.`); }
        else { txt(stage, 'hc-banner', `Both coins show ${pv}¢. Tie — replay.`); }
        txt(stage, 'hc-p', String(pScore)); txt(stage, 'hc-a', String(aScore));
        bag.after(() => {
          if (over) return;
          if (pScore >= target) return win();
          if (aScore >= target) return lose();
          newRound();
        }, 1000);
      }, 650);
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'HIGHEST COIN', diff: cur.diff, score: pScore * 100, text: `You drew the higher coins and won ${pScore}–${aScore}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'LOW COIN', diff: cur.diff, text: `Mint drew higher and won ${aScore}–${pScore}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => bag.clearAll();
  },
};

// ---------------------------------------------------------------- 9. COIN RACE
const coinrace = {
  mount(stage, ctx) {
    const gameId = 'coinrace'; const bag = makeBag();
    let ui, cur = null, pPos = 0, aPos = 0, marker = 0, dir = 1, running = false, tick = null, over = false, turn = 0;
    const FINISH = 10;
    const TRACK = [[6, 80], [22, 78], [36, 62], [26, 44], [42, 28], [62, 34], [76, 52], [64, 72], [82, 82], [94, 64]];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · COIN RACE',
      text: 'Roll your coin down the winding table track. Stop the power marker in the center to boost two steps. First coin to the finish wins.',
      rules: 'Press BOOST to stop the marker. Green center: two steps. Yellow: one step. Outside: no movement and Mint gains ground.',
      body: `<div class="x2-panel">
        <div class="x2-stats"><span>TURN <b id="cr2-turn">1</b></span><span>YOU <b id="cr2-p">0</b> / 10 · MINT <b id="cr2-a">0</b> / 10</span></div>
        <div class="x2-racetrack" id="cr2-track"><div class="x2-racecoin you" id="cr2-pc">${coinFace()}</div><div class="x2-racecoin ai" id="cr2-ac">${coinFace()}</div></div>
        <div class="x2-zonebar"><div class="x2-zonegood" style="left:30%;width:40%"></div><div class="x2-zonegreat" style="left:43%;width:14%"></div><div class="x2-zonemarker" id="cr2-mark"></div></div>
        <div class="xactions"><button type="button" class="btn-primary big" id="cr2-btn">BOOST</button></div>
        <div class="xbanner" id="cr2-banner">Stop the marker in the center green zone.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    el(stage, 'cr2-btn').onclick = () => { if (running && !over) boost(); };
    function pos(elCoin, posIdx) {
      if (!elCoin) return;
      const p = TRACK[Math.max(0, Math.min(TRACK.length - 1, posIdx))];
      elCoin.style.left = `${p[0]}%`; elCoin.style.top = `${p[1]}%`;
    }
    function paint() {
      pos(el(stage, 'cr2-pc'), pPos); pos(el(stage, 'cr2-ac'), aPos);
      txt(stage, 'cr2-p', String(pPos)); txt(stage, 'cr2-a', String(aPos)); txt(stage, 'cr2-turn', String(turn + 1));
    }
    function startGame() {
      bag.clearAll(); over = false; running = true; pPos = 0; aPos = 0; marker = 0; dir = 1; turn = 0;
      cur = cur || { diff: 'medium' };
      paint(); txt(stage, 'x-status', 'RACE THE COINS');
      const speed = { easy: 1.0, medium: 1.4, hard: 1.8, insane: 2.2 }[cur.diff];
      tick = bag.every(() => {
        if (!running) return;
        marker += dir * speed;
        if (marker >= 100) { marker = 100; dir = -1; }
        if (marker <= 0) { marker = 0; dir = 1; }
        const m = el(stage, 'cr2-mark'); if (m) m.style.left = `${marker}%`;
      }, 16);
    }
    function boost() {
      running = false; bag.stop(tick);
      const dist = Math.abs(marker - 50);
      const step = dist <= 7 ? 2 : dist <= 20 ? 1 : 0;
      pPos = Math.min(FINISH, pPos + step);
      const aChance = { easy: [0.45, 0.4, 0.15], medium: [0.3, 0.45, 0.25], hard: [0.15, 0.45, 0.4], insane: [0.05, 0.35, 0.6] }[cur.diff];
      const roll = Math.random();
      let aStep = 0;
      if (dist > 20 && Math.random() < 0.5) aStep = 2;
      else if (roll < aChance[2]) aStep = 2; else if (roll < aChance[2] + aChance[1]) aStep = 1;
      aPos = Math.min(FINISH, aPos + aStep);
      turn++;
      sfx(ctx, step === 2 ? 'win' : step === 1 ? 'card' : 'cut');
      paint();
      txt(stage, 'cr2-banner', step === 2 ? 'BOOST! Two steps.' : step === 1 ? 'Good push. One step. Mint rolled ' + aStep + '.' : 'Wide marker. No steps. Mint rolled ' + aStep + '.');
      bag.after(() => {
        if (over) return;
        if (pPos >= FINISH) return win();
        if (aPos >= FINISH) return lose();
        running = true; marker = 0; dir = 1;
        txt(stage, 'x-status', `TURN ${turn + 1}`);
      }, 800);
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'COIN CROSSED FIRST', diff: cur.diff, score: Math.max(30, 300 - turn * 20), text: `Your coin reached the finish in ${turn} turns. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MINT WON THE RACE', diff: cur.diff, text: `Mint's coin finished first on turn ${turn}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => { bag.clearAll(); if (tick) bag.stop(tick); };
  },
};

// ---------------------------------------------------------------- 10. COIN DROP
const coindrop = {
  mount(stage, ctx) {
    const gameId = 'coindrop'; const bag = makeBag();
    let ui, cur = null, lane = 2, pScore = 0, aScore = 0, round = 0, rounds = 4, cooldown = false, over = false;
    const SLOTS = [5, 15, 40, 15, 5];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · DROP BOARD',
      text: 'Choose a lane and drop your coin. The coin bounces on the pins and lands in a prize slot. The center slot pays most. Four drops each against Mint.',
      rules: 'Move the dropped coin with ◀ ▶, then press DROP. The coin can drift one slot left or right. Highest total wins.',
      body: `<div class="x2-panel">
        <div class="x2-stats"><span>DROP <b id="cd2-round">1</b> / <b id="cd2-rounds">4</b></span><span>YOU <b id="cd2-p">0</b> · MINT <b id="cd2-a">0</b></span></div>
        <div class="x2-dropboard" id="cd2-board"><div class="x2-dropcoin" id="cd2-coin">${coinFace()}</div></div>
        <div id="cd2-slots" class="x2-dropslots"></div>
        <div class="x2-dpad"><button type="button" class="xmove" data-cd2="left">◀</button><button type="button" class="btn-primary" id="cd2-drop">DROP COIN</button><button type="button" class="xmove" data-cd2="right">▶</button></div>
        <div class="xbanner" id="cd2-banner">Pick a lane and drop the coin.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cd2]');
      if (b && !cooldown && !over) { lane = clamp(lane + (b.dataset.cd2 === 'left' ? -1 : 1), 0, 4); sfx(ctx, 'click'); paint(); }
    });
    el(stage, 'cd2-drop').onclick = () => { if (!cooldown && !over) drop(); };
    function paint() {
      html(stage, 'cd2-slots', SLOTS.map((v, i) => `<div class="x2-dropslot ${lane === i ? 'aim' : ''} ${i === 2 ? 'center' : ''}"><b>${v}</b><small>PTS</small></div>`).join(''));
      el(stage, 'cd2-slots').style.gridTemplateColumns = 'repeat(5,1fr)';
      const coin = el(stage, 'cd2-coin'); if (coin) { coin.style.left = `${(lane + 0.5) * 20}%`; }
      txt(stage, 'cd2-p', String(pScore)); txt(stage, 'cd2-a', String(aScore)); txt(stage, 'cd2-round', String(round + 1)); txt(stage, 'cd2-rounds', String(rounds));
    }
    function rollLane(chosen) {
      const drift = [-1, 1, 0, 0, 0, 0][randInt(0, 5)];
      return clamp(chosen + drift, 0, 4);
    }
    function drop() {
      cooldown = true;
      const actual = rollLane(lane);
      const aiLane = Math.random() < 0.5 ? 2 : randInt(0, 4);
      const aiActual = rollLane(aiLane);
      sfx(ctx, 'spin');
      const coin = el(stage, 'cd2-coin'); if (coin) { coin.classList.remove('drop'); void coin.offsetWidth; coin.classList.add('drop'); coin.style.setProperty('--land', `${(actual + 0.5) * 20}%`); }
      bag.after(() => {
        if (over) return;
        pScore += SLOTS[actual]; aScore += SLOTS[aiActual];
        round++;
        sfx(ctx, SLOTS[actual] >= 40 ? 'win' : 'chip');
        paint();
        txt(stage, 'cd2-banner', `Your coin landed in lane ${actual + 1} for ${SLOTS[actual]} points. Mint landed in lane ${aiActual + 1} for ${SLOTS[aiActual]}.`);
        bag.after(() => {
          if (over) return;
          if (round >= rounds) {
            if (pScore > aScore) win(); else lose();
          } else { cooldown = false; paint(); txt(stage, 'cd2-banner', 'Pick the next lane.'); }
        }, 850);
      }, 950);
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'THE BOARD PAYS', diff: cur.diff, score: pScore, text: `You scored ${pScore} to Mint's ${aScore}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'MINT TAKES THE SLOTS', diff: cur.diff, text: `Mint scored ${aScore}. You had ${pScore}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); over = false; cooldown = false; lane = 2; pScore = 0; aScore = 0; round = 0;
      cur = cur || { diff: 'medium' };
      rounds = 4;
      paint(); txt(stage, 'cd2-banner', 'Pick a lane and drop the coin.'); txt(stage, 'x-status', 'DROP THE COINS');
    }
    return () => bag.clearAll();
  },
};

// ---------------------------------------------------------------- 11. COIN TOWER
const cointower = {
  mount(stage, ctx) {
    const gameId = 'cointower'; const bag = makeBag();
    let ui, cur = null, height = 0, aiHeight = 0, target = 5, balance = 0, wind = 0, over = false, busy = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · TOWER TABLE',
      text: 'A balancing coin tower against Mint. Each round the wind pushes your tower left or right. Choose where to place the next coin to keep the balance. Reach the target height before Mint.',
      rules: 'Wind is shown each round. LEFT and RIGHT add −18 or +18 balance; CENTER adds 0. If the balance passes 100, the tower falls.',
      body: `<div class="x2-panel">
        <div class="x2-towerwrap">
          <div class="x2-tower"><div class="x2-towercol" id="ct2-you"></div><div class="xlabel">YOU <b id="ct2-h">0</b></div></div>
          <div class="x2-tower"><div class="x2-towercol" id="ct2-ai"></div><div class="xlabel">MINT <b id="ct2-ah">0</b></div></div>
        </div>
        <div class="x2-stats"><span>WIND <b id="ct2-wind">0</b></span><span>TARGET HEIGHT <b id="ct2-t">5</b></span></div>
        <div class="x2-balance"><i></i><div class="x2-bmark" id="ct2-bmark"></div></div>
        <div class="x2-betrow three"><button type="button" class="xbet" data-ct2="-18"><b>PLACE LEFT</b><small>−18 balance</small></button><button type="button" class="xbet" data-ct2="0"><b>PLACE CENTER</b><small>safe</small></button><button type="button" class="xbet" data-ct2="18"><b>PLACE RIGHT</b><small>+18 balance</small></button></div>
        <div class="xbanner" id="ct2-banner">Choose where to place your next coin.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-ct2]'); if (b && !over && !busy) place(Number(b.dataset.ct2)); });
    function paint() {
      html(stage, 'ct2-you', Array.from({ length: height }, () => `<span class="x2-towercoin">${coinFace()}</span>`).join(''));
      html(stage, 'ct2-ai', Array.from({ length: aiHeight }, () => `<span class="x2-towercoin">${coinFace()}</span>`).join(''));
      txt(stage, 'ct2-h', String(height)); txt(stage, 'ct2-ah', String(aiHeight)); txt(stage, 'ct2-t', String(target)); txt(stage, 'ct2-wind', wind > 0 ? `+${wind}` : String(wind));
      const mk = el(stage, 'ct2-bmark'); if (mk) mk.style.left = `${50 + balance / 2}%`;
    }
    function place(shift) {
      busy = true;
      balance += wind + shift;
      sfx(ctx, 'click');
      if (Math.abs(balance) > 100) { paint(); return lose('Your tower tipped over in the wind.'); }
      height++;
      if (Math.random() < { easy: 0.35, medium: 0.48, hard: 0.6, insane: 0.72 }[cur.diff]) aiHeight++;
      paint();
      if (height >= target) return win();
      if (aiHeight >= target) return lose('Mint built its tower to the target height first.');
      wind = randInt(-32, 32);
      paint();
      txt(stage, 'ct2-banner', `Wind ${wind > 0 ? 'pushes right' : wind < 0 ? 'pushes left' : 'is calm'}. Place the next coin.`);
      busy = false;
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'TOWER STANDS TALL', diff: cur.diff, score: height * 60, text: `Your tower reached ${height} coins with balance ${balance}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose(reason) {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'TOWER DOWN', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    function startGame() {
      bag.clearAll(); over = false; busy = false; height = 0; aiHeight = 0; balance = 0;
      cur = cur || { diff: 'medium' };
      target = { easy: 4, medium: 5, hard: 6, insane: 7 }[cur.diff];
      wind = randInt(-28, 28); wind = wind === 0 ? 12 : wind;
      paint(); txt(stage, 'ct2-banner', `Wind is ${wind > 0 ? '+' + wind + ' to the right' : wind + ' to the left'}. Choose where to place your first coin.`); txt(stage, 'x-status', 'BALANCE THE TOWER');
    }
    return () => bag.clearAll();
  },
};

// ---------------------------------------------------------------- 12. THREE COIN CHALLENGE
const threecoins = {
  mount(stage, ctx) {
    const gameId = 'threecoins'; const bag = makeBag();
    let ui, cur = null, pScore = 0, aScore = 0, round = 0, rounds = 3, busy = false, over = false, playerCombo = '', aiCombo = '';
    const COMBOS = ['HHH', 'HHT', 'HTH', 'HTT', 'THH', 'THT', 'TTH', 'TTT'];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · THREE COIN TABLE',
      text: 'Predict all three coin flips. You pick a three-letter combination. Mint picks its own. Three coins flip. Exact match scores three points, two matching sides scores one point. Three rounds.',
      rules: 'Tap one of the eight combinations to flip the three coins. H = heads, T = tails. Highest score wins.',
      body: `<div class="x2-panel">
        <div class="x2-vs">ROUND <b id="tc-round">1</b> / <b id="tc-rounds">3</b> · YOU <b id="tc-p">0</b> — <b id="tc-a">0</b> MINT</div>
        <div class="x2-coinrow"><div class="x2-scene small"><div id="tc-c0" class="c3d-wrap">${coinFace()}</div></div><div class="x2-scene small"><div id="tc-c1" class="c3d-wrap">${coinFace()}</div></div><div class="x2-scene small"><div id="tc-c2" class="c3d-wrap">${coinFace()}</div></div></div>
        <div id="tc-combos" class="x2-combogrid">${COMBOS.map((c) => `<button type="button" class="xbet ${c === 'HHH' ? 'heads' : 'tails'}" data-tc="${c}"><b>${c}</b><small>pick</small></button>`).join('')}</div>
        <div class="xbanner" id="tc-banner">Pick your three-flip combination.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-tc]'); if (b && !busy && !over) choose(b.dataset.tc); });
    function scoreOf(combo, actual) {
      let m = 0; for (let i = 0; i < 3; i++) if (combo[i] === actual[i]) m++;
      return m === 3 ? 3 : m === 2 ? 1 : 0;
    }
    function startGame() {
      bag.clearAll(); over = false; busy = false; pScore = 0; aScore = 0; round = 0;
      cur = cur || { diff: 'medium' };
      rounds = 3;
      for (let i = 0; i < 3; i++) { const c = el(stage, `tc-c${i}`)?.querySelector('.c3d'); if (c) { c.style.transition = 'none'; c.style.transform = 'rotateY(0deg)'; c.dataset.rot = '0'; } }
      paint(); txt(stage, 'tc-banner', 'Pick your three-flip combination.'); txt(stage, 'x-status', 'CALL THREE FLIPS');
    }
    function paint() { txt(stage, 'tc-round', String(round + 1)); txt(stage, 'tc-rounds', String(rounds)); txt(stage, 'tc-p', String(pScore)); txt(stage, 'tc-a', String(aScore)); }
    function choose(combo) {
      busy = true; playerCombo = combo; aiCombo = pick(COMBOS);
      const actual = Array.from({ length: 3 }, () => (Math.random() < 0.5 ? 'H' : 'T')).join('');
      sfx(ctx, 'click');
      txt(stage, 'tc-banner', `You called ${combo}. Mint called ${aiCombo}. The coins spin…`);
      actual.split('').forEach((face, i) => {
        bag.after(() => { const c = el(stage, `tc-c${i}`)?.querySelector('.c3d'); flip(c, face, 0.9); sfx(ctx, 'card'); }, i * 220 + 100);
      });
      bag.after(() => {
        if (over) return;
        const pPts = scoreOf(playerCombo, actual), aPts = scoreOf(aiCombo, actual);
        pScore += pPts; aScore += aPts; round++;
        sfx(ctx, pPts >= 3 ? 'win' : 'chip');
        paint();
        txt(stage, 'tc-banner', `The flips were ${actual}. You scored ${pPts}; Mint scored ${aPts}.`);
        bag.after(() => {
          if (over) return;
          if (round >= rounds) {
            if (pScore > aScore) win(); else lose();
          } else { busy = false; txt(stage, 'tc-banner', 'Pick the next combination.'); }
        }, 1100);
      }, 1250);
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'THREE FLIPS CALLED', diff: cur.diff, score: pScore * 50, text: `You outscored Mint ${pScore}–${aScore}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'FLIPS WENT TO MINT', diff: cur.diff, text: `Mint scored ${aScore} to your ${pScore}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => bag.clearAll();
  },
};

// ---------------------------------------------------------------- 13. COIN SHUFFLE
const coinshuffle = {
  mount(stage, ctx) {
    const gameId = 'coinshuffle'; const bag = makeBag();
    let ui, cur = null, order = [0, 1, 2], mark = 0, swaps = 6, round = 0, rounds = 3, pScore = 0, aScore = 0, phase = 'idle', over = false, busy = false;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · SHUFFLE SHELLS',
      text: 'Follow the marked coin. The three coins slide and swap places. When the shuffle stops, tap the coin you think is marked. Beat Mint to two points.',
      rules: 'Watch the star coin during the preview. Swaps get faster and longer each round. A wrong pick gives Mint the point.',
      body: `<div class="x2-panel">
        <div class="x2-vs">ROUND <b id="csh-round">1</b> / <b id="csh-rounds">3</b> · YOU <b id="csh-p">0</b> — <b id="csh-a">0</b> MINT</div>
        <div class="x2-shells" id="csh-stage">
          <button type="button" class="x2-shellcoin" data-csh="0">${coinFace()}</button>
          <button type="button" class="x2-shellcoin" data-csh="1">${coinFace()}</button>
          <button type="button" class="x2-shellcoin" data-csh="2">${coinFace()}</button>
        </div>
        <div class="xbanner" id="csh-banner">Watch the marked coin.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-csh]'); if (b && phase === 'guess' && !over) guess(Number(b.dataset.csh)); });
    function paint() {
      const btns = [...stage.querySelectorAll('.x2-shellcoin')];
      btns.forEach((btn, identity) => {
        const slot = order.indexOf(identity);
        btn.style.left = `${10 + slot * 30}%`;
        btn.classList.toggle('marked', (phase === 'preview') && identity === 0);
        btn.disabled = phase !== 'guess';
      });
      txt(stage, 'csh-round', String(round + 1)); txt(stage, 'csh-rounds', String(rounds)); txt(stage, 'csh-p', String(pScore)); txt(stage, 'csh-a', String(aScore));
    }
    function startGame() {
      bag.clearAll(); over = false; busy = false; pScore = 0; aScore = 0; round = 0;
      cur = cur || { diff: 'medium' };
      rounds = 3;
      startRound();
    }
    function startRound() {
      order = [0, 1, 2]; phase = 'preview'; paint();
      txt(stage, 'csh-banner', 'Watch the star coin. Remember where it is.');
      txt(stage, 'x-status', 'FOLLOW THE COIN');
      const previewMs = { easy: 1800, medium: 1600, hard: 1400, insane: 1150 }[cur.diff];
      swaps = { easy: 4, medium: 6, hard: 8, insane: 10 }[cur.diff] + round * 2;
      bag.after(() => {
        if (over) return;
        phase = 'shuffle'; paint();
        let i = 0;
        const doSwap = () => {
          if (over) return;
          if (i >= swaps) { phase = 'guess'; paint(); txt(stage, 'csh-banner', 'Shuffle over. Tap the marked coin.'); return; }
          let swapA = randInt(0, 2);
          let swapB = randInt(0, 2);
          while (swapB === swapA) swapB = randInt(0, 2);
          // sometimes swap the marked coin, sometimes two others
          if (Math.random() < 0.65) { swapA = order.indexOf(0); swapB = randInt(0, 2); while (swapB === swapA) swapB = randInt(0, 2); }
          [order[swapA], order[swapB]] = [order[swapB], order[swapA]];
          sfx(ctx, 'card'); paint();
          i++;
          const speed = { easy: 520, medium: 440, hard: 360, insane: 290 }[cur.diff];
          bag.after(doSwap, speed);
        };
        doSwap();
      }, previewMs);
    }
    function guess(slot) {
      if (phase !== 'guess' || over) return;
      phase = 'done';
      const markedSlot = order.indexOf(0);
      const playerRight = slot === markedSlot;
      const aiProb = { easy: 0.35, medium: 0.5, hard: 0.65, insane: 0.8 }[cur.diff];
      const aiRight = Math.random() < aiProb;
      const aiSlot = aiRight ? markedSlot : pick([0, 1, 2].filter((s) => s !== markedSlot));
      sfx(ctx, playerRight ? 'win' : 'cut');
      paint();
      // highlight chosen and actual
      [...stage.querySelectorAll('.x2-shellcoin')].forEach((btn, identity) => {
        const s = order.indexOf(identity);
        if (s === markedSlot) btn.classList.add('marked', 'reveal');
      });
      if (playerRight && !aiRight) { pScore++; txt(stage, 'csh-banner', `Correct! The star coin is in slot ${markedSlot + 1}. Mint missed it. Point to you.`); }
      else if (!playerRight) { aScore++; txt(stage, 'csh-banner', `Wrong. The star coin was in slot ${markedSlot + 1}. Mint takes the point.`); }
      else { txt(stage, 'csh-banner', `Both picked slot ${markedSlot + 1}. Tie — replay the round.`); }
      paint();
      bag.after(() => {
        if (over) return;
        if (pScore >= 2) return win();
        if (aScore >= 2) return lose();
        round = Math.min(rounds - 1, round + 1);
        startRound();
      }, 1500);
    }
    function win() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'YOU FOLLOWED THE COIN', diff: cur.diff, score: pScore * 100, text: `You tracked the marked coin and beat Mint ${pScore}–${aScore}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
    }
    function lose() {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'LOST IN THE SHUFFLE', diff: cur.diff, text: `Mint tracked the coin better and won ${aScore}–${pScore}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
    }
    return () => bag.clearAll();
  },
};

// ---------------------------------------------------------------- 14. COIN COLLECTOR
const coincollector = {
  mount(stage, ctx) {
    const gameId = 'coincollector'; const bag = makeBag();
    let ui, cur = null, pScore = 0, aScore = 0, coins = {}, running = false, over = false, clockObj = null, aiTick = null, spawnTick = null;
    const CELLS = 12;
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · COLLECTOR FLOOR',
      text: 'Coins appear on the floor grid. Tap them to collect them before they vanish. Mint collects on its own. Most coins when the clock ends wins.',
      rules: 'Tap a coin to collect it. Normal coins are worth 1. Golden coins are worth 3. Mint collects automatically.',
      body: `<div class="x2-panel">
        <div class="x2-toprow"><div class="xlabel">CLOCK</div><div class="x2-clock"><i id="ccl-bar" style="width:100%"></i></div><span id="ccl-time" class="x2-timer-txt">--</span></div>
        <div class="x2-stats"><span>YOU <b id="ccl-p">0</b> · MINT <b id="ccl-a">0</b></span></div>
        <div id="ccl-grid" class="x2-collectgrid"></div>
        <div class="xbanner" id="ccl-banner">Collect coins. Golden coins are worth three.</div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ccl]');
      if (!b || !running || over) return;
      const i = Number(b.dataset.ccl), c = coins[i];
      if (!c) return;
      pScore += c.v; delete coins[i];
      sfx(ctx, c.gold ? 'win' : 'chip'); paint();
    });
    function paint() {
      let out = '';
      for (let i = 0; i < CELLS; i++) {
        const c = coins[i];
        out += `<button type="button" class="x2-colcell ${c ? 'has' : ''}" data-ccl="${i}">${c ? `<span class="x2-smallcoin ${c.gold ? 'gold' : ''}">${c.gold ? '★' : '¢'}</span>` : ''}</button>`;
      }
      html(stage, 'ccl-grid', out);
      txt(stage, 'ccl-p', String(pScore)); txt(stage, 'ccl-a', String(aScore));
    }
    function startGame() {
      bag.clearAll(); over = false; running = true; pScore = 0; aScore = 0; coins = {};
      cur = cur || { diff: 'medium' };
      paint(); txt(stage, 'x-status', 'COLLECT COINS');
      const totalTime = { easy: 20, medium: 18, hard: 16, insane: 14 }[cur.diff];
      const aiEvery = { easy: 1500, medium: 1200, hard: 950, insane: 720 }[cur.diff];
      clockObj = clock(stage, bag, 'ccl-bar', 'ccl-time', totalTime, () => finish());
      spawnTick = bag.every(() => {
        if (!running || over) return;
        const empty = [];
        for (let i = 0; i < CELLS; i++) if (!coins[i]) empty.push(i);
        if (!empty.length) return;
        const idx = pick(empty);
        const gold = Math.random() < 0.16;
        coins[idx] = { v: gold ? 3 : 1, gold };
        paint();
      }, 620);
      aiTick = bag.every(() => {
        if (!running || over) return;
        aScore += 1; paint();
      }, aiEvery);
      txt(stage, 'ccl-banner', 'Collect coins. Golden coins are worth three.');
    }
    function finish() {
      if (over || !running) return;
      running = false; over = true; bag.clearAll(); clockObj?.stop(); clearInterval(aiTick); clearInterval(spawnTick);
      if (pScore > aScore) {
        finishGame(stage, ctx, ui, gameId, { won: true, heading: 'COIN COLLECTOR', diff: cur.diff, score: pScore * 20, text: `You collected ${pScore} coins. Mint collected ${aScore}. ${ui.gambler.loseLine}`, onAgain: () => startGame() });
      } else {
        finishGame(stage, ctx, ui, gameId, { won: false, heading: 'OUT-COLLECTED', diff: cur.diff, text: `You collected ${pScore}. Mint collected ${aScore}. ${ui.gambler.winLine}`, onAgain: () => startGame() });
      }
    }
    return () => { bag.clearAll(); clockObj?.stop(); };
  },
};

// ---------------------------------------------------------------- 15. THE GOLDEN COIN
const goldencoin = {
  mount(stage, ctx) {
    const gameId = 'goldencoin'; const bag = makeBag();
    let ui, cur = null, coins = [], pickedAny = false, busy = false, over = false, log = [];
    const room = setupRoom(stage, ctx, gameId, {
      kicker: 'THE MONEY ROOM · GOLDEN TABLE',
      text: 'Eight coins wait on the velvet: one golden, two cursed, five blank. You pick, then Mint picks. Find the golden coin and the grand prize is yours. Touch a cursed coin and the house takes you.',
      rules: 'Tap a coin. GOLDEN = instant jackpot. CURSED = instant loss. BLANK = Mint picks next. If Mint hits cursed, you win by default. If Mint finds the golden coin, you lose.',
      body: `<div class="x2-panel">
        <div class="x2-vs">GRAND PRIZE · THE GOLDEN COIN</div>
        <div id="gcn-row" class="x2-goldrow"></div>
        <div class="xbanner" id="gcn-banner">Tap a coin.</div>
        <div class="x2-log" id="gcn-log"></div>
      </div>`,
      onStart: (info) => { cur = info; startGame(); },
    });
    ui = room.ui;
    room.root.addEventListener('click', (e) => { const b = e.target.closest('[data-gcn]'); if (b && !busy && !over) pickCoin(Number(b.dataset.gcn)); });
    function startGame() {
      bag.clearAll(); over = false; busy = false; log = [];
      cur = cur || { diff: 'medium' };
      const types = shuffle(['gold', 'cursed', 'cursed', ...Array(5).fill('blank')]);
      coins = types.map((t, i) => ({ i, t, revealed: false }));
      paint(); txt(stage, 'gcn-banner', 'Tap a coin. One of the eight is golden.'); txt(stage, 'x-status', 'FIND THE GOLDEN COIN');
    }
    function paint() {
      const design = state.getSave().exp2?.coinDesign || 'classic';
      html(stage, 'gcn-row', coins.map((c) => {
        const mark = !c.revealed ? '?' : c.t === 'gold' ? '★' : c.t === 'cursed' ? '☠' : '·';
        const cls = c.revealed ? c.t : 'unrevealed';
        return `<button type="button" class="x2-goldcoin ${cls} ${c.revealed ? 'revealed' : ''}" data-gcn="${c.i}" ${c.revealed || busy || over ? 'disabled' : ''}>${coinHtml(mark, '', design)}<span>${c.revealed && c.t === 'gold' ? 'GOLDEN' : c.revealed && c.t === 'cursed' ? 'CURSED' : c.revealed ? 'BLANK' : 'COIN ' + (c.i + 1)}</span></button>`;
      }).join(''));
      html(stage, 'gcn-log', log.map((l) => `<div>${l}</div>`).join(''));
    }
    function pickCoin(i) {
      const c = coins[i];
      if (!c || c.revealed) return;
      c.revealed = true; sfx(ctx, c.t === 'gold' ? 'win' : c.t === 'cursed' ? 'cut' : 'chip');
      if (c.t === 'gold') { log.unshift('YOU found the golden coin!'); paint(); txt(stage, 'gcn-banner', 'GOLDEN! The jackpot is yours.'); bag.after(() => win('gold'), 900); return; }
      if (c.t === 'cursed') { log.unshift('YOU touched a cursed coin.'); paint(); txt(stage, 'gcn-banner', 'CURSED! The lights go red.'); bag.after(() => lose('You picked a cursed coin.'), 900); return; }
      log.unshift('Your coin was blank.'); paint();
      busy = true; txt(stage, 'gcn-banner', 'Blank. Mint reaches for a coin…');
      bag.after(() => {
        if (over) return;
        const remaining = coins.filter((x) => !x.revealed);
        if (!remaining.length) { lose('No coins left on the velvet.'); return; }
        const ai = pick(remaining); ai.revealed = true;
        sfx(ctx, ai.t === 'gold' ? 'cut' : ai.t === 'cursed' ? 'win' : 'chip');
        if (ai.t === 'gold') { log.unshift('Mint found the golden coin.'); paint(); txt(stage, 'gcn-banner', 'Mint found the golden coin. The jackpot is gone.'); bag.after(() => lose('Mint found the golden coin first.'), 900); return; }
        if (ai.t === 'cursed') { log.unshift('Mint touched a cursed coin and is out.'); paint(); txt(stage, 'gcn-banner', 'Mint picked a cursed coin! The table pays you.'); bag.after(() => win('mint-cursed'), 900); return; }
        log.unshift('Mint picked a blank coin.'); paint();
        busy = false; txt(stage, 'gcn-banner', 'Pick another coin.');
      }, 1000);
    }
    function win(reason) {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: true, heading: 'THE GOLDEN COIN', diff: cur.diff, score: 500, text: reason === 'gold' ? `You found the golden coin. The grand prize is yours. ${ui.gambler.loseLine}` : `Mint touched a cursed coin. You take the golden prize by survival. ${ui.gambler.loseLine}`, extraHtml: '<div class="xwin-box">GRAND PRIZE · THE GOLDEN COIN</div>', onAgain: () => startGame() });
    }
    function lose(reason) {
      if (over) return; over = true; bag.clearAll();
      finishGame(stage, ctx, ui, gameId, { won: false, heading: 'THE GOLDEN COIN IS LOST', diff: cur.diff, text: `${reason} ${ui.gambler.winLine}`, onAgain: () => startGame(), severity: 2 });
    }
    return () => bag.clearAll();
  },
};

const MOUNTS = { coinflip, coinslide, coinstack, cointoss, coincatch, coinmatch, coinmemory, highestcoin, coinrace, coindrop, cointower, threecoins, coinshuffle, coincollector, goldencoin };

export function mountMoneyGame(stage, ctx, id) {
  const m = MOUNTS[id];
  if (!m) return () => {};
  return m.mount(stage, ctx);
}
