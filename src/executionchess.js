// Execution Chess — first-person shooter chess against the Executioner.
// Standard chess rules with chess.js. Every capture drops the view into a
// first-person firefight: aim at the enemy soldier and shoot to take the square.
import * as THREE from 'three';
import { Chess } from 'chess.js';
import * as state from './state.js';
import { el, intro, result, eliminationConsequence } from './exp-common.js';
import { gamblerFor } from './gamblers.js';
import { World } from './fpschess/world.js';
import { createPiece, pieceSeed } from './fpschess/pieces.js';
import { WEAPON_DEFS, createViewmodels } from './fpschess/weapons.js';
import { posePiece, setAim, setDead, setGait } from './fpschess/anim.js';
import { chooseAIMove } from './fpschess/ai.js';
import {
  TILE_TOP, PIECE_NAMES, PIECE_VALUES, PIECE_GLYPHS, SIDE_NAMES,
  squareToWorld, clamp, easeOutCubic, easeInOutCubic,
} from './fpschess/config.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const AI_LEVEL = {
  beginner: { level: 'easy', depth: 2 },
  experienced: { level: 'normal', depth: 3 },
  expert: { level: 'hard', depth: 4 },
};
const IS_TOUCH = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
const DEFAULT_HINT = IS_TOUCH
  ? 'Tap one of your soldiers, then a green dot to move or a red ring to shoot.'
  : 'Select one of your soldiers, then click a green dot to move or a red ring to shoot.';
const PROMPT_MOUSE = 'MOVE THE CROSSHAIR TO THE TARGET · CLICK TO FIRE';
const PROMPT_TOUCH = 'DRAG TO AIM · TAP OR PRESS FIRE TO SHOOT';
const CAM_FPS_MS = 520;
const CAM_BACK_MS = 600;
const FALL_MS = 700;

export function mountExecutionChess(stage, ctx) {
  const gameId = 'executionchess';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const UP = new THREE.Vector3(0, 1, 0);

  stage.innerHTML = `
    <div class="ec3d-wrap" id="ec-wrap">
      <canvas id="ec-canvas" aria-label="Execution Chess first-person chess battlefield"></canvas>
      <div class="ec3d-vignette" aria-hidden="true"></div>
      <div class="ec3d-top" id="ec-top">
        <div class="ec3d-turn" id="ec-turn"><span class="ec3d-dot"></span><span id="ec-turn-text">YOUR MOVE</span></div>
        <div class="ec3d-side">
          <div class="ec3d-caps" id="ec-caps"></div>
          <div class="ec3d-log" id="ec-log">No shots fired yet.</div>
          <button type="button" class="btn-outline ec3d-new" id="ec-new">NEW MATCH</button>
        </div>
      </div>
      <div class="ec3d-banner" id="ec-banner">
        <div class="ec3d-kicker" id="ec-kicker">CAPTURE IN PROGRESS</div>
        <div class="ec3d-title" id="ec-fps-title">TARGET</div>
        <div class="ec3d-timer"><i id="ec-timer"></i></div>
      </div>
      <div class="ec3d-reticle" id="ec-reticle">
        <span class="ring"></span>
        <span class="tick t"></span><span class="tick b"></span><span class="tick l"></span><span class="tick r"></span>
        <span class="dot"></span>
        <span class="hm hm1"></span><span class="hm hm2"></span><span class="hm hm3"></span><span class="hm hm4"></span>
      </div>
      <div class="ec3d-toast" id="ec-toast"></div>
      <div class="ec3d-fpsbar" id="ec-fpsbar">
        <div class="ec3d-ammo"><span id="ec-ammo-label">AMMO</span><span id="ec-ammo-pips"></span></div>
        <div class="ec3d-prompt" id="ec-prompt">MOVE MOUSE TO AIM · CLICK TO FIRE</div>
        <div class="ec3d-side-label" id="ec-side-label">NO SCOPE · NO MERCY</div>
      </div>
      <button type="button" class="ec3d-fire" id="ec-fire">FIRE</button>
      <div class="ec3d-hint" id="ec-hint">Select one of your soldiers, then click a green dot to move or a red ring to shoot.</div>
      <div class="ec3d-damage" id="ec-damage"></div>
      <div class="xoverlay hidden" id="ec-overlay"></div>
    </div>
  `;

  const rootEl = el(stage, 'ec-wrap');
  const canvas = el(stage, 'ec-canvas');
  const overlay = el(stage, 'ec-overlay');
  const turnEl = el(stage, 'ec-turn');
  const turnTextEl = el(stage, 'ec-turn-text');
  const capsEl = el(stage, 'ec-caps');
  const logEl = el(stage, 'ec-log');
  const hintEl = el(stage, 'ec-hint');
  const reticle = el(stage, 'ec-reticle');
  const toastEl = el(stage, 'ec-toast');
  const timerEl = el(stage, 'ec-timer');
  const damageEl = el(stage, 'ec-damage');
  const fireBtn = el(stage, 'ec-fire');
  const newBtn = el(stage, 'ec-new');

  const ui = {
    root: rootEl,
    overlay,
    gambler: gamblerFor(gameId),
    setStatus(text) { turnTextEl.textContent = text; },
    showOverlay(html) { overlay.innerHTML = html; overlay.classList.remove('hidden'); },
    hideOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; },
  };

  let world;
  let viewmodels;
  try {
    world = new World(canvas);
    viewmodels = createViewmodels();
    for (const vm of viewmodels.values()) {
      world.camera.add(vm.group);
      vm.group.visible = false;
    }
    const cameraFill = new THREE.PointLight(0xcfd8ff, 2.2, 3.5, 2);
    cameraFill.position.set(0.1, 0.25, 0.15);
    world.camera.add(cameraFill);
  } catch (err) {
    console.error('Execution Chess could not start WebGL', err);
    overlay.innerHTML = `
      <div class="xcard">
        <div class="kicker">EXECUTION CHESS</div>
        <h2>NO WEBGL</h2>
        <p>This device cannot render the Execution Chess battlefield. Open the game in a browser with hardware acceleration turned on.</p>
        <div class="xcard-actions"><button class="btn-primary" id="ec-fail-back" type="button">BACK TO VAULT</button></div>
      </div>`;
    overlay.classList.remove('hidden');
    overlay.querySelector('#ec-fail-back').onclick = () => ctx.exit();
    return () => {};
  }

  let diff = 'experienced';
  let chess = new Chess();
  let viewMode = 'intro'; // intro | overview | fps | return
  let active = false;
  let ended = false;
  let busy = true;
  let selectedSquare = null;
  let legalTargets = [];
  let lastMove = null;
  let fps = null;
  let cameraAnim = null;
  let moveAnims = [];
  let falls = [];
  let particles = [];
  let stats = { shots: 0, hits: 0, kills: 0, losses: 0 };
  let generation = 0;
  let mounted = true;
  let raf = 0;
  let lastFrame = performance.now();
  let toastTimer = 0;
  const timers = new Set();
  const pieceRoots = new Map();
  const raycaster = new THREE.Raycaster();
  const tmpVec = new THREE.Vector3();
  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const tmpQuat = new THREE.Quaternion();
  const fxGroup = new THREE.Group();
  world.scene.add(fxGroup);
  const burstGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
  const burstMats = new Map();

  function later(fn, ms) {
    const g = generation;
    const t = window.setTimeout(() => {
      timers.delete(t);
      if (mounted && g === generation) fn();
    }, ms);
    timers.add(t);
    return t;
  }
  function clearTimers() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
  }

  // -------------------------------------------------------------------------
  // Small UI helpers
  // -------------------------------------------------------------------------
  function setTurn(text, enemy = false) {
    turnTextEl.textContent = text;
    turnEl.classList.toggle('enemy', enemy);
  }
  function setHint(text) {
    hintEl.textContent = text;
  }
  function setPrompt(text) {
    el(stage, 'ec-prompt').textContent = text;
  }
  function setSideLabel(text) {
    el(stage, 'ec-side-label').textContent = text;
  }
  function setKicker(text) {
    el(stage, 'ec-kicker').textContent = text;
  }
  function setFpsTitle(text) {
    el(stage, 'ec-fps-title').textContent = text;
  }
  function showToast(text, kind = '', ms = 1300) {
    toastEl.textContent = text;
    toastEl.className = `ec3d-toast ${kind}`.trim();
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), ms);
  }
  function updateAmmoPips() {
    const pips = el(stage, 'ec-ammo-pips');
    if (!pips) return;
    const max = fps ? fps.maxShots : 0;
    const left = fps ? fps.shots : 0;
    let html = '';
    for (let i = 0; i < max; i++) html += `<i class="${i >= left ? 'spent' : ''}"></i>`;
    pips.innerHTML = html;
  }
  function setReticle(x, y) {
    reticle.style.left = `${x}px`;
    reticle.style.top = `${y}px`;
  }
  function showHitmarker() {
    reticle.classList.remove('hitmarker');
    void reticle.offsetWidth;
    reticle.classList.add('hitmarker');
    window.setTimeout(() => reticle.classList.remove('hitmarker'), 460);
  }

  function updateCaptured() {
    const history = chess.history({ verbose: true });
    const takenByWhite = [];
    const takenByBlack = [];
    for (const m of history) {
      if (!m.captured) continue;
      if (m.color === 'w') takenByWhite.push(m.captured);
      else takenByBlack.push(m.captured);
    }
    const glyphs = (arr, cls) => {
      if (!arr.length) return '—';
      return [...arr]
        .sort((a, b) => PIECE_VALUES[b] - PIECE_VALUES[a])
        .map((t) => `<span class="${cls}">${PIECE_GLYPHS[t]}</span>`)
        .join('');
    };
    capsEl.innerHTML = `
      <div class="ec3d-cap-row"><span>YOU TOOK</span><b class="w">${glyphs(takenByWhite, 'g-w')}</b></div>
      <div class="ec3d-cap-row"><span>ROOK TOOK</span><b class="b">${glyphs(takenByBlack, 'g-b')}</b></div>`;
  }

  function updateLog() {
    const history = chess.history();
    if (!history.length) {
      logEl.textContent = 'No shots fired yet.';
      return;
    }
    const rows = [];
    for (let i = 0; i < history.length; i += 2) {
      rows.push({ n: i / 2 + 1, w: history[i], b: history[i + 1] || '…' });
    }
    logEl.innerHTML = rows.slice(-3)
      .map((r) => `<div><b>${r.n}.</b> ${r.w} ${r.b}</div>`)
      .join('');
  }

  function updateHud() {
    updateCaptured();
    updateLog();
  }

  // -------------------------------------------------------------------------
  // Board state, picking and highlights
  // -------------------------------------------------------------------------
  function isCaptureMove(move) {
    return Boolean(move.captured) || (move.flags && move.flags.includes('e'));
  }
  function getCaptureSquare(move) {
    if (move.flags && move.flags.includes('e')) return `${move.to[0]}${move.from[1]}`;
    return move.to;
  }
  function movePayload(move) {
    const out = { from: move.from, to: move.to };
    if (move.promotion) out.promotion = move.promotion;
    return out;
  }
  function findKingSquare(color) {
    for (const row of chess.board()) {
      for (const p of row) {
        if (p && p.type === 'k' && p.color === color) return p.square;
      }
    }
    return null;
  }
  function buildTargets(square) {
    const moves = chess.moves({ square, verbose: true });
    const byTarget = new Map();
    for (const m of moves) {
      const existing = byTarget.get(m.to);
      if (!existing || m.promotion === 'q') {
        byTarget.set(m.to, { square: m.to, capture: isCaptureMove(m), move: m });
      }
    }
    return [...byTarget.values()];
  }
  function refreshHighlights() {
    const turn = chess.turn();
    const inCheck = chess.inCheck();
    const kingSq = inCheck || chess.isCheckmate() ? findKingSquare(turn) : null;
    world.setHighlights({
      selected: selectedSquare,
      targets: legalTargets,
      lastMove,
      checkSquare: !ended && inCheck ? kingSq : null,
      checkmateSquare: ended && chess.isCheckmate() ? kingSq : null,
    });
  }
  function clearSelection() {
    selectedSquare = null;
    legalTargets = [];
    refreshHighlights();
  }
  function updateHintForSelection() {
    if (legalTargets.some((t) => t.capture)) {
      setHint(IS_TOUCH
        ? 'Tap a red ring to aim and shoot that piece, or a green dot to move.'
        : 'Click a red ring to aim and shoot that piece, or a green dot to move.');
    } else {
      setHint(IS_TOUCH
        ? 'Tap a green dot to move your soldier. Tap the soldier again to cancel.'
        : 'Click a green dot to move your soldier. Click the soldier again to cancel.');
    }
  }
  function getRootFromObject(obj) {
    let node = obj;
    while (node) {
      if (node.userData && node.userData.isPiece) return node;
      node = node.parent;
    }
    return null;
  }
  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), world.camera);
    const objs = [...world.tiles.values(), ...world.pieces];
    const hits = raycaster.intersectObjects(objs, true);
    for (const hit of hits) {
      const root = getRootFromObject(hit.object);
      if (root && root.visible) {
        return { square: root.userData.square, piece: root };
      }
      if (hit.object.userData && hit.object.userData.isTile) {
        return { square: hit.object.userData.square, piece: pieceRoots.get(hit.object.userData.square) || null };
      }
    }
    return null;
  }

  function getOverviewPose() {
    const pose = world.getOverviewPose(world.camera.aspect, false);
    const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pose.pos, pose.target, UP));
    return { pos: pose.pos.clone(), target: pose.target.clone(), quat };
  }
  function applyOverviewCamera() {
    const pose = getOverviewPose();
    world.camera.position.copy(pose.pos);
    world.camera.quaternion.copy(pose.quat);
    world.camera.fov = 36;
    world.camera.updateProjectionMatrix();
    world.camera.updateMatrixWorld(true);
  }

  // -------------------------------------------------------------------------
  // Pieces, movement and scene cleanup
  // -------------------------------------------------------------------------
  function clearDynamics() {
    for (const root of [...world.pieces]) world.removePiece(root);
    pieceRoots.clear();
    moveAnims = [];
    falls = [];
    while (fxGroup.children.length) fxGroup.remove(fxGroup.children[0]);
    particles = [];
    for (const vm of viewmodels.values()) {
      vm.group.visible = false;
      vm.flash.visible = false;
      vm.muzzleLight.intensity = 0;
    }
  }
  function spawnPieces() {
    const board = chess.board();
    let index = 0;
    for (const row of board) {
      for (const p of row) {
        if (!p) continue;
        const square = p.square || '';
        if (!square) continue;
        const root = createPiece(p.type, p.color, square, index++);
        world.addPiece(root);
        pieceRoots.set(square, root);
      }
    }
  }
  function wrapAngle(a) {
    let x = a;
    while (x > Math.PI) x -= Math.PI * 2;
    while (x < -Math.PI) x += Math.PI * 2;
    return x;
  }
  function lerpAngle(a, b, t) {
    return a + wrapAngle(b - a) * t;
  }
  function startMove(root, toSquare, { run = false, delay = 0 } = {}) {
    const dest = squareToWorld(toSquare);
    const to = new THREE.Vector3(dest.x, TILE_TOP, dest.z);
    const from = root.position.clone();
    from.y = TILE_TOP;
    const defaultYaw = root.userData.baseRotY ?? root.rotation.y;
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    if (dist < 0.01) {
      root.position.copy(to);
      root.rotation.y = defaultYaw;
      return delay;
    }
    const rawYaw = Math.atan2(to.x - from.x, to.z - from.z);
    const fromYaw = root.rotation.y;
    const faceYaw = fromYaw + wrapAngle(rawYaw - fromYaw);
    const moveMs = run ? clamp(dist * 170, 240, 520) : clamp(dist * 230, 300, 760);
    const turnMs = 120;
    const settleMs = 140;
    const total = delay + turnMs + moveMs + settleMs;
    moveAnims.push({
      root, from, to, fromYaw, faceYaw, defaultYaw,
      start: performance.now() + delay, turnMs, moveMs, settleMs, run,
      side: root.userData.pieceColor, nextStep: 0.22, stepGap: 0.32,
    });
    return total;
  }
  function updateMoveAnims(now) {
    for (let i = moveAnims.length - 1; i >= 0; i--) {
      const a = moveAnims[i];
      if (now < a.start) continue;
      const t = now - a.start;
      const root = a.root;
      if (t < a.turnMs) {
        const u = clamp(t / a.turnMs, 0, 1);
        root.position.copy(a.from);
        root.rotation.y = lerpAngle(a.fromYaw, a.faceYaw, easeInOutCubic(u));
        setGait(root, false);
      } else if (t < a.turnMs + a.moveMs) {
        const u = clamp((t - a.turnMs) / a.moveMs, 0, 1);
        const e = easeInOutCubic(u);
        root.position.x = THREE.MathUtils.lerp(a.from.x, a.to.x, e);
        root.position.z = THREE.MathUtils.lerp(a.from.z, a.to.z, e);
        root.position.y = TILE_TOP;
        root.rotation.y = a.faceYaw;
        setGait(root, true, a.run);
        if (u >= a.nextStep && u < 0.95) {
          ctx.audio.sfx.step?.(a.side === 'w');
          a.nextStep += a.stepGap;
        }
      } else {
        const st = t - a.turnMs - a.moveMs;
        const u = clamp(st / a.settleMs, 0, 1);
        root.position.copy(a.to);
        root.position.y = TILE_TOP;
        root.rotation.y = lerpAngle(a.faceYaw, a.defaultYaw, easeInOutCubic(u));
        setGait(root, false);
        if (st >= a.settleMs) {
          root.position.copy(a.to);
          root.position.y = TILE_TOP;
          root.rotation.y = a.defaultYaw;
          setGait(root, false);
          moveAnims.splice(i, 1);
        }
      }
    }
  }
  // Syncs meshes to a move chess.js already accepted. Returns the longest animation time.
  function applyMoveMeshes(result, { capturedSquare = null, run = false } = {}) {
    const from = result.from;
    const to = result.to;
    const mover = pieceRoots.get(from);
    const capSq = capturedSquare || to;
    const victim = pieceRoots.get(capSq);
    if (victim && victim !== mover) {
      world.removePiece(victim);
      pieceRoots.delete(capSq);
    }
    let total = 0;
    if (mover) {
      pieceRoots.delete(from);
      if (result.promotion) {
        world.removePiece(mover);
        const promoted = createPiece(result.promotion, result.color, to, 17 + pieceSeed(to));
        promoted.position.copy(mover.position);
        promoted.userData.square = to;
        world.addPiece(promoted);
        pieceRoots.set(to, promoted);
        total = Math.max(total, startMove(promoted, to, { run: true }));
      } else {
        mover.visible = true;
        mover.userData.inFps = false;
        mover.userData.square = to;
        pieceRoots.set(to, mover);
        setAim(mover, false);
        setDead(mover, false);
        total = Math.max(total, startMove(mover, to, { run: run || mover.userData.pieceType === 'n' }));
      }
    }
    const flags = result.flags || '';
    const kingside = typeof result.isKingsideCastle === 'function' ? result.isKingsideCastle() : flags.includes('k');
    const queenside = typeof result.isQueensideCastle === 'function' ? result.isQueensideCastle() : flags.includes('q');
    if (kingside || queenside) {
      const rank = result.color === 'w' ? '1' : '8';
      const rookFrom = kingside ? `h${rank}` : `a${rank}`;
      const rookTo = kingside ? `f${rank}` : `d${rank}`;
      const rook = pieceRoots.get(rookFrom);
      if (rook) {
        pieceRoots.delete(rookFrom);
        rook.userData.square = rookTo;
        pieceRoots.set(rookTo, rook);
        total = Math.max(total, startMove(rook, rookTo, { delay: 110 }));
      }
    }
    return total;
  }

  // -------------------------------------------------------------------------
  // Effects: particles, tracers, falling soldiers
  // -------------------------------------------------------------------------
  function burstMat(color) {
    if (!burstMats.has(color)) {
      burstMats.set(color, new THREE.MeshBasicMaterial({ color }));
    }
    return burstMats.get(color);
  }
  function spawnBurst(point, side, def) {
    const palette = side === 'w'
      ? [0xffe8c0, 0xd9a54c, 0xff5a4a, 0xffffff]
      : [0xff6b5a, 0xb3262c, 0xffd27a, 0xffffff];
    const count = def && def.explosion ? 30 : 16;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(burstGeo, burstMat(palette[i % palette.length]));
      mesh.position.copy(point).add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.14,
        (Math.random() - 0.5) * 0.14,
        (Math.random() - 0.5) * 0.14,
      ));
      const s = 0.6 + Math.random() * 1.1;
      mesh.scale.setScalar(s);
      fxGroup.add(mesh);
      const speed = (def && def.explosion ? 2.8 : 1.7) * (0.5 + Math.random());
      particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 2.2,
          (0.35 + Math.random() * 1.7) * speed,
          (Math.random() - 0.5) * speed * 2.2,
        ),
        age: 0,
        life: 0.35 + Math.random() * 0.35,
        baseScale: s,
        spin: (Math.random() - 0.5) * 12,
      });
    }
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        fxGroup.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 6.4 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * 0.7 * dt;
      const k = 1 - p.age / p.life;
      p.mesh.scale.setScalar(Math.max(0.05, p.baseScale * k));
    }
  }
  function startVictimFall(root) {
    if (!root) return;
    const model = root.userData.model;
    root.userData.falling = true;
    setDead(root, true);
    model.rotation.z = 0;
    model.position.y = 0;
    falls.push({
      root, model,
      start: performance.now(),
      duration: FALL_MS,
      startRotX: model.rotation.x,
    });
  }
  function updateFalls(now) {
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i];
      const t = clamp((now - f.start) / f.duration, 0, 1);
      const e = Math.pow(t, 1.7);
      f.model.rotation.x = f.startRotX - e * 1.48;
      if (t >= 1) falls.splice(i, 1);
    }
  }

  // -------------------------------------------------------------------------
  // First-person firefight
  // -------------------------------------------------------------------------
  function activeVM() {
    if (!fps) return null;
    return viewmodels.get(fps.weaponType) || null;
  }
  function hideAllViewmodels() {
    for (const vm of viewmodels.values()) {
      vm.group.visible = false;
      vm.flash.visible = false;
      vm.muzzleLight.intensity = 0;
    }
  }
  function playShot(def) {
    if (!def) return;
    if (def.key === 'q') ctx.audio.sfx.sniper?.();
    else ctx.audio.sfx.gunshot?.();
  }
  function fireWeaponFx(mode) {
    if (!fps) return;
    const def = fps.weapon;
    const vm = activeVM();
    fps.recoil = 1;
    fps.flashUntil = performance.now() + 75;
    if (vm) {
      vm.flash.material.rotation = Math.random() * Math.PI * 2;
      vm.flash.scale.setScalar(def.flashScale * (0.9 + Math.random() * 0.4));
      vm.flash.visible = true;
      vm.muzzleLight.intensity = mode === 'ai' ? def.flashLight * 1.15 : def.flashLight;
    }
  }
  function beginCapture(move, mode) {
    if (!mounted || !active || ended || fps || viewMode !== 'overview') return;
    const shooterRoot = pieceRoots.get(move.from);
    const capturedSquare = getCaptureSquare(move);
    const victimRoot = pieceRoots.get(capturedSquare);

    // Safety net: if a mesh is missing, still resolve the capture cleanly.
    if (!shooterRoot || !victimRoot) {
      console.warn('Execution Chess capture meshes missing, resolving without FPS', move);
      busy = true;
      selectedSquare = null;
      legalTargets = [];
      world.clearHighlights();
      let result = null;
      try { result = chess.move(movePayload(move)); } catch (err) { console.error('Capture failed', err); }
      if (!result) { busy = false; return; }
      lastMove = { from: result.from, to: result.to };
      const total = applyMoveMeshes(result, { capturedSquare });
      updateHud();
      later(() => afterMove(), total + 140);
      return;
    }

    busy = true;
    selectedSquare = null;
    legalTargets = [];
    world.clearHighlights();
    setTurn(mode === 'ai' ? 'ROOK IS AIMING' : 'CAPTURE — AIM AND FIRE', mode === 'ai');
    setHint(mode === 'ai' ? 'The Executioner has a clear shot at your soldier.' : 'Take aim. Shoot the enemy soldier to take the square.');

    // Face each other, then move the camera into the shooter's eyes.
    const sPos = shooterRoot.position;
    const vPos = victimRoot.position;
    setGait(shooterRoot, false);
    setGait(victimRoot, false);
    setAim(shooterRoot, true);
    setAim(victimRoot, true);
    shooterRoot.rotation.y = Math.atan2(vPos.x - sPos.x, vPos.z - sPos.z);
    victimRoot.rotation.y = Math.atan2(sPos.x - vPos.x, sPos.z - vPos.z);
    shooterRoot.updateMatrixWorld(true);
    victimRoot.updateMatrixWorld(true);

    const sScale = shooterRoot.userData.scale;
    const vScale = victimRoot.userData.scale;
    const shooterEye = shooterRoot.userData.pieceType === 'n' ? 1.28 : 1.04;
    const victimAimY = victimRoot.userData.pieceType === 'n' ? 1.05 : 0.82;
    const victimAimZ = victimRoot.userData.pieceType === 'n' ? 0.16 : 0.02;
    const eyePos = new THREE.Vector3(0, shooterEye * sScale, 0.14 * sScale).applyMatrix4(shooterRoot.matrixWorld);
    const aimPoint = new THREE.Vector3(0, victimAimY * vScale, victimAimZ * vScale).applyMatrix4(victimRoot.matrixWorld);
    const baseQuat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eyePos, aimPoint, UP));
    const def = WEAPON_DEFS[move.piece] || WEAPON_DEFS.p;
    const rect = canvas.getBoundingClientRect();
    const cx = Math.max(1, rect.width) / 2;
    const cy = Math.max(1, rect.height) / 2;

    shooterRoot.visible = false;
    shooterRoot.userData.inFps = true;
    setAim(shooterRoot, false);
    setGait(shooterRoot, false);
    victimRoot.userData.inFps = true;

    fps = {
      mode,
      phase: 'intro',
      move: {
        from: move.from,
        to: move.to,
        promotion: move.promotion || null,
        captured: move.captured || null,
        piece: move.piece,
        color: move.color,
        flags: move.flags || '',
        san: move.san || '',
      },
      from: move.from,
      to: move.to,
      capturedSquare,
      capturedType: victimRoot.userData.pieceType,
      targetName: PIECE_NAMES[victimRoot.userData.pieceType] || 'soldier',
      targetColor: victimRoot.userData.pieceColor,
      shooter: shooterRoot,
      victim: victimRoot,
      eyePos,
      aimPoint,
      baseQuat,
      yaw: 0,
      pitch: 0,
      recoil: 0,
      weaponType: def.key,
      weapon: def,
      shots: def.ammo,
      maxShots: def.ammo,
      nextShotAt: 0,
      flashUntil: 0,
      hit: false,
      resolving: false,
      finished: false,
      activeStart: 0,
      readyAt: 0,
      aiFireAt: 0,
      aiFired: false,
      autoFire: false,
      aimX: cx,
      aimY: cy,
      drag: null,
      finishAt: 0,
    };
    viewMode = 'fps';
    rootEl.classList.add('fps-on');
    rootEl.classList.toggle('crimson-mode', mode === 'ai');
    rootEl.classList.remove('resolving', 'hit');
    reticle.classList.remove('hitmarker', 'miss');
    damageEl.classList.remove('show');
    setReticle(cx, cy);
    timerEl.style.transform = 'scaleX(1)';

    setKicker(mode === 'ai'
      ? `INCOMING FIRE · ${def.name.toUpperCase()}`
      : `CAPTURE IN PROGRESS · ${def.name.toUpperCase()}`);
    setFpsTitle(mode === 'ai'
      ? `YOUR ${fps.targetName.toUpperCase()} IS TARGETED`
      : `TARGET: ${SIDE_NAMES[fps.targetColor]} ${fps.targetName.toUpperCase()}`);
    setPrompt(mode === 'ai' ? 'BRACE FOR IMPACT' : IS_TOUCH ? PROMPT_TOUCH : PROMPT_MOUSE);
    setSideLabel(mode === 'ai' ? 'HOLD YOUR POSITION' : def.tagline || 'NO SCOPE · NO MERCY');
    el(stage, 'ec-ammo-label').textContent = mode === 'ai' ? 'HOSTILE FIRE' : `${def.name.toUpperCase()} · AMMO`;
    updateAmmoPips();
    showToast(mode === 'ai' ? 'ROOK OPENS FIRE' : 'TAKE THE SHOT', mode === 'ai' ? 'crimson' : 'gold', 1100);

    hideAllViewmodels();
    const vm = viewmodels.get(def.key);
    if (vm) {
      vm.group.visible = true;
      vm.flash.visible = false;
      vm.muzzleLight.intensity = 0;
    }

    cameraAnim = {
      fromPos: world.camera.position.clone(),
      fromQuat: world.camera.quaternion.clone(),
      fromFov: world.camera.fov,
      toPos: eyePos.clone(),
      toQuat: baseQuat.clone(),
      toFov: def.fov,
      start: performance.now(),
      duration: mode === 'player' ? CAM_FPS_MS : 620,
      onComplete: onFpsIntroDone,
    };
  }

  function onFpsIntroDone() {
    if (!mounted || !fps || viewMode !== 'fps') return;
    const now = performance.now();
    fps.phase = 'active';
    fps.activeStart = now;
    fps.readyAt = now + 220;
    const def = fps.weapon;
    const rect = canvas.getBoundingClientRect();
    const cx = Math.max(1, rect.width) / 2;
    const cy = Math.max(1, rect.height) / 2;
    fps.aimX = cx;
    fps.aimY = cy;
    setReticle(cx, cy);
    if (fps.mode === 'player') {
      setPrompt(IS_TOUCH ? PROMPT_TOUCH : PROMPT_MOUSE);
    } else {
      fps.aiFireAt = now + 920;
      setPrompt('BRACE FOR IMPACT');
    }
    updateAmmoPips();
    void def;
  }

  function updateFpsCamera(now, time) {
    if (!fps) return;
    const f = fps;
    const def = f.weapon;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const t = f.activeStart ? (now - f.activeStart) / 1000 : 0;
    let yaw = f.yaw;
    let pitch = f.pitch;
    if (f.mode === 'player') {
      const nx = (f.aimX / w) * 2 - 1;
      const ny = -((f.aimY / h) * 2 - 1);
      yaw += -nx * 0.085 * def.aimScale;
      pitch += ny * 0.06 * def.aimScale;
    } else {
      const calm = f.aiFired ? 0.25 : 1;
      yaw += Math.sin(t * 1.25 + 0.4) * 0.013 * calm;
      pitch += Math.sin(t * 1.8) * 0.008 * calm;
    }
    const swayYaw = Math.sin(time * 0.85) * 0.0024;
    const swayPitch = Math.sin(time * 1.35 + 0.7) * 0.002;
    const rec = f.recoil * def.recoil;
    tmpEuler.set(pitch + rec * 0.045 + swayPitch, yaw + swayYaw, Math.sin(time * 0.65) * 0.0022, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    world.camera.quaternion.copy(f.baseQuat).multiply(tmpQuat);
    const sh = def.shake * f.recoil;
    tmpVec.set(
      Math.sin(time * 0.8) * 0.006 + (Math.random() - 0.5) * sh,
      Math.sin(time * 1.1) * 0.004 + (Math.random() - 0.5) * sh,
      0,
    ).applyQuaternion(f.baseQuat);
    world.camera.position.copy(f.eyePos).add(tmpVec);
    const targetFov = def.fov;
    if (Math.abs(world.camera.fov - targetFov) > 0.05) {
      world.camera.fov += (targetFov - world.camera.fov) * 0.22;
      world.camera.updateProjectionMatrix();
    }
  }

  function firePlayerShot(aimX, aimY) {
    if (!fps || fps.mode !== 'player' || fps.phase !== 'active' || fps.hit || fps.resolving) return;
    const now = performance.now();
    if (now < fps.readyAt) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    fps.aimX = clamp(Number.isFinite(aimX) ? aimX : fps.aimX, 8, w - 8);
    fps.aimY = clamp(Number.isFinite(aimY) ? aimY : fps.aimY, 8, h - 8);
    setReticle(fps.aimX, fps.aimY);
    if (fps.shots <= 0) {
      forceFinish('OUT OF AMMO — CAPTURE FORCED', 'gold');
      return;
    }
    if (now < fps.nextShotAt) return;
    const def = fps.weapon;
    fps.nextShotAt = now + def.cooldown;

    updateFpsCamera(now, now / 1000);
    world.camera.updateMatrixWorld(true);
    world.scene.updateMatrixWorld(true);
    const ndc = new THREE.Vector2((fps.aimX / w) * 2 - 1, -((fps.aimY / h) * 2 - 1));
    raycaster.setFromCamera(ndc, world.camera);
    const hits = raycaster.intersectObject(fps.victim, true);

    // Generous screen-space assist: a shot close to the target counts.
    let assist = false;
    tmpVec.copy(fps.aimPoint).project(world.camera);
    const sx = (tmpVec.x * 0.5 + 0.5) * w;
    const sy = (-tmpVec.y * 0.5 + 0.5) * h;
    const radius = def.hitRadius * Math.min(w, h) * 1.15 * (IS_TOUCH ? 1.3 : 1);
    if (tmpVec.z < 1 && Math.hypot(sx - fps.aimX, sy - fps.aimY) <= radius) assist = true;

    fps.shots--;
    stats.shots++;
    updateAmmoPips();
    playShot(def);
    fireWeaponFx('player');
    if (hits.length || assist) {
      const point = hits.length
        ? hits[0].point.clone()
        : raycaster.ray.at(world.camera.position.distanceTo(fps.aimPoint), new THREE.Vector3());
      spawnBurst(point, fps.targetColor, def);
      onFpsHit(point, 'player');
    } else {
      const endpoint = raycaster.ray.at(15, new THREE.Vector3()).clone();
      spawnBurst(endpoint, 'w', null);
      onFpsMiss();
    }
  }

  function fireAIShot() {
    if (!fps || fps.mode !== 'ai' || fps.aiFired || fps.hit || fps.resolving) return;
    fps.aiFired = true;
    const now = performance.now();
    const def = fps.weapon;
    updateFpsCamera(now, now / 1000);
    world.camera.updateMatrixWorld(true);
    playShot(def);
    fireWeaponFx('ai');
    const point = fps.aimPoint.clone();
    spawnBurst(point, fps.targetColor, def);
    onFpsHit(point, 'ai');
  }

  function onFpsHit(point, mode) {
    if (!fps || fps.hit) return;
    fps.hit = true;
    fps.resolving = true;
    fps.phase = 'resolving';
    rootEl.classList.add('resolving');
    const now = performance.now();
    if (mode === 'player') {
      stats.hits++;
      stats.kills++;
    } else {
      stats.losses++;
    }
    ctx.audio.sfx.hit?.();
    if (fps.weapon.explosion) ctx.audio.sfx.gunshot?.();
    startVictimFall(fps.victim);
    showHitmarker();
    if (mode === 'player') {
      showToast(`${fps.targetName.toUpperCase()} ${fps.weapon.killWord || 'DOWN'}`, 'gold', 1100);
      setPrompt('TARGET NEUTRALISED');
      setSideLabel('SHOT CONFIRMED');
    } else {
      showToast(`YOUR ${fps.targetName.toUpperCase()} IS DOWN`, 'crimson', 1200);
      setPrompt('YOU HAVE BEEN HIT');
      setSideLabel('SOLDIER DOWN');
      damageEl.classList.add('show');
      rootEl.classList.remove('hit');
      void rootEl.offsetWidth;
      rootEl.classList.add('hit');
    }
    fps.finishAt = now + 980;
    void point;
  }

  function onFpsMiss() {
    if (!fps) return;
    reticle.classList.remove('miss');
    void reticle.offsetWidth;
    reticle.classList.add('miss');
    window.setTimeout(() => reticle.classList.remove('miss'), 190);
    if (fps.shots <= 0) {
      forceFinish('OUT OF AMMO — CAPTURE FORCED', 'gold');
      return;
    }
    setPrompt(IS_TOUCH ? 'MISS · TAP TO FIRE AGAIN' : 'MISS · CLICK TO FIRE AGAIN');
    window.setTimeout(() => {
      if (fps && fps.phase === 'active' && !fps.hit && !fps.resolving) {
        setPrompt(IS_TOUCH ? PROMPT_TOUCH : PROMPT_MOUSE);
      }
    }, 850);
  }

  function forceFinish(text, kind = 'gold') {
    if (!fps || fps.resolving || fps.hit) return;
    fps.resolving = true;
    fps.phase = 'resolving';
    rootEl.classList.add('resolving');
    if (fps.mode === 'ai') startVictimFall(fps.victim);
    showToast(text, kind, 1100);
    setPrompt('CAPTURE RESOLVED');
    ctx.audio.sfx.dry?.();
    fps.finishAt = performance.now() + 820;
  }

  function updateFpsState(now, dt) {
    if (fps) fps.recoil = Math.max(0, fps.recoil - dt * 4.6);
    if (!fps || viewMode !== 'fps') return;
    if (fps.phase === 'active') {
      const limitMs = (fps.mode === 'player' ? fps.weapon.timeLimit : 2.9) * 1000;
      const remain = clamp(1 - (now - fps.activeStart) / limitMs, 0, 1);
      timerEl.style.transform = `scaleX(${remain})`;
      if (fps.mode === 'player') {
        if (remain <= 0) forceFinish('TIME UP — CAPTURE FORCED', 'gold');
        else if (fps.autoFire && !fps.resolving && !fps.hit && now >= fps.nextShotAt && now >= fps.readyAt) {
          firePlayerShot(fps.aimX, fps.aimY);
        }
      } else if (!fps.aiFired && now >= fps.aiFireAt) {
        fireAIShot();
      } else if (!fps.resolving && remain <= 0) {
        forceFinish('HIT BY CRIMSON', 'crimson');
      }
    }
    if (fps && fps.finishAt && now >= fps.finishAt) finishCapture();
  }

  function finishCapture() {
    if (!fps || fps.finished) return;
    fps.finished = true;
    const f = fps;
    fps = null;
    viewMode = 'return';
    rootEl.classList.remove('fps-on', 'crimson-mode', 'resolving');
    damageEl.classList.remove('show');
    hideAllViewmodels();

    let result = null;
    try {
      result = chess.move({ from: f.from, to: f.to, promotion: f.promotion || 'q' });
    } catch (err) {
      console.error('Execution Chess capture commit failed', err);
    }
    if (!result) {
      // Should never happen, but never leave the room stuck.
      applyOverviewCamera();
      viewMode = 'overview';
      afterMove();
      return;
    }
    lastMove = { from: result.from, to: result.to };
    const moveTotal = applyMoveMeshes(result, { capturedSquare: f.capturedSquare, run: true });
    updateHud();
    setTurn(result.color === 'w' ? 'CAPTURE COMPLETE' : 'ROOK FIRES', result.color === 'b');
    setHint(result.captured ? 'Capture complete. The square is taken.' : 'The shot is resolved.');

    const pose = getOverviewPose();
    cameraAnim = {
      fromPos: world.camera.position.clone(),
      fromQuat: world.camera.quaternion.clone(),
      fromFov: world.camera.fov,
      toPos: pose.pos.clone(),
      toQuat: pose.quat.clone(),
      toFov: 36,
      start: performance.now(),
      duration: CAM_BACK_MS,
      onComplete: () => {
        if (viewMode === 'return') viewMode = 'overview';
      },
    };
    later(() => {
      if (cameraAnim) {
        cameraAnim = null;
        applyOverviewCamera();
      }
      if (viewMode === 'return') viewMode = 'overview';
      afterMove();
    }, Math.max(CAM_BACK_MS, moveTotal) + 150);
  }

  // -------------------------------------------------------------------------
  // Turn flow and match result
  // -------------------------------------------------------------------------
  function commitMove(move) {
    if (!mounted || !active || ended) return;
    busy = true;
    selectedSquare = null;
    legalTargets = [];
    world.clearHighlights();
    let result = null;
    try {
      result = chess.move(movePayload(move));
    } catch (err) {
      console.error('Execution Chess move failed', err);
      busy = false;
      return;
    }
    lastMove = { from: result.from, to: result.to };
    const total = applyMoveMeshes(result, {});
    ctx.audio.sfx.click?.();
    if (result.captured) ctx.audio.sfx.chip?.();
    if (chess.inCheck()) ctx.audio.sfx.card?.();
    updateHud();
    setTurn(result.color === 'w' ? 'ROOK MOVES' : 'YOUR MOVE', result.color === 'w');
    later(() => afterMove(), total + 140);
  }

  function finish(won) {
    if (!mounted) return;
    ended = true;
    active = false;
    busy = true;
    fps = null;
    cameraAnim = null;
    clearTimers();
    rootEl.classList.remove('fps-on', 'crimson-mode', 'resolving');
    hideAllViewmodels();
    if (won) {
      ctx.audio.sfx.win?.();
      ctx.record(gameId, true, PAYOUT);
      result(stage, ui, {
        gameId,
        won: true,
        heading: 'CHECKMATE — ROOK FALLS',
        payout: PAYOUT,
        text: `You shot through the Executioner's army and trapped his king. ${ui.gambler.loseLine}`,
        onAgain: () => start(),
      });
    } else {
      ctx.audio.sfx.lose?.();
      ctx.audio.sfx.cut?.();
      const c = eliminationConsequence();
      ctx.record(gameId, false, 0);
      result(stage, ui, {
        gameId,
        won: false,
        eliminated: true,
        heading: 'CHECKMATE — THE BOARD GOES DARK',
        text: `Rook's pieces close around your king. ${ui.gambler.winLine}`,
        consequence: c,
        onAgain: () => start(),
      });
    }
  }

  function finishDraw() {
    if (!mounted) return;
    ended = true;
    active = false;
    busy = true;
    fps = null;
    cameraAnim = null;
    clearTimers();
    rootEl.classList.remove('fps-on', 'crimson-mode', 'resolving');
    hideAllViewmodels();
    ctx.audio.sfx.card?.();
    ctx.record(gameId, true, 20);
    result(stage, ui, {
      gameId,
      won: true,
      heading: 'DRAW ON THE BOARD',
      payout: 20,
      text: 'Neither side can force the kill. Rook tips his king. The house pays a small draw fee.',
      onAgain: () => start(),
    });
  }

  function afterMove() {
    if (!mounted || ended) return;
    busy = false;
    updateHud();
    refreshHighlights();
    if (chess.isCheckmate()) {
      finish(chess.turn() === 'b');
      return;
    }
    if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
      finishDraw();
      return;
    }
    if (chess.turn() === 'b') {
      busy = true;
      clearSelection();
      setTurn(chess.inCheck() ? 'ROOK IN CHECK' : 'ROOK IS PLANNING', true);
      setHint(chess.inCheck() ? 'CHECK! The Executioner looks for an escape…' : 'The Executioner is planning a move…');
      later(() => {
        if (!mounted || !active || ended || viewMode !== 'overview') return;
        const cfg = AI_LEVEL[diff] || AI_LEVEL.experienced;
        let choice = null;
        try {
          choice = chooseAIMove(chess, cfg.depth, cfg.level);
        } catch (err) {
          console.error('Execution Chess AI search failed', err);
        }
        const moves = chess.moves({ verbose: true });
        if (!moves.length) { busy = false; afterMove(); return; }
        if (!choice) {
          const m0 = moves[0];
          choice = { from: m0.from, to: m0.to, promotion: m0.promotion };
        }
        const v = moves.find((m) => m.from === choice.from && m.to === choice.to && (m.promotion || null) === (choice.promotion || null))
          || moves.find((m) => m.from === choice.from && m.to === choice.to);
        if (!v) { busy = false; afterMove(); return; }
        if (isCaptureMove(v)) {
          const capSq = getCaptureSquare(v);
          const victim = pieceRoots.get(capSq);
          setTurn('ROOK IS AIMING', true);
          setHint(victim ? `The Executioner aims at your ${PIECE_NAMES[victim.userData.pieceType].toLowerCase()}…` : 'The Executioner takes aim…');
          later(() => {
            if (mounted && active && !ended && !fps && viewMode === 'overview') beginCapture(v, 'ai');
          }, 420);
        } else {
          setTurn('ROOK MOVES', true);
          setHint('The Executioner advances.');
          commitMove(v);
        }
      }, 280);
    } else {
      setTurn(chess.inCheck() ? 'CHECK — DEFEND' : 'YOUR MOVE');
      setHint(chess.inCheck() ? 'Your king is under attack. Move, block or capture the attacker.' : DEFAULT_HINT);
    }
  }

  function onSquare(square) {
    if (!active || ended || busy || viewMode !== 'overview' || chess.turn() !== 'w') return;
    if (!overlay.classList.contains('hidden')) return;
    const piece = chess.get(square);
    if (selectedSquare && legalTargets.some((t) => t.square === square)) {
      const target = legalTargets.find((t) => t.square === square);
      if (target.capture) beginCapture(target.move, 'player');
      else commitMove(target.move);
      return;
    }
    if (piece && piece.color === 'w') {
      selectedSquare = square;
      legalTargets = buildTargets(square);
      ctx.audio.sfx.click?.();
      refreshHighlights();
      updateHintForSelection();
    } else {
      selectedSquare = null;
      legalTargets = [];
      refreshHighlights();
      setHint(DEFAULT_HINT);
    }
  }

  function start(fen = null) {
    generation++;
    clearTimers();
    active = false;
    ended = false;
    busy = true;
    selectedSquare = null;
    legalTargets = [];
    lastMove = null;
    fps = null;
    cameraAnim = null;
    viewMode = 'overview';
    rootEl.classList.remove('fps-on', 'crimson-mode', 'resolving', 'hit');
    damageEl.classList.remove('show');
    reticle.classList.remove('hitmarker', 'miss');
    hideAllViewmodels();
    clearDynamics();
    stats = { shots: 0, hits: 0, kills: 0, losses: 0 };
    chess = new Chess();
    if (fen) {
      try { chess.load(fen); } catch { chess = new Chess(); }
    }
    spawnPieces();
    world.setHighlights({});
    applyOverviewCamera();
    ui.hideOverlay();
    active = true;
    ended = false;
    busy = false;
    updateHud();
    afterMove();
  }

  // -------------------------------------------------------------------------
  // Camera and animation loop
  // -------------------------------------------------------------------------
  function updateCameraAnim(now) {
    if (!cameraAnim) return;
    const a = cameraAnim;
    const t = clamp((now - a.start) / Math.max(1, a.duration), 0, 1);
    const e = easeOutCubic(t);
    world.camera.position.lerpVectors(a.fromPos, a.toPos, e);
    world.camera.quaternion.slerpQuaternions(a.fromQuat, a.toQuat, e);
    world.camera.fov = THREE.MathUtils.lerp(a.fromFov, a.toFov, e);
    world.camera.updateProjectionMatrix();
    world.camera.updateMatrixWorld(true);
    if (t >= 1) {
      cameraAnim = null;
      a.onComplete?.();
    }
  }

  function updateViewmodel(time) {
    const vm = activeVM();
    if (!vm) return;
    const activeVm = fps && viewMode === 'fps' && fps.phase !== 'intro';
    const narrow = world.camera.aspect < 0.85;
    const basePos = narrow ? vm.mobilePos : vm.basePos;
    const baseRot = narrow ? vm.mobileRot : vm.baseRot;
    if (activeVm) {
      const def = fps.weapon;
      const rec = fps.recoil * Math.min(1.4, def.recoil);
      const sx = Math.sin(time * 1.2) * 0.006;
      const sy = Math.cos(time * 1.7) * 0.005;
      vm.group.position.set(basePos.x + sx, basePos.y + sy + rec * 0.018, basePos.z + rec * 0.1);
      vm.group.rotation.set(baseRot.x + rec * 0.09 + sy * 0.3, baseRot.y + sx * 0.5, baseRot.z + Math.sin(time * 0.8) * 0.012);
      if (vm.flash.visible && performance.now() > fps.flashUntil) {
        vm.flash.visible = false;
        vm.muzzleLight.intensity = 0;
      }
    } else {
      vm.group.position.copy(basePos);
      vm.group.rotation.copy(baseRot);
      vm.flash.visible = false;
      vm.muzzleLight.intensity = 0;
    }
  }

  function frame(now) {
    if (!mounted) return;
    raf = requestAnimationFrame(frame);
    const rawDt = Math.max(0, (now - lastFrame) / 1000);
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastFrame = now;
    const time = now / 1000;

    updateCameraAnim(now);
    if (viewMode === 'fps' && fps && fps.phase !== 'intro') updateFpsCamera(now, time);
    updateFpsState(now, dt);
    updateMoveAnims(now);
    updateFalls(now);
    updateParticles(dt);
    for (const piece of world.pieces) {
      if (piece.visible) posePiece(piece, time, dt);
    }
    updateViewmodel(time);
    world.autoTune(rawDt);
    world.update(time, dt);
    world.render();
  }

  // -------------------------------------------------------------------------
  // Input
  // -------------------------------------------------------------------------
  function onCanvasClick(e) {
    if (viewMode !== 'overview' || !active || ended || busy) return;
    if (!overlay.classList.contains('hidden')) return;
    if (chess.turn() !== 'w') return;
    const pick = pickAt(e.clientX, e.clientY);
    if (!pick) {
      clearSelection();
      setHint(DEFAULT_HINT);
      return;
    }
    onSquare(pick.square);
  }

  function onCanvasPointerDown(e) {
    if (viewMode !== 'fps' || !fps || fps.mode !== 'player') return;
    if (fps.phase !== 'active' || fps.hit || fps.resolving) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const x = clamp(e.clientX - rect.left, 8, w - 8);
    const y = clamp(e.clientY - rect.top, 8, h - 8);
    if (e.pointerType === 'touch') {
      e.preventDefault();
      fps.aimX = x;
      fps.aimY = y;
      setReticle(x, y);
      fps.drag = { id: e.pointerId, startX: x, startY: y, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (e.button === 0) {
      fps.aimX = x;
      fps.aimY = y;
      setReticle(x, y);
      firePlayerShot(x, y);
    }
  }

  function onCanvasPointerMove(e) {
    if (viewMode !== 'fps' || !fps) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    if (e.pointerType === 'touch') {
      const drag = fps.drag;
      if (!drag || drag.id !== e.pointerId) return;
      e.preventDefault();
      const x = clamp(e.clientX - rect.left, 8, w - 8);
      const y = clamp(e.clientY - rect.top, 8, h - 8);
      const dx = x - drag.startX;
      const dy = y - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 10) drag.moved = true;
      if (drag.moved) {
        drag.startX = x;
        drag.startY = y;
        fps.aimX = clamp(fps.aimX + dx, 8, w - 8);
        fps.aimY = clamp(fps.aimY + dy, 8, h - 8);
        setReticle(fps.aimX, fps.aimY);
      }
      return;
    }
    if (fps.mode !== 'player') return;
    fps.aimX = clamp(e.clientX - rect.left, 8, w - 8);
    fps.aimY = clamp(e.clientY - rect.top, 8, h - 8);
    setReticle(fps.aimX, fps.aimY);
  }

  function onCanvasPointerUp(e) {
    if (!fps || !fps.drag || fps.drag.id !== e.pointerId) return;
    const drag = fps.drag;
    fps.drag = null;
    if (e.type === 'pointercancel') return;
    if (viewMode !== 'fps' || fps.mode !== 'player' || fps.phase !== 'active' || fps.hit || fps.resolving) return;
    if (drag.moved) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const x = clamp(e.clientX - rect.left, 8, w - 8);
    const y = clamp(e.clientY - rect.top, 8, h - 8);
    fps.aimX = x;
    fps.aimY = y;
    setReticle(x, y);
    firePlayerShot(x, y);
  }

  function onFireButton(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!fps || fps.mode !== 'player' || viewMode !== 'fps') return;
    firePlayerShot(fps.aimX, fps.aimY);
  }

  function onKeyDown(e) {
    if (viewMode !== 'fps' || !fps || fps.mode !== 'player') return;
    if (e.code === 'KeyF' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      firePlayerShot(fps.aimX, fps.aimY);
    }
  }

  function onResize() {
    world.resize();
    if (viewMode === 'overview' && !cameraAnim) applyOverviewCamera();
  }

  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  fireBtn.addEventListener('pointerdown', onFireButton);
  newBtn.addEventListener('click', () => {
    ctx.audio.sfx.click?.();
    ui.hideOverlay();
    start();
  });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize);

  function showIntro() {
    active = false;
    ended = true;
    busy = true;
    viewMode = 'intro';
    rootEl.classList.remove('fps-on', 'crimson-mode', 'resolving', 'hit');
    setTurn('WAITING FOR ORDERS');
    intro(stage, ui, {
      gameId,
      text: 'First-person shooter chess against the Executioner. Move your soldiers like standard chess. Every capture drops the view into a firefight: aim at the enemy soldier, fire and take the square. Checkmate ends the match.',
      rules: '<b>Win match:</b> +$250 · <b>Draw:</b> +$20 · <b>Checkmate loss:</b> fictional elimination',
      diffs: DIFFS,
      initialDiff: diff,
      onDiff: (d) => { diff = d; },
      onStart: () => start(),
      startLabel: 'START MATCH',
    });
    const close = el(stage, 'x-close');
    if (close) close.onclick = () => ctx.exit();
  }

  // Debug hooks for automated checks (read-only state plus test helpers).
  const debug = {
    get chess() { return chess; },
    get mode() { return viewMode; },
    get busy() { return busy; },
    get fps() { return fps; },
    get selected() { return selectedSquare; },
    get targets() { return legalTargets; },
    get pieceCount() { return pieceRoots.size; },
    get stats() { return { ...stats }; },
    get gameOver() { return ended; },
    start() { start(); },
    loadFen(fen) { start(fen); },
    debugMove(from, to, promotion = 'q') {
      if (viewMode !== 'overview' || busy || ended) return false;
      const moves = chess.moves({ verbose: true });
      const v = moves.find((m) => m.from === from && m.to === to && (m.promotion || null) === (promotion || null))
        || moves.find((m) => m.from === from && m.to === to);
      if (!v) return false;
      selectedSquare = null;
      legalTargets = [];
      world.clearHighlights();
      if (isCaptureMove(v)) beginCapture(v, chess.turn() === 'w' ? 'player' : 'ai');
      else commitMove(v);
      return true;
    },
    squareToScreen(square) {
      const w = squareToWorld(square);
      const v = new THREE.Vector3(w.x, 0.45, w.z).project(world.camera);
      const rect = canvas.getBoundingClientRect();
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
      };
    },
    targetToScreen() {
      if (!fps) return null;
      const rect = canvas.getBoundingClientRect();
      tmpVec.copy(fps.aimPoint).project(world.camera);
      return {
        x: rect.left + (tmpVec.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-tmpVec.y * 0.5 + 0.5) * rect.height,
      };
    },
    aimAtTarget() {
      if (!fps) return;
      const rect = canvas.getBoundingClientRect();
      tmpVec.copy(fps.aimPoint).project(world.camera);
      fps.aimX = (tmpVec.x * 0.5 + 0.5) * rect.width;
      fps.aimY = (-tmpVec.y * 0.5 + 0.5) * rect.height;
      setReticle(fps.aimX, fps.aimY);
    },
    fire() { if (fps) firePlayerShot(fps.aimX, fps.aimY); },
  };
  window.__ec = debug;

  start();
  showIntro();
  lastFrame = performance.now();
  raf = requestAnimationFrame(frame);

  return () => {
    mounted = false;
    active = false;
    generation++;
    clearTimers();
    window.clearTimeout(toastTimer);
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', onResize);
    canvas.removeEventListener('click', onCanvasClick);
    canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    canvas.removeEventListener('pointermove', onCanvasPointerMove);
    canvas.removeEventListener('pointerup', onCanvasPointerUp);
    canvas.removeEventListener('pointercancel', onCanvasPointerUp);
    fireBtn.removeEventListener('pointerdown', onFireButton);
    if (window.__ec === debug) delete window.__ec;
    try {
      world.renderer.dispose();
      world.renderer.forceContextLoss?.();
    } catch { /* ignore */ }
  };
}
