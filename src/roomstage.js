// Builds the live 3D showcase for every game room: unique set, sign, lighting, props and animated model.
import * as THREE from 'three';
import { getSave } from './state.js';
import { themeFor } from './roomthemes.js';
import { createKit } from './roomprops.js';
import { buildRoomModel } from './roommodels.js';
import { buildRoomOpponent, updateRoomOpponent, buildViewArms } from './hubworld.js';
import { canvasLocal } from './orientation.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const rgba = (n, a) => `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
const COIN_COLORS = { classic: 0xe2b455, obsidian: 0x596070, crimson: 0xc0202e, royal: 0xffdc55, neon: 0x38f09a };

function roomPattern(kind) {
  switch (kind) {
    case 'wood': return 'repeating-linear-gradient(90deg, rgba(0,0,0,0.16) 0 2px, transparent 2px 54px)';
    case 'tiles': return 'repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0 22px, transparent 22px 44px)';
    case 'metal': return 'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 30px)';
    case 'grid': case 'blueprint': return 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)';
    case 'glass': return 'linear-gradient(135deg, rgba(120,210,255,0.05) 0 2px, transparent 2px 26px)';
    case 'sand': return 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)';
    case 'velvet': return 'repeating-radial-gradient(circle at 50% 0%, rgba(255,255,255,0.022) 0 2px, transparent 2px 12px)';
    default: return 'none';
  }
}

function buildSet(scene, theme, H) {
  const accent = theme.accent;
  // Floor
  const fTex = H.floorTex();
  fTex.wrapS = fTex.wrapT = THREE.RepeatWrapping;
  fTex.repeat.set(4, 3);
  fTex.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 20), new THREE.MeshStandardMaterial({ map: fTex, roughness: theme.kind === 'metal' || theme.kind === 'glass' ? 0.38 : 0.82, metalness: theme.kind === 'metal' ? 0.32 : 0.06 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  scene.add(floor);
  // Back wall with vertical ribbing and accent strips
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(28, 11), new THREE.MeshStandardMaterial({ color: theme.wall, roughness: 0.9 }));
  wall.position.set(0, 5.0, -4.3);
  scene.add(wall);
  for (const x of [-4.6, -2.5, 2.5, 4.6]) {
    H.box(scene, 0.07, 3.6, 0.08, accent, x, 2.0, -4.2, { emissive: accent, emissiveIntensity: 0.55, roughness: 0.45 });
    H.box(scene, 0.3, 4.4, 0.28, theme.wall2, x + (x < 0 ? -0.22 : 0.22), 2.15, -4.15, { roughness: 0.8 });
  }
  // Neon halo behind the model
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.045, 8, 52), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.5, roughness: 0.4, metalness: 0.4 }));
  halo.position.set(0, 1.38, -4.08);
  scene.add(halo);
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.018, 6, 48), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, fog: false }));
  halo2.position.set(0, 1.38, -4.06);
  scene.add(halo2);
  // Room name sign
  const signTex = H.signTex(theme.name, theme.tag, H.accentCss, 'rgba(6,4,4,0.94)');
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.0), new THREE.MeshBasicMaterial({ map: signTex, transparent: true, fog: false }));
  sign.position.set(0, 2.93, -4.04);
  scene.add(sign);
  // Model dais
  H.cyl(scene, 2.15, 2.3, 0.06, theme.wall2, 0, 0.03, 0, { seg: 44, roughness: 0.8 });
  H.torus(scene, 2.15, 0.035, accent, 0, 0.065, 0, { rx: Math.PI / 2, emissive: accent, emissiveIntensity: 0.85, metalness: 0.5, tseg: 48 });
  // Side columns
  for (const s of [-1, 1]) {
    H.cyl(scene, 0.17, 0.22, 3.7, theme.wall2, s * 4.9, 1.85, -2.9, { seg: 14, roughness: 0.7 });
    H.cyl(scene, 0.27, 0.27, 0.14, accent, s * 4.9, 3.74, -2.9, { emissive: accent, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.35 });
    H.box(scene, 0.16, 0.26, 0.16, theme.wall2, s * 4.9, 0.2, -2.9);
  }
  // Set-specific props
  const set = theme.set;
  if (set === 'club') {
    for (const s of [-1, 1]) {
      H.cyl(scene, 0.05, 0.07, 1.15, 0xd9a54c, s * 3.0, 0.58, 0.2, { seg: 12, metalness: 0.85, roughness: 0.32 });
      H.cyl(scene, 0.2, 0.24, 0.06, 0xd9a54c, s * 3.0, 0.03, 0.2, { seg: 16, metalness: 0.85, roughness: 0.32 });
      H.sphere(scene, 0.085, 0xffd27a, s * 3.0, 1.18, 0.2, { metalness: 0.85, roughness: 0.3, seg: 12 });
    }
    H.tube(scene, [[-3.0, 0.98, 0.2], [-1.5, 0.7, 0.28], [0, 0.64, 0.3], [1.5, 0.7, 0.28], [3.0, 0.98, 0.2]], 0.045, 0x8a1630, { roughness: 0.85 });
    for (let i = 0; i < 3; i++) H.box(scene, 0.3, 0.2, 0.24, 0x2a1a12, -3.5 + i * 0.05, 0.1 + i * 0.2, -1.3, { ry: 0.2, roughness: 0.8 });
  } else if (set === 'vault') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) H.box(scene, 0.55, 0.17, 0.28, 0xffd24a, s * (2.9 + (i % 2) * 0.12), 0.1 + Math.floor(i / 2) * 0.18, -0.9 + (i % 2) * 0.26, { metalness: 0.85, roughness: 0.3, ry: s * 0.2 });
      H.cyl(scene, 0.1, 0.12, 1.5, 0x2e2a22, s * 3.55, 0.75, -1.6, { seg: 12, roughness: 0.6 });
    }
  } else if (set === 'cellar') {
    for (const s of [-1, 1]) {
      H.cyl(scene, 0.32, 0.36, 0.74, 0x4a3018, s * 2.9, 0.38, -0.9, { seg: 18, roughness: 0.85 });
      H.torus(scene, 0.34, 0.035, 0x2a2a2c, s * 2.9, 0.2, -0.9, { rx: Math.PI / 2, metalness: 0.6, roughness: 0.4 });
      H.torus(scene, 0.34, 0.035, 0x2a2a2c, s * 2.9, 0.56, -0.9, { rx: Math.PI / 2, metalness: 0.6, roughness: 0.4 });
    }
  } else if (set === 'foundry') {
    for (const s of [-1, 1]) {
      H.cyl(scene, 0.16, 0.16, 1.7, 0x3a3f45, s * 3.15, 0.85, -1.4, { seg: 12, metalness: 0.75, roughness: 0.4 });
      H.box(scene, 0.7, 0.7, 0.7, 0x33261a, s * 2.9, 0.35, 0.1, { ry: s * 0.3, roughness: 0.85 });
      H.torus(scene, 0.34, 0.09, 0x5a5f66, s * 3.5, 1.55, -1.5, { metalness: 0.75, roughness: 0.4 });
    }
  } else if (set === 'range') {
    for (const s of [-1, 1]) {
      H.box(scene, 0.9, 0.5, 0.5, 0x5a5244, s * 2.95, 0.25, -0.3, { ry: s * 0.25, roughness: 0.95 });
      H.box(scene, 0.7, 0.36, 0.44, 0x4a4438, s * 2.85, 0.68, -0.35, { ry: -s * 0.15, roughness: 0.95 });
      H.box(scene, 0.5, 0.5, 0.08, 0x1c1a18, s * 3.45, 1.5, -2.4, { ry: -s * 0.3, roughness: 0.85 });
    }
  } else if (set === 'street') {
    for (const s of [-1, 1]) {
      H.box(scene, 0.14, 1.7, 0.14, 0x3a2a1a, s * 3.2, 0.85, 0.2, { roughness: 0.9 });
      H.box(scene, 0.5, 0.12, 0.14, 0x3a2a1a, s * 3.2, 1.35, 0.2, { roughness: 0.9 });
      H.box(scene, 0.65, 0.65, 0.65, 0x4a3420, s * 3.1, 0.33, -1.2, { ry: s * 0.35, roughness: 0.95 });
    }
  } else if (set === 'arena') {
    for (const s of [-1, 1]) {
      H.cyl(scene, 0.05, 0.06, 2.7, 0x6a5a44, s * 3.3, 1.35, -1.0, { seg: 10 });
      H.box(scene, 0.7, 0.5, 0.04, accent, s * 3.3, 2.35, -0.9, { roughness: 0.65, emissive: accent, emissiveIntensity: 0.18 });
      for (let i = 0; i < 3; i++) H.sphere(scene, 0.17, 0x1e161a, s * (2.4 + i * 0.3), 0.6 + (i % 2) * 0.18, -2.4 - (i % 3) * 0.2, { seg: 8, rings: 6, roughness: 0.95 });
    }
  } else if (set === 'void') {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      H.box(scene, 0.32 - i * 0.05, 0.32 - i * 0.05, 0.32 - i * 0.05, 0x2a4a6a, s * (2.9 + i * 0.35), 0.8 + i * 0.55 + (s > 0 ? 0.2 : 0), -0.8 - i * 0.3, { transparent: true, opacity: 0.55, emissive: accent, emissiveIntensity: 0.7, metalness: 0.4 });
    }
  } else if (set === 'lab') {
    for (const s of [-1, 1]) {
      H.box(scene, 0.7, 1.9, 0.8, 0x1e2838, s * 3.15, 0.95, -1.3, { roughness: 0.6, metalness: 0.3 });
      for (let i = 0; i < 5; i++) H.box(scene, 0.04, 0.08, 0.05, i % 2 ? accent : 0xff5a4a, s * 3.15, 0.5 + i * 0.28, -0.88, { emissive: i % 2 ? accent : 0xff5a4a, emissiveIntensity: 1.4 });
    }
  } else if (set === 'archive') {
    for (const s of [-1, 1]) {
      H.box(scene, 0.85, 2.0, 0.45, 0x241c14, s * 3.05, 1.0, -1.5, { roughness: 0.82 });
      for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) H.box(scene, 0.15, 0.28, 0.3, [0x6a5a9a, 0x4a7a8a, 0x9a7a4a, 0x8a4a5a][(i + r) % 4], s * 3.05 - 0.28 + i * 0.19, 0.35 + r * 0.45, -1.2, { roughness: 0.8 });
    }
  } else if (set === 'mint') {
    for (const s of [-1, 1]) {
      H.box(scene, 0.8, 1.8, 0.5, 0x2a2014, s * 3.1, 0.9, -1.5, { roughness: 0.8 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
        H.cyl(scene, 0.13, 0.13, 0.09, 0xffd24a, s * 3.1 - 0.22 + i * 0.22, 0.4 + r * 0.5, -1.22, { seg: 18, metalness: 0.9, roughness: 0.28 });
        H.cyl(scene, 0.13, 0.13, 0.09, 0xffd24a, s * 3.1 - 0.22 + i * 0.22, 0.5 + r * 0.5, -1.22, { seg: 18, metalness: 0.9, roughness: 0.28 });
      }
    }
  } else {
    for (const s of [-1, 1]) H.box(scene, 0.5, 2.2, 0.5, theme.wall2, s * 3.2, 1.1, -1.4, { roughness: 0.8 });
  }
  // Hanging lamps
  for (const s of [-1, 1]) {
    H.cyl(scene, 0.025, 0.025, 1.0, 0x2a2420, s * 3.2, 3.75, -1.0, { seg: 8 });
    H.cone(scene, 0.3, 0.26, 0x231c17, s * 3.2, 3.2, -1.0, { seg: 16, roughness: 0.6, metalness: 0.3 });
    H.sphere(scene, 0.085, 0xffe0b0, s * 3.2, 3.06, -1.0, { emissive: accent, emissiveIntensity: 2.0, roughness: 0.3, seg: 10 });
  }
  // Floating dust in the room's accent colour
  const count = 64;
  const pos = new Float32Array(count * 3);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) { pos[i * 3] = (rnd() - 0.5) * 11; pos[i * 3 + 1] = 0.2 + rnd() * 3.4; pos[i * 3 + 2] = -3 + rnd() * 4.5; }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(pg, new THREE.PointsMaterial({ color: accent, size: 0.05, transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(particles);
  return { particles, halo, halo2, sign };
}

function placeShowcase(stage, showcase) {
  const inner = stage.querySelector('.xroom-inner');
  if (inner) {
    const head = inner.querySelector('.xhead');
    if (head) head.insertAdjacentElement('afterend', showcase);
    else inner.prepend(showcase);
    return;
  }
  const house = stage.querySelector('.house-intro');
  if (house) { house.prepend(showcase); return; }
  const mg = stage.querySelector('.mg');
  if (mg) { mg.prepend(showcase); return; }
  stage.prepend(showcase);
}

function paintRoom(stage, gameId, theme) {
  const root = stage.querySelector('.xgame');
  const accent = hex(theme.accent);
  if (root) {
    root.dataset.room = gameId;
    root.style.setProperty('--room-accent', accent);
    root.style.setProperty('--room-accent-soft', rgba(theme.accent, 0.22));
    const bg = root.querySelector('.xroom-bg');
    if (bg) {
      bg.style.background = `radial-gradient(ellipse at 50% 0%, ${rgba(theme.accent, 0.28)}, transparent 58%), ${roomPattern(theme.kind)}, linear-gradient(165deg, ${hex(theme.wall)}, ${hex(theme.wall2)} 64%, #040303 100%)`;
      if (theme.kind === 'grid' || theme.kind === 'blueprint') bg.style.backgroundSize = 'auto, 34px 34px, 34px 34px, auto';
      if (theme.kind === 'sand') bg.style.backgroundSize = 'auto, 9px 9px, auto';
    }
  }
  stage.dataset.room = gameId;
  stage.style.setProperty('--room-accent', accent);
}

export function cleanupRoomStage(stage) {
  if (!stage) return;
  const fn = stage._roomStageCleanup;
  stage._roomStageCleanup = null;
  if (typeof fn === 'function') {
    try { fn(); } catch { /* ignore */ }
  }
}

export function attachRoomStage(stage, gameId) {
  if (!stage || !gameId) return () => {};
  if (gameId === 'executionchess' || gameId === 'sniper') return () => {};
  cleanupRoomStage(stage);
  const old = stage.querySelector(':scope > .r3d-stage, .xroom-inner > .r3d-stage');
  if (old) old.remove();
  const theme = themeFor(gameId);
  paintRoom(stage, gameId, theme);

  const showcase = document.createElement('div');
  showcase.className = 'r3d-stage';
  showcase.dataset.game = gameId;
  showcase.style.setProperty('--room-accent', hex(theme.accent));
  showcase.innerHTML = `
    <canvas aria-label="${theme.name} 3D room"></canvas>
    <div class="r3d-vignette"></div>
    <i class="r3d-corner tl"></i><i class="r3d-corner tr"></i>
    <div class="r3d-info"><span class="r3d-room">${theme.name}</span><span class="r3d-tag">${theme.tag}</span></div>
    <div class="r3d-hint">CLICK THE MODEL TO SPIN</div>`;
  placeShowcase(stage, showcase);
  const canvas = showcase.querySelector('canvas');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('Room showcase WebGL unavailable', err);
    showcase.remove();
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.wall2);
  scene.fog = new THREE.Fog(theme.wall2, 10, 26);
  const camera = new THREE.PerspectiveCamera(36, 4, 0.1, 70);
  camera.position.set(0, 2.05, 5.3);
  camera.lookAt(0, 1.2, 0);

  const H = createKit(theme);
  const setBits = buildSet(scene, theme, H);
  scene.userData.particles = setBits.particles;

  scene.add(new THREE.HemisphereLight(0xe0d2c8, 0x1a1210, 1.25));
  const key = new THREE.DirectionalLight(0xfff0dd, 2.4);
  key.position.set(2.4, 4.4, 5.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(theme.accent, 1.6);
  rim.position.set(-3.2, 2.8, -1.5);
  scene.add(rim);
  const lamp = new THREE.PointLight(theme.accent, 55, 11, 1.8);
  lamp.position.set(0, 2.5, 2.4);
  scene.add(lamp);

  const model = new THREE.Group();
  model.scale.setScalar(1.24);
  scene.add(model);
  const save = getSave();
  const coinColor = COIN_COLORS[save?.exp2?.coinDesign] || COIN_COLORS.classic;
  buildRoomModel(gameId, H, model, theme, { coinColor });

  // A human opponent waits in every room, and the player's own hands sit in frame.
  scene.add(camera);
  const opponent = buildRoomOpponent(gameId, theme);
  opponent.group.scale.setScalar(1.12);
  scene.add(opponent.group);
  const arms = buildViewArms(save || {});
  arms.group.scale.setScalar(1.15);
  arms.group.position.set(0, 0.3, 0);
  camera.add(arms.group);

  let disposed = false, raf = 0, last = 0, t = 0, spin = 0, spinVel = 0, px = 0, py = 0;
  function resize() {
    if (disposed) return;
    const w = Math.max(1, showcase.clientWidth), h = Math.max(1, showcase.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 520 ? 42 : 36;
    camera.updateProjectionMatrix();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(showcase);
  window.addEventListener('resize', resize);
  resize();

  const onDown = () => { spinVel = 3.2; };
  const onMove = (e) => {
    const p = canvasLocal(canvas, e.clientX, e.clientY);
    if (!p.w || !p.h) return;
    px = (p.x / p.w) * 2 - 1;
    py = -((p.y / p.h) * 2 - 1);
  };
  const onLeave = () => { px = 0; py = 0; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);

  function cleanup() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect();
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    scene.traverse((o) => {
      if (o.userData?.sharedAsset) return; // rigged human clones share template geometry and textures
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); }
      }
    });
    try { renderer.dispose(); renderer.forceContextLoss(); } catch { /* ignore */ }
    showcase.remove();
    if (stage._roomStageCleanup === cleanup) stage._roomStageCleanup = null;
  }

  function loop(now) {
    if (disposed) return;
    if (!canvas.isConnected || !showcase.isConnected) { cleanup(); return; }
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    t += dt;
    if (document.hidden) return;
    for (const fn of H.anims) fn(t, dt);
    updateRoomOpponent(opponent, t, dt);
    arms.update(dt, { t, bob: t, moving: false });
    spin += spinVel * dt;
    spinVel *= Math.pow(0.08, dt);
    model.rotation.y = Math.sin(t * 0.22) * 0.055 + spin;
    camera.position.x = px * 0.42 + Math.sin(t * 0.24) * 0.2;
    camera.position.y = 2.05 + py * 0.18 + Math.sin(t * 0.4) * 0.05;
    camera.lookAt(0, 1.2, 0);
    if (scene.userData.particles) scene.userData.particles.rotation.y = t * 0.03;
    renderer.render(scene, camera);
  }
  last = performance.now();
  raf = requestAnimationFrame(loop);
  stage._roomStageCleanup = cleanup;
  return cleanup;
}
