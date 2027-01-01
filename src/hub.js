import * as THREE from 'three';
import {
  GAME_INFO, formatMoney, getSave, isTycoon, isOpen, vaultOwned, vaultStatus,
  gamePriceOf, VAULTS, VAULT_BY_ID, GAME_TO_VAULT,
} from './state.js';
import { sfx } from './audio.js';
import * as world from './world.js';
import * as living from './living.js';
import { buildLivingCrowd } from './living-hub.js';
import { canvasLocal, toAppDelta } from './orientation.js';
import {
  buildPlayerCharacter, buildViewArms, buildRemnantsGroup, createHistoryWall,
  buildDealers, buildCleaner, applyCharacterState,
} from './hubworld.js';

const WALL_X = 20;
const WALL_Z = 15;
const HEIGHT = 6.4;
const PLAYER_R = 0.55;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function concreteTex(base = '#5e5852', seed = 7) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    // Soft, even clouds keep the surface clean instead of blotchy.
    for (let i = 0; i < 36; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 50 + rnd() * 90;
      const light = rnd() > 0.5;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, light ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Fine grain.
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 0.6 + rnd() * 2.2;
      const shade = rnd() > 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${shade},${shade},${shade},${0.012 + rnd() * 0.025})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    // Clean formwork seams: a simple 2 x 2 grid.
    g.strokeStyle = 'rgba(0,0,0,0.16)';
    g.lineWidth = 2;
    for (const p of [0, 256, 512]) {
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke();
      g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.05)';
    g.lineWidth = 1;
    for (const p of [3, 259]) {
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke();
      g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke();
    }
    // A few faint hairline cracks, never large dark patches.
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      let x = rnd() * w;
      let y = rnd() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        x += (rnd() - 0.5) * 26;
        y += (rnd() - 0.5) * 26;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

function hazardTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#17130f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9a13a';
    g.lineWidth = 26;
    for (let i = -h; i < w + h; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.lineWidth = 4;
    g.strokeRect(4, 4, w - 8, h - 8);
  });
}

function chessBoardTex() {
  return canvasTex(512, 512, (g) => {
    const cell = 64;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        g.fillStyle = (r + c) % 2 ? '#d6bf96' : '#6d3c26';
        g.fillRect(c * cell, r * cell, cell, cell);
      }
    }
    g.strokeStyle = 'rgba(30,15,5,0.5)';
    g.lineWidth = 4;
    g.strokeRect(0, 0, 512, 512);
  });
}

function ceilingSignTex(text, sub = '', color = '#f0cf8e') {
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#0c0808';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(217,165,76,0.6)';
    g.lineWidth = 6;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = color;
    g.font = '900 58px "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, sub ? h / 2 - 18 : h / 2);
    if (sub) {
      g.fillStyle = '#d9a54c';
      g.font = '700 24px "Segoe UI", sans-serif';
      g.fillText(sub, w / 2, h / 2 + 36);
    }
  });
}

function softDotTex() {
  return canvasTex(64, 64, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,0.85)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.25)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
}

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.08, ...opts });
}

function box(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, rounded = false) {
  let geo;
  if (rounded) {
    // Small chamfered box via scaled sphere-free approach: use BoxGeometry with bevel-like look.
    geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
  } else {
    geo = new THREE.BoxGeometry(w, h, d);
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function cyl(parent, rt, rb, h, mat, x, y, z, seg = 14, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Low-poly human figure shared by guards, dealer and gamblers.
function makeNpc({ coat = 0x3a2a24, trousers = 0x1e1a18, skin = 0xc7906a, hat = 'none', accent = 0xd9a54c, seated = false, scale = 1 } = {}) {
  const g = new THREE.Group();
  const coatM = std(coat, { roughness: 0.88 });
  const pantsM = std(trousers, { roughness: 0.9 });
  const skinM = std(skin, { roughness: 0.75 });
  const darkM = std(0x15100d);
  const goldM = std(accent, { roughness: 0.35, metalness: 0.65 });
  const legLen = seated ? 0.34 : 0.62;
  for (const s of [-1, 1]) {
    box(g, 0.15, legLen, 0.17, pantsM, s * 0.11, legLen / 2, seated ? 0.15 : 0);
    if (seated) box(g, 0.15, 0.16, 0.36, pantsM, s * 0.11, 0.1, 0.32);
    box(g, 0.17, 0.1, 0.25, darkM, s * 0.11, 0.05, seated ? 0.5 : 0.04);
  }
  const torsoY = legLen + 0.34;
  box(g, 0.5, 0.62, 0.3, coatM, 0, torsoY, 0);
  box(g, 0.34, 0.3, 0.04, std(0x2a201a), 0, torsoY + 0.05, 0.165);
  for (const s of [-1, 1]) {
    box(g, 0.14, 0.56, 0.16, coatM, s * 0.33, torsoY + 0.02, 0.06, -0.4, 0, s * 0.08);
    const hy = seated ? torsoY - 0.02 : torsoY - 0.26;
    box(g, 0.12, 0.1, 0.13, skinM, s * 0.36, hy - 0.22, 0.2);
  }
  // Neck and head
  cyl(g, 0.07, 0.08, 0.1, skinM, 0, torsoY + 0.36, 0, 10);
  const head = new THREE.Group();
  head.position.set(0, torsoY + 0.52, 0);
  g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinM);
  skull.scale.set(0.92, 1.05, 0.95);
  skull.castShadow = true;
  head.add(skull);
  box(head, 0.1, 0.03, 0.05, std(0x2a1a12), 0, -0.08, 0.13);
  for (const s of [-1, 1]) box(head, 0.035, 0.02, 0.02, darkM, s * 0.055, 0.03, 0.135);
  if (hat === 'cap') {
    cyl(head, 0.16, 0.17, 0.1, std(0x252a30), 0, 0.11, 0, 12);
    box(head, 0.24, 0.025, 0.16, std(0x15181c), 0, 0.07, 0.15);
  } else if (hat === 'fedora') {
    cyl(head, 0.19, 0.2, 0.03, std(0x18120f), 0, 0.12, 0, 14);
    cyl(head, 0.12, 0.14, 0.16, std(0x221814), 0, 0.21, 0, 12);
    cyl(head, 0.145, 0.152, 0.035, std(accent, { roughness: 0.5 }), 0, 0.15, 0, 12);
  } else if (hat === 'hood') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), coatM);
    hood.position.set(0, 0.03, -0.02);
    head.add(hood);
  } else if (hat === 'hair') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), std(0x1d130f));
    hair.position.set(0, 0.03, -0.02);
    head.add(hair);
  }
  if (hat === 'guard-visor') {
    box(head, 0.22, 0.05, 0.04, std(0x11161b, { emissive: 0x220000, emissiveIntensity: 0.4 }), 0, 0.04, 0.135);
  }
  g.scale.setScalar(scale);
  return { group: g, head };
}

function buildChessSet(group) {
  const ivory = std(0xe6dac2, { roughness: 0.5, metalness: 0.05 });
  const black = std(0x5a1116, { roughness: 0.5, metalness: 0.12 });
  const shape = (parent, type, mat, x, z, rot) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    cyl(g, 0.042, 0.05, 0.035, mat, 0, 0.02, 0, 10);
    if (type === 'p') {
      cyl(g, 0.018, 0.032, 0.07, mat, 0, 0.075, 0, 8);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), mat);
      h.position.y = 0.135;
      g.add(h);
    } else if (type === 'r') {
      cyl(g, 0.04, 0.042, 0.11, mat, 0, 0.095, 0, 8);
      box(g, 0.11, 0.035, 0.11, mat, 0, 0.165, 0);
    } else if (type === 'n') {
      cyl(g, 0.03, 0.04, 0.09, mat, 0, 0.085, 0, 8);
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), mat);
      h.position.set(0, 0.17, 0.01);
      h.rotation.x = 0.3;
      g.add(h);
    } else if (type === 'b') {
      cyl(g, 0.018, 0.038, 0.13, mat, 0, 0.105, 0, 8);
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 8), mat);
      h.position.y = 0.22;
      g.add(h);
    } else if (type === 'q') {
      cyl(g, 0.022, 0.04, 0.17, mat, 0, 0.125, 0, 8);
      cyl(g, 0.05, 0.03, 0.04, mat, 0, 0.23, 0, 10);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), mat);
        sp.position.set(Math.sin(a) * 0.045, 0.265, Math.cos(a) * 0.045);
        g.add(sp);
      }
    } else if (type === 'k') {
      cyl(g, 0.024, 0.042, 0.19, mat, 0, 0.135, 0, 8);
      box(g, 0.025, 0.09, 0.025, mat, 0, 0.27, 0);
      box(g, 0.07, 0.025, 0.025, mat, 0, 0.285, 0);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    parent.add(g);
  };
  const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    const x = -0.525 + c * 0.15;
    shape(group, 'p', ivory, x, -0.375, 0);
    shape(group, 'p', black, x, 0.375, Math.PI);
    shape(group, back[c], ivory, x, -0.525, 0);
    shape(group, back[c], black, x, 0.525, Math.PI);
  }
}

export function createHub({ canvas, audio, onStation, onVault, onWhisper }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050303);
  scene.fog = new THREE.FogExp2(0x070404, 0.026);

  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.08, 80);
  camera.rotation.order = 'YXZ';
  const player = {
    x: 0, y: 1.66, z: 13.2, yaw: 0, pitch: -0.05, bob: 0, stepPhase: 0,
    moving: false, running: false, seatBlend: 0, reach: 0,
  };
  camera.position.set(player.x, player.y, player.z);
  scene.add(camera); // camera-mounted first-person arms need the camera in the scene graph

  // ---------------- Materials ----------------
  const floorTex = concreteTex('#5f5a54', 11);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(6, 6);
  const wallTex = concreteTex('#6b655f', 23);
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(4, 2);
  const ceilTex = concreteTex('#3a3632', 31);
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping;
  ceilTex.repeat.set(5, 5);
  const steel = std(0x5a5f66, { roughness: 0.36, metalness: 0.82 });
  const steelDark = std(0x2a2d32, { roughness: 0.42, metalness: 0.78 });
  const brass = std(0xc58f3a, { roughness: 0.3, metalness: 0.85 });
  const wood = std(0x4a2c17, { roughness: 0.72 });
  const woodDark = std(0x2b180d, { roughness: 0.78 });
  const felt = std(0x1c5a40, { roughness: 0.95 });

  // ---------------- Basement shell: nine connected vault rooms ----------------
  const ARCH_HALF = 2.6;
  const SIDE_HALF = 1.6;
  const NORTH_DOOR = [-11.2, -8.4];
  const SOUTH_DOOR = [7.8, 11.0];
  const wallRects = [];
  const wallsGroup = new THREE.Group();
  scene.add(wallsGroup);

  ceilTex.repeat.set(9, 7);

  // One floor plane per vault. The tiles touch edge to edge and never overlap,
  // so the floor cannot shimmer or z-fight like layered transparent planes.
  const floorTints = [
    [-WALL_X, -7, -WALL_Z, -5, 0x8f8b96],
    [-7, 7, -WALL_Z, -5, 0x968c8e],
    [7, WALL_X, -WALL_Z, -5, 0x998d84],
    [-WALL_X, -7, -5, 5, 0x8e8c9c],
    [-7, 7, -5, 5, 0x9d9790],
    [7, WALL_X, -5, 5, 0xa39a86],
    [-WALL_X, -7, 5, WALL_Z, 0x87948f],
    [-7, 7, 5, WALL_Z, 0x9b938a],
    [7, WALL_X, 5, WALL_Z, 0x9a8994],
  ];
  for (const [x1, x2, z1, z2, tint] of floorTints) {
    const w = x2 - x1;
    const d = z2 - z1;
    const map = floorTex.clone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(Math.max(1, Math.round(w / 3.4)), Math.max(1, Math.round(d / 3.4)));
    map.needsUpdate = true;
    const tile = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0.04, color: tint }),
    );
    tile.rotation.x = -Math.PI / 2;
    tile.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    tile.receiveShadow = true;
    scene.add(tile);
  }

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(WALL_X * 2, WALL_Z * 2),
    new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.95, color: 0x8a8480 }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = HEIGHT;
  scene.add(ceil);

  const wallMatFor = (len, tint = 0x8d857c) => {
    const map = wallTex.clone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(Math.max(1, Math.round(len / 5)), 1.3);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.92, color: tint });
  };
  const wallXMesh = (x, z1, z2, tint) => {
    const m = box(wallsGroup, 0.44, HEIGHT, z2 - z1, wallMatFor(z2 - z1, tint), x, HEIGHT / 2, (z1 + z2) / 2);
    m.userData.blocksPick = true;
    return m;
  };
  const wallZMesh = (z, x1, x2, tint) => {
    const m = box(wallsGroup, x2 - x1, HEIGHT, 0.44, wallMatFor(x2 - x1, tint), (x1 + x2) / 2, HEIGHT / 2, z);
    m.userData.blocksPick = true;
    return m;
  };

  // Outer walls around the whole basement. North and south walls fit between
  // the west and east walls so no two wall boxes share corner faces.
  wallZMesh(-WALL_Z - 0.22, -WALL_X, WALL_X, 0x9a9288);
  wallZMesh(WALL_Z + 0.22, -WALL_X, WALL_X, 0x9a9288);
  wallXMesh(-WALL_X - 0.22, -WALL_Z - 0.44, WALL_Z + 0.44, 0x9a9288);
  wallXMesh(WALL_X + 0.22, -WALL_Z - 0.44, WALL_Z + 0.44, 0x9a9288);

  // Interior walls with open doorways between the vaults. Side wall segments
  // stop at the faces of the east/west walls (z = +-5 +- 0.22) to avoid overlaps.
  const sideSegs = [
    [-WALL_Z, NORTH_DOOR[0]],
    [NORTH_DOOR[1], -5.22],
    [-4.78, -SIDE_HALF],
    [SIDE_HALF, 4.78],
    [5.22, SOUTH_DOOR[0]],
    [SOUTH_DOOR[1], WALL_Z],
  ];
  for (const x of [-7, 7]) {
    for (const [z1, z2] of sideSegs) {
      wallXMesh(x, z1, z2);
      wallRects.push({ x1: x - 0.25, x2: x + 0.25, z1, z2 });
    }
  }
  for (const z of [-5, 5]) {
    for (const [x1, x2] of [[-WALL_X, -ARCH_HALF], [ARCH_HALF, WALL_X]]) {
      wallZMesh(z, x1, x2);
      wallRects.push({ x1, x2, z1: z - 0.25, z2: z + 0.25 });
    }
  }

  // Lintels close the wall above every doorway so rooms stay separated.
  const LINTEL_Y = 4.4;
  const lintelH = HEIGHT - LINTEL_Y;
  const addLintelX = (x, z1, z2) => {
    const m = box(wallsGroup, 0.44, lintelH, z2 - z1, wallMatFor(z2 - z1), x, LINTEL_Y + lintelH / 2, (z1 + z2) / 2);
    m.userData.blocksPick = true;
  };
  const addLintelZ = (z, x1, x2) => {
    const m = box(wallsGroup, x2 - x1, lintelH, 0.44, wallMatFor(x2 - x1), (x1 + x2) / 2, LINTEL_Y + lintelH / 2, z);
    m.userData.blocksPick = true;
  };
  for (const z of [-5, 5]) addLintelZ(z, -ARCH_HALF, ARCH_HALF);
  for (const x of [-7, 7]) {
    addLintelX(x, -SIDE_HALF, SIDE_HALF);
    addLintelX(x, NORTH_DOOR[0], NORTH_DOOR[1]);
    addLintelX(x, SOUTH_DOOR[0], SOUTH_DOOR[1]);
  }

  // Baseboards fit between the side baseboards so corners never overlap.
  for (const [w, d, x, z] of [[WALL_X * 2 - 0.46, 0.22, 0, -WALL_Z + 0.12], [WALL_X * 2 - 0.46, 0.22, 0, WALL_Z - 0.12], [0.22, WALL_Z * 2, -WALL_X + 0.12, 0], [0.22, WALL_Z * 2, WALL_X - 0.12, 0]]) {
    box(scene, w, 0.5, d, steelDark, x, 0.25, z);
  }

  // Ceiling beams and pipes across the basement
  for (const z of [-13, -9.2, -5.5, -1.8, 1.8, 5.5, 9.2, 13]) box(scene, WALL_X * 2, 0.36, 0.42, steelDark, 0, HEIGHT - 0.24, z);
  const pipeMat = std(0x2e3338, { roughness: 0.45, metalness: 0.7 });
  for (const z of [-13.6, -10.4, -6.2, -2.6, 2.2, 6.2, 10.4, 13.4]) {
    cyl(scene, 0.11, 0.11, WALL_X * 2, pipeMat, 0, HEIGHT - 0.6, z, 8, 0, 0, Math.PI / 2);
  }
  for (const x of [-18.8, -6.4, 6.4, 18.8]) {
    cyl(scene, 0.1, 0.1, WALL_Z * 2, pipeMat, x, HEIGHT - 0.86, 0, 8, Math.PI / 2, 0, 0);
  }

  // Door frames with colored trim identify each vault entrance
  const trimGold = std(0xc58f3a, { roughness: 0.34, metalness: 0.82 });
  const glowMat = (color) => std(color, { emissive: color, emissiveIntensity: 1.8, roughness: 0.4 });
  function addDoorFrame(axis, at, from, to, color) {
    const neon = glowMat(color);
    const topY = 4.2;
    if (axis === 'x') {
      box(scene, 0.72, 0.5, (to - from) + 0.95, trimGold, at, topY, (from + to) / 2);
      for (const z of [from - 0.24, to + 0.24]) box(scene, 0.72, topY, 0.46, steelDark, at, topY / 2, z);
      box(scene, 0.12, 0.16, (to - from) - 0.35, neon, at, topY - 0.38, (from + to) / 2);
    } else {
      box(scene, (to - from) + 0.95, 0.5, 0.72, trimGold, (from + to) / 2, topY, at);
      for (const x of [from - 0.24, to + 0.24]) box(scene, 0.46, topY, 0.72, steelDark, x, topY / 2, at);
      box(scene, (to - from) - 0.35, 0.16, 0.12, neon, (from + to) / 2, topY - 0.38, at);
    }
  }
  addDoorFrame('z', 5, -ARCH_HALF, ARCH_HALF, 0xffb24a);
  addDoorFrame('z', -5, -ARCH_HALF, ARCH_HALF, 0xff9a52);
  addDoorFrame('x', -7, -SIDE_HALF, SIDE_HALF, 0x8a6cff);
  addDoorFrame('x', 7, -SIDE_HALF, SIDE_HALF, 0xffc24a);
  addDoorFrame('x', -7, NORTH_DOOR[0], NORTH_DOOR[1], 0xff5a4a);
  addDoorFrame('x', 7, NORTH_DOOR[0], NORTH_DOOR[1], 0xff7a3a);
  addDoorFrame('x', -7, SOUTH_DOOR[0], SOUTH_DOOR[1], 0x4fe08d);
  addDoorFrame('x', 7, SOUTH_DOOR[0], SOUTH_DOOR[1], 0xff5cc8);

  function addSign(text, sub, color, x, y, z, ry = 0, w = 3.8, h = 1.05) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: ceilingSignTex(text, sub, color), transparent: true, side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  }
  addSign('GAME VAULT', 'THE BASEMENT · PICK A VAULT', '#ffd69a', 0, 5.12, 5.24, 0, 4.4, 1.0);
  addSign('THE ENTRANCE VAULT', 'WALK NORTH · FIND YOUR TABLE', '#f0cf8e', 0, 4.35, 14.8, Math.PI, 4.8, 1.05);
  addSign('THE NORTH VAULT', 'TOURNAMENTS · THE HOUSE', '#ff9ab8', 0, 5.12, -4.76, 0, 4.4, 1.0);
  addSign('THE MIND ROOM', '15 PUZZLES · PURE THOUGHT', '#c4b5ff', -19.82, 3.65, 0, Math.PI / 2, 4.6, 1.35);
  addSign('THE MONEY ROOM', '15 COIN GAMES · CASH RULES', '#ffd27a', 19.82, 3.65, 0, -Math.PI / 2, 4.6, 1.35);
  addSign('UNDERGROUND WING', '14 GAMES · DEEPER DARK', '#ff7a6a', -19.82, 5.15, -10, Math.PI / 2, 3.7, 0.9);
  addSign('MEDICAL BAY', 'PATCH UP · PAY UP', '#7de8b0', -19.82, 3.95, 9, Math.PI / 2, 3.8, 1.0);
  addSign('SNIPER RANGE', 'ONE SHOT · ONE PRICE', '#ff9a6a', 19.82, 3.95, -10, -Math.PI / 2, 3.8, 1.0);
  addSign('VIP LOUNGE', 'LEGENDARY TABLES', '#ffb6d9', 19.82, 3.95, 9, -Math.PI / 2, 3.8, 1.0);

  // Low hazard strips around the central chess table: solid boxes, not planes,
  // so they sit above the floor with no depth conflict.
  const hazard = hazardTex();
  const ringMat = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.8 });
  for (const [w, d, x, z] of [[4.4, 0.22, 0, 1.95], [4.4, 0.22, 0, -1.55], [0.22, 3.7, 2.2, 0.2], [0.22, 3.7, -2.2, 0.2]]) {
    box(scene, w, 0.02, d, ringMat, x, 0.01, z);
  }

  // ---------------- Lighting ----------------
  scene.add(new THREE.AmbientLight(0x585052, 3.0));
  const fill = new THREE.HemisphereLight(0x6a5858, 0x1c120e, 1.6);
  scene.add(fill);

  const mkPoint = (color, intensity, dist, x, y, z) => {
    const l = new THREE.PointLight(color, intensity, dist, 1.7);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };

  // Hanging cage lamps in every vault
  const lampPositions = [
    { x: 0, z: 0.2, color: 0xffcf9a, intensity: 290 },
    { x: -4.8, z: -2.8, color: 0xffb066, intensity: 220, id: 'poker' },
    { x: 4.8, z: -2.8, color: 0xffb066, intensity: 220, id: 'blackjack' },
    { x: 14.0, z: -10.0, color: 0xff8a5a, intensity: 185 },
    { x: 0, z: 10.8, color: 0xffb27a, intensity: 210 },
    { x: 0, z: -8.8, color: 0xff5cc8, intensity: 175, id: 'events' },
    { x: -13.2, z: 0, color: 0x9a8cff, intensity: 210, id: 'mind' },
    { x: 13.2, z: 0, color: 0xffd27a, intensity: 215, id: 'money' },
    { x: -18.2, z: -10, color: 0xff4a3a, intensity: 150 },
    { x: 14.5, z: 9.0, color: 0xffb0a0, intensity: 170 },
    { x: -14.5, z: 9.0, color: 0x9fe8c8, intensity: 170 },
    { x: -13.2, z: 4.0, color: 0x6a5cff, intensity: 90 },
    { x: 13.2, z: 4.0, color: 0xffb24a, intensity: 90 },
    { x: 0, z: -12.5, color: 0xff7a5a, intensity: 120 },
  ];
  const lamps = {};
  const lampList = [];
  for (const lp of lampPositions) {
    const g = new THREE.Group();
    g.position.set(lp.x, 0, lp.z);
    scene.add(g);
    cyl(g, 0.02, 0.02, 1.7, steelDark, 0, HEIGHT - 0.9, 0, 6);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.4, 16, 1, true), std(0x231c17, { roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }));
    shade.position.y = HEIGHT - 1.85;
    g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: lp.color }));
    bulb.position.y = HEIGHT - 2.0;
    g.add(bulb);
    const entry = { group: g, bulb, base: lp.intensity, color: lp.color, x: lp.x, z: lp.z, id: lp.id || null };
    lamps[lp.id || `l${lampList.length}`] = entry;
    lampList.push(entry);
  }
  // Light pool: only the nearest lamps cast real light, so the shader stays fast.
  const POOL_SIZE = 6;
  const lightPool = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    const pl = new THREE.PointLight(0xffffff, 0, 15, 1.8);
    scene.add(pl);
    lightPool.push(pl);
  }
  function updateLampPool(t = 0) {
    const ranked = lampList
      .filter((l) => l.group.visible)
      .map((l) => ({ l, d: (l.x - player.x) ** 2 + (l.z - player.z) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, POOL_SIZE);
    for (let i = 0; i < POOL_SIZE; i++) {
      const pl = lightPool[i];
      const item = ranked[i];
      if (!item) {
        pl.visible = false;
        continue;
      }
      const l = item.l;
      pl.visible = true;
      pl.color.setHex(l.color);
      pl.position.set(l.x, HEIGHT - 2.15, l.z);
      const flick = 0.93 + Math.sin(t * 7 + l.base) * 0.05;
      pl.intensity = l.base * flick;
    }
  }

  // Red rotating warning beacon near the vault door
  const beacon = new THREE.Group();
  beacon.position.set(0, HEIGHT - 0.7, -11.8);
  scene.add(beacon);
  const beaconLight = new THREE.PointLight(0xff1e1e, 140, 22, 1.7);
  beacon.add(beaconLight);
  const beaconCore = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
  beacon.add(beaconCore);
  for (const s of [0, Math.PI]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.085, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.rotation.z = s === 0 ? Math.PI / 2 : -Math.PI / 2;
    beam.position.x = s === 0 ? 4.5 : -4.5;
    beam.rotation.y = 0;
    const holder = new THREE.Group();
    holder.add(beam);
    beacon.add(holder);
    beacon.userData.beams = beacon.userData.beams || [];
    beacon.userData.beams.push(holder);
  }

  // ---------------- Giant vault door ----------------
  const vault = new THREE.Group();
  vault.position.set(0, 0, -WALL_Z + 0.12);
  scene.add(vault);

  // Tunnel glow behind the door
  const tunnelTex = canvasTex(256, 320, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#3a0909');
    grd.addColorStop(0.45, '#1b0404');
    grd.addColorStop(1, '#050202');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const rg = g.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, w * 0.6);
    rg.addColorStop(0, 'rgba(255,90,40,0.55)');
    rg.addColorStop(1, 'rgba(255,90,40,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  });
  const tunnel = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 5.6), new THREE.MeshBasicMaterial({ map: tunnelTex }));
  tunnel.position.set(0, 2.8, 0.06);
  vault.add(tunnel);
  const tunnelLight = new THREE.PointLight(0xff5a2a, 0, 14, 1.7);
  tunnelLight.position.set(0, 2.6, 1.4);
  vault.add(tunnelLight);

  // Outer frame ring
  const frame = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.32, 10, 40), steelDark);
  frame.position.set(0, 3.0, 0.28);
  vault.add(frame);
  const bolts = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), steel);
    b.position.set(Math.sin(a) * 3.02, 3.0 + Math.cos(a) * 3.02, 0.55);
    bolts.add(b);
  }
  vault.add(bolts);

  const doorGroup = new THREE.Group();
  doorGroup.position.set(0, 3.0, 0.35);
  vault.add(doorGroup);
  const doorSlab = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.58, 0.55, 40), std(0x4c5158, { roughness: 0.38, metalness: 0.85 }));
  doorSlab.rotation.x = Math.PI / 2;
  doorSlab.castShadow = true;
  doorGroup.add(doorSlab);
  // Door ribs and locking bolts
  const ribMat = std(0x33373d, { roughness: 0.4, metalness: 0.85 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.12), ribMat);
    rib.position.set(Math.sin(a) * 1.75, Math.cos(a) * 1.75, 0.3);
    rib.rotation.z = -a;
    doorGroup.add(rib);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 10), steel);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.sin(a) * 2.32, Math.cos(a) * 2.32, 0.32);
    doorGroup.add(bolt);
  }
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.12, 8, 34), ribMat);
  innerRing.position.z = 0.33;
  doorGroup.add(innerRing);
  // Big wheel
  const wheel = new THREE.Group();
  wheel.position.set(0, 0, 0.56);
  doorGroup.add(wheel);
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.085, 10, 26), brass);
  wheel.add(wheelRing);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.64, 8), brass);
    spoke.rotation.z = a + Math.PI / 2;
    wheel.add(spoke);
  }
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 14), brass);
  hubCap.rotation.x = Math.PI / 2;
  wheel.add(hubCap);

  // ---------------- Stations ----------------
  const stations = {};
  const blockers = [];
  const staticBlockers = [];
  const stationRoots = [];

  function registerStation(id, group, pos, labelY, radius = 1.75) {
    group.position.set(pos[0], 0, pos[1]);
    group.userData.station = id;
    group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.station = id;
      }
    });
    scene.add(group);
    stations[id] = { id, group, x: pos[0], z: pos[1], labelY, radius };
    blockers.push({ x: pos[0], z: pos[1], r: radius });
    stationRoots.push(group);
    return group;
  }

  // ---- Chess table (always present) ----
  const chessGroup = new THREE.Group();
  {
    cyl(chessGroup, 0.42, 0.62, 0.72, woodDark, 0, 0.36, 0, 8);
    box(chessGroup, 1.72, 0.12, 1.72, wood, 0, 0.8, 0);
    box(chessGroup, 1.86, 0.05, 0.4, woodDark, 0, 0.74, 0.66);
    box(chessGroup, 1.86, 0.05, 0.4, woodDark, 0, 0.74, -0.66);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.44), new THREE.MeshStandardMaterial({ map: chessBoardTex(), roughness: 0.55 }));
    board.rotation.x = -Math.PI / 2;
    board.position.y = 0.866;
    chessGroup.add(board);
    const pieces = new THREE.Group();
    pieces.position.y = 0.87;
    chessGroup.add(pieces);
    buildChessSet(pieces);
    // Chair behind the table (the player stands in front)
    for (const z of [-1.28]) {
      box(chessGroup, 0.62, 0.09, 0.62, woodDark, 0, 0.5, z);
      box(chessGroup, 0.62, 0.72, 0.09, woodDark, 0, 0.86, z - 0.28);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(chessGroup, 0.06, 0.5, 0.06, woodDark, sx * 0.26, 0.25, z + sz * 0.26);
    }
    // Small stack of chips as stakes
    for (let i = 0; i < 4; i++) cyl(chessGroup, 0.06, 0.06, 0.025, i % 2 ? std(0xb3262c) : std(0x1c1c1e), 0.95, 0.885 + i * 0.028, 0.6, 12);
  }
  registerStation('chess', chessGroup, [0, 0.2], 2.45, 1.7);

  // Locked pad for building rooms
  function buildLockedPad(id) {
    const g = new THREE.Group();
    const padMat = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.82 });
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.015;
    g.add(pad);
    // Barrier posts and tape
    for (const [x, z] of [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]]) {
      cyl(g, 0.045, 0.05, 1.0, std(0xd9a13a, { roughness: 0.55 }), x, 0.5, z, 8);
    }
    for (const [z] of [[-1.25], [1.25]]) {
      const tape = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 0.02), new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.85 }));
      tape.position.set(0, 0.82, z);
      g.add(tape);
    }
    // Crates
    box(g, 0.62, 0.62, 0.62, std(0x3a332a, { roughness: 0.9 }), -0.35, 0.31, 0.1, 0, 0.25, 0);
    box(g, 0.46, 0.46, 0.46, std(0x4a3220, { roughness: 0.9 }), -0.23, 0.85, 0.15, 0, -0.2, 0);
    // Build beacon
    const beaconG = new THREE.Group();
    beaconG.position.set(0.55, 1.4, 0);
    g.add(beaconG);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.75, 1.9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4030, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = -0.55;
    beaconG.add(beam);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5540 }));
    lamp.position.y = 0.4;
    beaconG.add(lamp);
    g.userData.beacon = beaconG;
    g.userData.beaconLamp = lamp;
    return g;
  }

  function createSign(parent, text, color, x, y, z, sub = '') {
    const t = ceilingSignTex(text, sub, '#' + new THREE.Color(color).getHexString());
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.66), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // ---- Poker room ----
  const pokerGroup = new THREE.Group();
  {
    const top = cyl(pokerGroup, 1.25, 1.25, 0.12, felt, 0, 0.82, 0, 28);
    top.scale.set(1.5, 1, 1);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.1, 10, 32), wood);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.5, 1, 1);
    rim.position.y = 0.84;
    pokerGroup.add(rim);
    cyl(pokerGroup, 0.55, 0.8, 0.76, woodDark, 0, 0.38, 0, 10);
    // Cards and chips
    for (let i = 0; i < 5; i++) {
      const card = box(pokerGroup, 0.2, 0.008, 0.28, std(0xf2ead8, { roughness: 0.6 }), -0.45 + i * 0.22, 0.89, 0.12, 0, i * 0.25, 0);
      card.rotation.y = (i - 2) * 0.22;
    }
    for (let i = 0; i < 6; i++) {
      cyl(pokerGroup, 0.07, 0.07, 0.028, std([0xb3262c, 0x1c2e4a, 0xe8e2d2, 0x2f6b44][i % 4]), -0.6 + (i % 3) * 0.4, 0.9 + Math.floor(i / 3) * 0.03, -0.35, 14);
    }
    for (let i = 0; i < 4; i++) {
      const ch = new THREE.Group();
      ch.position.set(0.75, 0.88, -0.5 + i * 0.52);
      ch.rotation.y = (i - 1.5) * 0.4;
      box(ch, 0.5, 0.06, 0.5, woodDark, 0, 0.5, 0);
      box(ch, 0.5, 0.68, 0.07, woodDark, 0, 0.86, 0.25);
      pokerGroup.add(ch);
    }
  }

  // ---- Blackjack room ----
  const bjGroup = new THREE.Group();
  {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.14, 28, 1, false, 0, Math.PI), felt);
    table.rotation.y = Math.PI / 2;
    table.position.y = 0.82;
    bjGroup.add(table);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.1, 10, 30, Math.PI), wood);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.z = Math.PI / 2;
    rim.position.y = 0.84;
    bjGroup.add(rim);
    cyl(bjGroup, 0.5, 0.74, 0.76, woodDark, 0, 0.38, 0.52, 10);
    // Dealer tray / shoe
    box(bjGroup, 0.5, 0.12, 0.34, std(0x201a17), -0.55, 0.94, -0.45);
    box(bjGroup, 0.3, 0.16, 0.26, woodDark, 0.55, 0.96, -0.5);
    // Cards
    for (let i = 0; i < 3; i++) box(bjGroup, 0.2, 0.008, 0.28, std(0xf2ead8), 0.1 + i * 0.16, 0.9, -0.15, 0, (i - 1) * 0.3, 0);
    // Stool
    cyl(bjGroup, 0.28, 0.24, 0.08, std(0x5a1618), 0, 0.55, 1.35, 14);
    cyl(bjGroup, 0.06, 0.1, 0.52, steelDark, 0, 0.27, 1.35, 8);
  }

  // ---- Sniper range station ----
  const sniperGroup = new THREE.Group();
  {
    // Sandbags
    for (let i = 0; i < 3; i++) {
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), std(0x6b5b3e, { roughness: 0.96 }));
      bag.scale.set(1.35, 0.52, 0.72);
      bag.position.set(-0.35 + i * 0.68, 0.2, 0.55);
      bag.rotation.y = i * 0.14;
      sniperGroup.add(bag);
    }
    // Crate and rifle on a rack
    box(sniperGroup, 1.1, 0.55, 0.55, std(0x2c3a2d, { roughness: 0.85 }), 0, 0.28, -0.15);
    box(sniperGroup, 1.12, 0.06, 0.58, std(0x18211a), 0, 0.56, -0.15);
    const rifle = new THREE.Group();
    rifle.position.set(0.05, 0.86, -0.15);
    rifle.rotation.y = 0.25;
    box(rifle, 1.15, 0.07, 0.09, std(0x23272b, { roughness: 0.4, metalness: 0.7 }), 0, 0, 0.15);
    box(rifle, 0.42, 0.11, 0.12, std(0x4a2f18, { roughness: 0.7 }), -0.52, -0.03, -0.2);
    cyl(rifle, 0.035, 0.03, 0.72, std(0x1a1c1e, { roughness: 0.35, metalness: 0.8 }), 0.45, 0.02, 0.25, 8, Math.PI / 2, 0, 0);
    cyl(rifle, 0.062, 0.05, 0.34, std(0x111316, { roughness: 0.3, metalness: 0.8 }), 0, 0.12, 0.05, 10, Math.PI / 2, 0, 0);
    box(rifle, 0.05, 0.1, 0.06, std(0x16181a), 0, -0.12, 0.02);
    sniperGroup.add(rifle);
    for (const sx of [-0.34, 0.34]) box(sniperGroup, 0.05, 0.62, 0.05, steelDark, sx, 0.31, 0.48);
    // Target board on the wall
    const targetTex = canvasTex(256, 256, (g) => {
      g.fillStyle = '#12100e';
      g.fillRect(0, 0, 256, 256);
      for (const [r, col] of [[108, '#e8e2d4'], [86, '#b3262c'], [64, '#e8e2d4'], [42, '#b3262c'], [20, '#f0cf8e']]) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(128, 128, r, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#12100e';
      g.beginPath();
      g.arc(128, 128, 10, 0, Math.PI * 2);
      g.fill();
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.8 }));
    board.position.set(0, 2.2, -1.75);
    sniperGroup.add(board);
    box(sniperGroup, 1.7, 2.1, 0.12, std(0x23211e, { roughness: 0.9 }), 0, 1.95, -1.85);
  }

  // Stations start locked except chess
  const stationLayer = new THREE.Group();
  scene.add(stationLayer);
  const lockedGroups = {};
  for (const id of ['poker', 'blackjack', 'sniper']) {
    const pos = { poker: [-4.8, -2.8], blackjack: [4.8, -2.8], sniper: [14.0, -10.0] }[id];
    const pad = buildLockedPad(id);
    const g = new THREE.Group();
    g.add(pad);
    registerStation(id, g, pos, 2.4, 1.85);
    lockedGroups[id] = pad;
    stations[id].lockedPad = pad;
  }
  // Keep the built table groups ready (not in scene until unlocked)
  const builtGroups = { poker: pokerGroup, blackjack: bjGroup, sniper: sniperGroup };

  // ---------------- Cashier counter ----------------
  const cashier = new THREE.Group();
  cashier.position.set(4.3, 0, 10.8);
  cashier.rotation.y = -0.55;
  scene.add(cashier);
  {
    box(cashier, 3.4, 1.12, 0.72, wood, 0, 0.56, 0);
    box(cashier, 3.6, 0.1, 0.9, std(0x2a1a0f, { roughness: 0.6 }), 0, 1.16, 0);
    box(cashier, 3.4, 0.08, 0.8, brass, 0, 0.78, 0);
    for (let i = 0; i < 7; i++) cyl(cashier, 0.035, 0.035, 1.9, std(0x3a3f45, { roughness: 0.4, metalness: 0.8 }), -1.5 + i * 0.5, 2.15, -0.42, 8);
    box(cashier, 3.4, 0.18, 0.62, steelDark, 0, 3.1, -0.42);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6), new THREE.MeshBasicMaterial({ map: ceilingSignTex('CASHIER', 'CASH OUT · NO REFUNDS', '#f0cf8e'), transparent: true }));
    sign.position.set(0, 3.62, -0.4);
    sign.rotation.y = 0;
    cashier.add(sign);
    const npc = makeNpc({ coat: 0x3d3230, skin: 0xc4916d, hat: 'visor', accent: 0xc58f3a });
    npc.group.position.set(0, 0, -0.75);
    npc.group.rotation.y = 0;
    cashier.add(npc.group);
  }

  // ---------------- Spectator benches ----------------
  const benchSpots = [];
  for (const side of [-1, 1]) {
    const bx = side * (WALL_X - 0.48);
    for (const z of [-3.4, -0.6, 2.2]) {
      box(scene, 0.32, 0.1, 1.9, woodDark, bx, 0.46, z);
      box(scene, 0.08, 0.5, 1.9, woodDark, bx + side * 0.18, 0.75, z);
      for (const zz of [-0.75, 0.75]) box(scene, 0.3, 0.44, 0.08, steelDark, bx, 0.22, z + zz);
      benchSpots.push({ x: bx, z, side });
    }
  }
  const spectators = [];
  const spectatorLooks = [
    { coat: 0x4c2a2a, hat: 'fedora', skin: 0xc7906a },
    { coat: 0x2e3e52, hat: 'hair', skin: 0xa26e4c },
    { coat: 0x3e4a33, hat: 'cap', skin: 0xd3a17e },
    { coat: 0x5a3a22, hat: 'fedora', skin: 0x8f5c3c },
    { coat: 0x3a2a4a, hat: 'hood', skin: 0xd8aa86 },
    { coat: 0x22333a, hat: 'hair', skin: 0x7d5238 },
  ];
  benchSpots.forEach((spot, i) => {
    const npc = makeNpc({ ...spectatorLooks[i % spectatorLooks.length], seated: true, accent: 0x8f6a3a });
    npc.group.position.set(spot.x + spot.side * -0.05, 0.46, spot.z);
    npc.group.rotation.y = spot.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    npc.group.visible = false;
    scene.add(npc.group);
    spectators.push({ npc, spot });
  });

  // ---------------- Guards ----------------
  const guards = [];
  const guardRoutes = [
    [[-2.6, 4.2], [2.6, 4.2], [2.6, -4.2], [-2.6, -4.2]],
    [[-2.7, -6.2], [2.7, -6.2], [2.7, -13.2], [-2.7, -13.2]],
  ];
  guardRoutes.forEach((route, i) => {
    const npc = makeNpc({ coat: 0x23272d, trousers: 0x171a1e, skin: i ? 0xa26e4c : 0xd0a07c, hat: 'cap', accent: 0x9a2222, scale: 1.06 });
    npc.group.position.set(route[0][0], 0, route[0][1]);
    scene.add(npc.group);
    guards.push({ npc, route, idx: 1 % route.length, speed: 1.05 + i * 0.08 });
  });

  // ---------------- Leaderboard board on the wall ----------------
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 768;
  boardCanvas.height = 384;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  function drawBoard(rows = []) {
    const g = boardCanvas.getContext('2d');
    g.fillStyle = '#0b0807';
    g.fillRect(0, 0, 768, 384);
    g.strokeStyle = '#d9a54c';
    g.lineWidth = 8;
    g.strokeRect(10, 10, 748, 364);
    g.fillStyle = '#d9a54c';
    g.textAlign = 'center';
    g.font = '900 46px "Segoe UI", sans-serif';
    g.fillText('HALL OF WINNERS', 384, 70);
    g.font = '700 20px "Segoe UI", sans-serif';
    g.fillStyle = '#9d8f7d';
    g.fillText('BIGGEST EARNERS IN THE VAULT', 384, 104);
    g.textAlign = 'left';
    g.font = '700 28px "Segoe UI", sans-serif';
    if (!rows.length) {
      g.textAlign = 'center';
      g.fillStyle = '#7d7164';
      g.fillText('NO WINNERS YET. SIT AT THE CHESS TABLE.', 384, 220);
      g.font = '700 20px "Segoe UI", sans-serif';
      g.fillText('THE HOUSE IS WAITING.', 384, 260);
    } else {
      rows.slice(0, 5).forEach((r, i) => {
        const y = 156 + i * 44;
        g.fillStyle = i === 0 ? '#f0cf8e' : '#d5c5ae';
        g.fillText(`${i + 1}. ${r.name}`, 60, y);
        g.textAlign = 'right';
        g.fillStyle = '#8ee0a2';
        g.fillText(`${formatMoney(r.earned)}  ·  ${r.wins}W`, 708, y);
        g.textAlign = 'left';
      });
    }
    boardTex.needsUpdate = true;
  }
  drawBoard([]);
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true }));
  boardMesh.position.set(4.8, 3.3, -WALL_Z + 0.11);
  scene.add(boardMesh);
  const boardFrame = box(scene, 3.86, 2.04, 0.12, steelDark, 4.8, 3.3, -WALL_Z + 0.01);
  boardFrame.receiveShadow = true;

  // ---------------- Dust / smoke particles ----------------
  const smokeTex = softDotTex();
  const smokeCount = 160;
  const smokePos = new Float32Array(smokeCount * 3);
  const smokeSeed = [];
  for (let i = 0; i < smokeCount; i++) {
    smokePos[i * 3] = (Math.random() - 0.5) * WALL_X * 2;
    smokePos[i * 3 + 1] = 0.4 + Math.random() * 5.6;
    smokePos[i * 3 + 2] = (Math.random() - 0.5) * WALL_Z * 2;
    smokeSeed.push({ sp: 0.05 + Math.random() * 0.12, ph: Math.random() * Math.PI * 2 });
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smoke = new THREE.Points(
    smokeGeo,
    new THREE.PointsMaterial({ map: smokeTex, color: 0xb8a99a, size: 1.7, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }),
  );
  scene.add(smoke);

  // ---------------- DOM labels ----------------
  // ---- Expansion wing door, medical bay and VIP lounge (always open) ----
  {
    const wing = new THREE.Group();
    box(wing, 3.0, 3.4, 0.4, steelDark, 0, 1.7, -0.1);
    box(wing, 2.2, 2.6, 0.26, std(0x160f14, { roughness: 0.55 }), 0, 1.3, 0.14);
    box(wing, 2.5, 0.32, 0.5, std(0x241012, { roughness: 0.5 }), 0, 3.52, 0.02);
    const neon = std(0xff3b3b, { emissive: 0xff2a2a, emissiveIntensity: 2.4, roughness: 0.4 });
    box(wing, 2.2, 0.08, 0.08, neon, 0, 2.66, 0.3);
    box(wing, 0.1, 2.4, 0.08, neon, -1.05, 1.35, 0.3);
    box(wing, 0.1, 2.4, 0.08, neon, 1.05, 1.35, 0.3);
    const goldGlow = std(0xffcf7a, { emissive: 0xffb24a, emissiveIntensity: 1.7, roughness: 0.4 });
    box(wing, 0.55, 0.55, 0.1, goldGlow, -0.55, 1.5, 0.3);
    box(wing, 0.55, 0.55, 0.1, goldGlow, 0.55, 1.5, 0.3);
    wing.rotation.y = Math.PI / 2;
    registerStation('expansion', wing, [-18.7, -10.0], 4.6, 1.7);
  }
  {
    const med = new THREE.Group();
    box(med, 2.8, 0.55, 0.95, std(0x4a5556, { roughness: 0.65, metalness: 0.3 }), 0, 0.3, 0);
    box(med, 2.5, 0.18, 0.82, std(0xcfd8d2, { roughness: 0.9 }), 0, 0.72, 0);
    box(med, 0.8, 0.16, 0.5, std(0xe8efe9, { roughness: 0.9 }), 0.85, 0.86, 0);
    box(med, 0.9, 1.7, 0.45, std(0x1b2426, { roughness: 0.5, metalness: 0.4 }), 1.35, 0.95, -0.45);
    cyl(med, 0.07, 0.07, 2.4, steelDark, 0, 1.4, -0.55, 8);
    const green = std(0x3be38d, { emissive: 0x1fd873, emissiveIntensity: 2.2, roughness: 0.4 });
    box(med, 0.6, 0.18, 0.14, green, 0, 2.65, -0.55);
    box(med, 0.18, 0.6, 0.14, green, 0, 2.65, -0.55);
    med.rotation.y = -Math.PI / 2;
    registerStation('medical', med, [-14.5, 9.0], 3.6, 1.6);
  }
  {
    const vip = new THREE.Group();
    const velvet = std(0x54102f, { roughness: 0.9 });
    box(vip, 2.7, 0.85, 0.95, velvet, 0, 0.43, 0);
    box(vip, 2.7, 0.85, 0.26, velvet, 0, 1.28, -0.36);
    box(vip, 0.18, 1.15, 0.18, brass, -1.3, 0.58, 0.52);
    box(vip, 0.18, 1.15, 0.18, brass, 1.3, 0.58, 0.52);
    box(vip, 0.32, 0.05, 0.8, woodDark, -1.3, 0.38, 0.42);
    box(vip, 0.32, 0.05, 0.8, woodDark, 1.3, 0.38, 0.42);
    const vipGlow = std(0xffd27a, { emissive: 0xffb24a, emissiveIntensity: 1.5, roughness: 0.3, metalness: 0.7 });
    box(vip, 2.6, 0.12, 0.16, vipGlow, 0, 2.35, -0.5);
    const rope = std(0xb3262c, { roughness: 0.8 });
    cyl(vip, 0.045, 0.045, 2.3, rope, 0, 1.0, 0.7, 8, 0, 0, Math.PI / 2);
    vip.rotation.y = -Math.PI / 2;
    registerStation('vip', vip, [14.5, 9.0], 3.3, 1.7);
  }

  // ---- Expansion 2: The Mind Room, The Money Room, Tournament Board ----
  {
    const mind = new THREE.Group();
    box(mind, 2.5, 0.8, 1.0, std(0x1b2a3a, { roughness: 0.7 }), 0, 0.4, 0);
    box(mind, 2.7, 0.12, 1.15, wood, 0, 0.86, 0);
    box(mind, 2.2, 0.04, 0.8, std(0x17223a, { roughness: 0.95 }), 0, 0.94, 0);
    box(mind, 0.5, 0.1, 0.36, std(0x3a2a6a, { roughness: 0.8 }), -0.72, 1.02, 0.02);
    box(mind, 0.45, 0.09, 0.32, std(0x6a2a2a, { roughness: 0.8 }), -0.7, 1.12, 0.04, 0, 0.2, 0);
    box(mind, 0.34, 0.1, 0.3, std(0x2a4a3a, { roughness: 0.8 }), 0.72, 1.02, -0.02);
    box(mind, 1.7, 1.0, 0.14, std(0x101826, { roughness: 0.55 }), 0, 2.15, -0.4);
    const mindNeon = std(0x7a5cff, { emissive: 0x6a4cff, emissiveIntensity: 2.2, roughness: 0.4 });
    box(mind, 1.86, 0.1, 0.1, mindNeon, 0, 2.72, -0.32);
    box(mind, 0.12, 1.16, 0.1, mindNeon, -0.92, 2.15, -0.32);
    box(mind, 0.12, 1.16, 0.1, mindNeon, 0.92, 2.15, -0.32);
    box(mind, 0.14, 0.34, 0.05, mindNeon, 0, 2.4, -0.3);
    box(mind, 0.34, 0.12, 0.05, mindNeon, 0.13, 2.58, -0.3);
    box(mind, 0.14, 0.22, 0.05, mindNeon, 0.26, 2.44, -0.3);
    box(mind, 0.14, 0.12, 0.05, mindNeon, 0, 2.16, -0.3);
    mind.rotation.y = Math.PI / 2;
    registerStation('mind', mind, [-13.2, 0.0], 3.9, 1.9);
  }
  {
    const money = new THREE.Group();
    const coinGold = std(0xe0b04a, { roughness: 0.25, metalness: 0.9 });
    const rimGold = std(0x9a6c22, { roughness: 0.35, metalness: 0.85 });
    box(money, 2.5, 0.8, 1.0, std(0x2c2118, { roughness: 0.72 }), 0, 0.4, 0);
    box(money, 2.7, 0.12, 1.15, std(0x6a4a22, { roughness: 0.5, metalness: 0.35 }), 0, 0.86, 0);
    box(money, 2.2, 0.04, 0.8, std(0x3a2a14, { roughness: 0.9 }), 0, 0.94, 0);
    cyl(money, 0.52, 0.52, 0.12, coinGold, 0, 1.48, -0.2, 22, Math.PI / 2, 0, 0);
    cyl(money, 0.58, 0.58, 0.08, rimGold, 0, 1.48, -0.18, 22, Math.PI / 2, 0, 0);
    for (const [cx, cz, n] of [[-0.78, 0.18, 4], [0.78, 0.18, 5], [-0.55, -0.25, 3]]) {
      for (let k = 0; k < n; k++) cyl(money, 0.12, 0.12, 0.05, k % 2 ? rimGold : coinGold, cx, 0.99 + k * 0.05, cz, 14);
    }
    const goldGlow = std(0xffd27a, { emissive: 0xffb24a, emissiveIntensity: 2.1, roughness: 0.35 });
    box(money, 1.7, 0.08, 0.08, goldGlow, 0, 2.55, -0.38);
    box(money, 0.08, 0.95, 0.08, goldGlow, -0.82, 2.08, -0.38);
    box(money, 0.08, 0.95, 0.08, goldGlow, 0.82, 2.08, -0.38);
    box(money, 1.46, 0.34, 0.06, rimGold, 0, 2.05, -0.36);
    money.rotation.y = -Math.PI / 2;
    registerStation('money', money, [13.2, 0.0], 3.9, 1.9);
  }
  {
    const ev = new THREE.Group();
    box(ev, 1.2, 0.85, 0.7, woodDark, 0, 0.42, 0.25);
    box(ev, 2.2, 1.35, 0.16, std(0x15111a, { roughness: 0.55 }), 0, 1.65, -0.12);
    const magenta = std(0xff4fc8, { emissive: 0xff2fb8, emissiveIntensity: 2.0, roughness: 0.4 });
    box(ev, 2.36, 0.1, 0.1, magenta, 0, 2.38, -0.04);
    box(ev, 2.36, 0.1, 0.1, magenta, 0, 0.92, -0.04);
    box(ev, 0.1, 1.46, 0.1, magenta, -1.13, 1.65, -0.04);
    box(ev, 0.1, 1.46, 0.1, magenta, 1.13, 1.65, -0.04);
    const rows = std(0xe8d8b8, { roughness: 0.6 });
    for (let i = 0; i < 4; i++) box(ev, 1.3 - i * 0.18, 0.08, 0.04, rows, 0, 2.06 - i * 0.26, -0.02);
    registerStation('events', ev, [0.0, -8.8], 3.9, 1.7);
  }

  // ---- Expansion 3: The Bar, Surveillance, Owner's Office and Maintenance ----
  {
    // The Bar: a real counter with stools, bottles and a lit sign in the south hall.
    const barG = new THREE.Group();
    const barWood = std(0x4a2c1a, { roughness: 0.65 });
    const brassM = std(0xc58f3a, { roughness: 0.32, metalness: 0.82 });
    box(barG, 3.6, 1.05, 0.75, barWood, 0, 0.52, -0.35);
    box(barG, 3.75, 0.1, 0.95, brassM, 0, 1.08, -0.35);
    box(barG, 3.2, 2.2, 0.3, std(0x2a1710, { roughness: 0.85 }), 0, 1.1, -1.25);
    for (let i = 0; i < 9; i++) {
      const c = [0x2e7a4a, 0xa9782c, 0x8a1f24, 0x4a6a8a, 0x6a2a6a][i % 5];
      cyl(barG, 0.045, 0.055, 0.4, std(c, { roughness: 0.35, emissive: c, emissiveIntensity: 0.12 }), -1.45 + i * 0.36, 1.65 + ((i % 3) * 0.28), -1.06, 8);
    }
    for (let i = 0; i < 4; i++) {
      cyl(barG, 0.2, 0.2, 0.08, std(0x2a1c14), -1.2 + i * 0.8, 0.62, 0.62, 12);
      cyl(barG, 0.06, 0.08, 0.6, steelDark, -1.2 + i * 0.8, 0.32, 0.62, 8);
    }
    const barSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({
      map: canvasTex(512, 128, (g) => {
        g.fillStyle = '#160b07'; g.fillRect(0, 0, 512, 128);
        g.strokeStyle = '#d9a54c'; g.lineWidth = 6; g.strokeRect(4, 4, 504, 120);
        g.fillStyle = '#ffcf7a'; g.font = '900 72px Georgia, serif'; g.textAlign = 'center'; g.fillText('THE BAR', 256, 92);
      }), transparent: true, fog: false,
    }));
    barSign.position.set(0, 3.8, -1.12);
    barG.add(barSign);
    registerStation('bar', barG, [-3.4, 8.8], 2.7, 1.55);

    // Surveillance: a monitor desk with green screens in the east room.
    const survG = new THREE.Group();
    box(survG, 2.3, 0.9, 0.9, std(0x20262b, { roughness: 0.6, metalness: 0.35 }), 0, 0.45, 0);
    for (let i = 0; i < 3; i++) {
      box(survG, 0.58, 0.42, 0.05, std(0x0a1614, { emissive: 0x3be0b0, emissiveIntensity: 0.55, roughness: 0.35 }), -0.65 + i * 0.65, 1.35, 0.15, 0, -0.25 + i * 0.25, 0);
    }
    box(survG, 0.08, 0.5, 0.08, steelDark, -0.5, 1.0, 0.1);
    box(survG, 0.08, 0.5, 0.08, steelDark, 0.5, 1.0, 0.1);
    const survSign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.42), new THREE.MeshBasicMaterial({
      map: canvasTex(512, 112, (g) => {
        g.fillStyle = '#06100e'; g.fillRect(0, 0, 512, 112);
        g.strokeStyle = '#3be0b0'; g.lineWidth = 4; g.strokeRect(3, 3, 506, 106);
        g.fillStyle = '#8fe6c8'; g.font = '900 54px Segoe UI, sans-serif'; g.textAlign = 'center'; g.fillText('SURVEILLANCE', 256, 74);
      }), transparent: true, fog: false,
    }));
    survSign.position.set(0, 2.6, 0);
    survG.add(survSign);
    registerStation('surveillance', survG, [15.7, -2.4], 2.9, 1.35);

    // Owner's Office: a dark locked door on the north-east wall.
    const ownerG = new THREE.Group();
    box(ownerG, 1.5, 2.4, 0.22, std(0x1b0d10, { roughness: 0.55, metalness: 0.25 }), 0, 1.2, 0);
    box(ownerG, 1.7, 2.55, 0.12, std(0x3a2418, { roughness: 0.6 }), 0, 1.28, -0.08);
    box(ownerG, 0.16, 0.24, 0.07, brassM, 0.5, 1.15, 0.14);
    const ownerLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a4a }));
    ownerLight.position.set(0, 2.62, 0.1);
    ownerG.add(ownerLight);
    const ownerSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.3), new THREE.MeshBasicMaterial({
      map: canvasTex(420, 96, (g) => { g.fillStyle = '#170a0c'; g.fillRect(0, 0, 420, 96); g.fillStyle = '#ffd27a'; g.font = '900 40px Georgia, serif'; g.textAlign = 'center'; g.fillText('OWNER', 210, 60); }),
      transparent: true, fog: false,
    }));
    ownerSign.position.set(0, 2.92, 0.02);
    ownerG.add(ownerSign);
    ownerG.rotation.y = -Math.PI / 2;
    registerStation('owner', ownerG, [18.3, -6.9], 3.0, 1.2);

    // Maintenance: a rusted steel door near the Medical Bay.
    const maintG = new THREE.Group();
    box(maintG, 1.7, 2.5, 0.2, std(0x2a2e30, { roughness: 0.8, metalness: 0.4 }), 0, 1.25, 0);
    box(maintG, 1.9, 0.22, 0.3, std(0x3a3f42, { roughness: 0.7, metalness: 0.5 }), 0, 2.5, 0);
    for (const yy of [0.5, 1.0, 1.5, 2.0]) box(maintG, 1.72, 0.06, 0.24, std(0x1b1f20, { roughness: 0.6, metalness: 0.5 }), 0, yy, 0.08);
    box(maintG, 0.14, 0.2, 0.08, brassM, 0.52, 1.2, 0.16);
    cyl(maintG, 0.07, 0.07, 2.8, std(0x4a3a2a, { roughness: 0.6, metalness: 0.5 }), -1.2, 1.5, 0.05, 8);
    const maintSign = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.36), new THREE.MeshBasicMaterial({
      map: canvasTex(460, 90, (g) => {
        g.fillStyle = '#0c0f10'; g.fillRect(0, 0, 460, 90);
        g.strokeStyle = '#8a9490'; g.lineWidth = 4; g.strokeRect(3, 3, 454, 84);
        g.fillStyle = '#cfd8d2'; g.font = '900 38px Segoe UI, sans-serif'; g.textAlign = 'center'; g.fillText('MAINTENANCE', 230, 58);
      }), transparent: true, fog: false,
    }));
    maintSign.position.set(0, 3.08, 0.02);
    maintG.add(maintSign);
    maintG.rotation.y = Math.PI / 2;
    registerStation('maintenance', maintG, [-17.4, 6.8], 3.1, 1.25);
  }

  // ---- Vault decor so every room reads as its own vault ----
  {
    const addShelf = (x, z) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      scene.add(g);
      box(g, 3.8, 3.2, 0.5, woodDark, 0, 1.6, 0);
      box(g, 3.9, 0.14, 0.62, wood, 0, 3.25, 0);
      for (let s = 0; s < 4; s++) {
        box(g, 3.6, 0.06, 0.54, wood, 0, 0.35 + s * 0.75, 0.02);
        for (let i = 0; i < 12; i++) {
          const c = [0x7a5cff, 0x4fc8c8, 0xd9a54c, 0xb3262c, 0x4a7a4a, 0xe0d8c8][(i + s) % 6];
          box(g, 0.2 + ((i * 7 + s) % 3) * 0.03, 0.45 + ((i + s) % 3) * 0.08, 0.34, std(c, { roughness: 0.85 }), -1.55 + i * 0.28, 0.62 + s * 0.75, 0.12, 0, 0, (i % 3 - 1) * 0.04);
        }
      }
      staticBlockers.push({ x, z, r: 1.3 });
    };
    addShelf(-17.8, -4.45);
    addShelf(-17.8, 4.45);
    const addPed = (x, z, color) => {
      cyl(scene, 0.5, 0.65, 0.9, steelDark, x, 0.45, z, 10);
      cyl(scene, 0.16, 0.24, 1.15, steel, x, 0.8, z, 8);
      const glow = std(color, { emissive: color, emissiveIntensity: 1.7, roughness: 0.35 });
      box(scene, 0.52, 0.52, 0.52, glow, x, 1.5, z, 0, 0.6, 0.25);
      staticBlockers.push({ x, z, r: 0.85 });
    };
    addPed(-18.9, -2.9, 0x8a6cff);
    addPed(-18.9, 2.9, 0x6ad8ff);

    const addSafe = (x, z, ry) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      scene.add(g);
      box(g, 1.9, 2.4, 1.1, std(0x3e3a35, { roughness: 0.5, metalness: 0.65 }), 0, 1.2, 0);
      box(g, 1.55, 2.05, 0.1, std(0x282522, { roughness: 0.42, metalness: 0.72 }), 0, 1.2, 0.56);
      const dial = std(0xd9a54c, { roughness: 0.3, metalness: 0.85 });
      cyl(g, 0.2, 0.2, 0.09, dial, 0.25, 1.45, 0.64, 16, Math.PI / 2, 0, 0);
      box(g, 0.07, 0.6, 0.08, dial, -0.35, 1.3, 0.64);
      staticBlockers.push({ x, z, r: 1.25 });
    };
    addSafe(18.7, -3.4, -Math.PI / 2);
    addSafe(18.7, 3.4, -Math.PI / 2);
    for (const [cx, cz, n] of [[16.8, -4.25, 5], [16.8, 4.25, 4]]) {
      for (let k = 0; k < n; k++) {
        cyl(scene, 0.22, 0.22, 0.08, k % 2 ? std(0x9a6c22, { roughness: 0.35, metalness: 0.85 }) : std(0xe0b04a, { roughness: 0.25, metalness: 0.9 }), cx, 0.04 + k * 0.085, cz, 18);
      }
      staticBlockers.push({ x: cx, z: cz, r: 0.65 });
    }

    // North vault props
    box(scene, 1.2, 1.2, 1.2, std(0x3a332a, { roughness: 0.9 }), -5.8, 0.6, -13.2, 0, 0.3, 0);
    box(scene, 0.8, 0.8, 0.8, std(0x4a3220, { roughness: 0.9 }), -5.4, 1.6, -13.1, 0, -0.2, 0);
    staticBlockers.push({ x: -5.7, z: -13.2, r: 1.05 });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) box(scene, 0.6, 0.22, 0.3, std(0xe0b04a, { roughness: 0.25, metalness: 0.88 }), 5.5 + c * 0.62 + r * 0.3, 0.11 + r * 0.23, -13.4, 0, 0.1, 0);
    staticBlockers.push({ x: 6.0, z: -13.4, r: 1.0 });

    // Underground wing crates
    box(scene, 1.3, 1.3, 1.3, std(0x3a332a, { roughness: 0.9 }), -10.4, 0.65, -13.2, 0, 0.25, 0);
    box(scene, 0.7, 0.7, 0.7, std(0x4a3220, { roughness: 0.9 }), -10.3, 1.65, -13.1, 0, -0.2, 0);
    staticBlockers.push({ x: -10.4, z: -13.2, r: 1.05 });
    box(scene, 1.1, 1.1, 1.1, std(0x3a332a, { roughness: 0.9 }), -18.6, 0.55, -6.2, 0, -0.2, 0);
    staticBlockers.push({ x: -18.6, z: -6.2, r: 0.9 });

    // Sniper range wall targets
    const targetTex = canvasTex(256, 256, (g) => {
      g.fillStyle = '#12100e';
      g.fillRect(0, 0, 256, 256);
      for (const [r, col] of [[108, '#e8e2d4'], [86, '#b3262c'], [64, '#e8e2d4'], [42, '#b3262c'], [20, '#f0cf8e']]) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(128, 128, r, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#12100e';
      g.beginPath();
      g.arc(128, 128, 10, 0, Math.PI * 2);
      g.fill();
    });
    for (const tx of [11.2, 16.8]) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.8 }));
      board.position.set(tx, 3.4, -14.86);
      scene.add(board);
      box(scene, 1.65, 1.65, 0.1, std(0x23211e, { roughness: 0.9 }), tx, 3.4, -14.95);
    }
    box(scene, 1.2, 1.0, 1.2, std(0x2c3a2d, { roughness: 0.85 }), 18.6, 0.5, -13.4, 0, 0.35, 0);
    staticBlockers.push({ x: 18.6, z: -13.4, r: 0.95 });

    // Medical bay cabinets and cart
    box(scene, 3.0, 2.4, 0.55, std(0xc8d2cc, { roughness: 0.8 }), -17.6, 1.2, 14.4);
    box(scene, 0.16, 0.9, 0.08, std(0x3be38d, { emissive: 0x1fd873, emissiveIntensity: 1.8, roughness: 0.4 }), -17.6, 1.7, 14.1);
    box(scene, 0.7, 0.16, 0.08, std(0x3be38d, { emissive: 0x1fd873, emissiveIntensity: 1.8, roughness: 0.4 }), -17.6, 1.7, 14.1);
    staticBlockers.push({ x: -17.6, z: 14.4, r: 1.45 });
    box(scene, 1.4, 0.8, 0.7, std(0x8a9490, { roughness: 0.5, metalness: 0.4 }), -10.8, 0.45, 13.8);
    box(scene, 1.1, 0.08, 0.5, std(0x3be38d, { roughness: 0.8 }), -10.8, 0.88, 13.8);
    staticBlockers.push({ x: -10.8, z: 13.8, r: 0.85 });

    // VIP lounge sofa and side table
    const velvet = std(0x54102f, { roughness: 0.9 });
    box(scene, 3.2, 0.55, 1.0, velvet, 14.5, 0.36, 14.1);
    box(scene, 3.2, 1.1, 0.3, velvet, 14.5, 1.0, 14.5);
    for (const sx of [-1.55, 1.55]) box(scene, 0.3, 0.9, 1.0, velvet, 14.5 + sx, 0.62, 14.1);
    staticBlockers.push({ x: 14.5, z: 14.1, r: 1.65 });
    cyl(scene, 0.5, 0.5, 0.08, brass, 18.0, 0.62, 13.7, 16);
    cyl(scene, 0.08, 0.12, 0.6, steelDark, 18.0, 0.3, 13.7, 8);
    cyl(scene, 0.12, 0.14, 0.55, std(0x1b3324, { roughness: 0.3 }), 18.0, 0.92, 13.7, 10);
    staticBlockers.push({ x: 18.0, z: 13.7, r: 0.75 });
    for (const rz of [6.0, 12.0]) {
      cyl(scene, 0.14, 0.18, 0.08, brass, 15.4, 0.04, rz, 12);
      cyl(scene, 0.05, 0.05, 1.05, brass, 15.4, 0.55, rz, 8);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), std(0xffcf7a, { emissive: 0xffb24a, emissiveIntensity: 1.4, roughness: 0.3 }));
      orb.position.set(15.4, 1.15, rz);
      scene.add(orb);
    }

    // Entrance vault lockers and crates
    box(scene, 0.6, 3.0, 2.6, std(0x3a4248, { roughness: 0.6, metalness: 0.4 }), -6.35, 1.5, 13.3);
    for (const lz of [12.7, 13.3, 13.9]) {
      box(scene, 0.06, 2.6, 0.5, steelDark, -6.03, 1.5, lz);
      box(scene, 0.05, 0.18, 0.1, brass, -6.0, 1.5, lz + 0.16);
    }
    staticBlockers.push({ x: -6.3, z: 13.3, r: 1.35 });
    box(scene, 1.2, 1.2, 1.2, std(0x3a332a, { roughness: 0.9 }), 6.1, 0.6, 7.1, 0, 0.3, 0);
    box(scene, 0.75, 0.75, 0.75, std(0x4a3220, { roughness: 0.9 }), 6.0, 1.6, 7.0, 0, -0.2, 0);
    staticBlockers.push({ x: 6.05, z: 7.05, r: 1.0 });
  }

  const labels = document.createElement('div');
  labels.id = 'hub-labels';
  const labelsHost = document.getElementById('labels');
  const labelEls = {};
  const labelDefs = {
    chess: { pos: new THREE.Vector3(0, 2.95, 0.2) },
    poker: { pos: new THREE.Vector3(-4.8, 2.95, -2.8) },
    blackjack: { pos: new THREE.Vector3(4.8, 2.95, -2.8) },
    sniper: { pos: new THREE.Vector3(14.0, 3.15, -10.0) },
    expansion: { pos: new THREE.Vector3(-18.15, 3.7, -10.0) },
    medical: { pos: new THREE.Vector3(-14.5, 3.1, 9.0) },
    vip: { pos: new THREE.Vector3(14.5, 3.1, 9.0) },
    mind: { pos: new THREE.Vector3(-13.2, 3.05, 0.0) },
    money: { pos: new THREE.Vector3(13.2, 3.05, 0.0) },
    events: { pos: new THREE.Vector3(0.0, 3.15, -8.8) },
    bar: { pos: new THREE.Vector3(-3.4, 3.05, 8.8) },
    surveillance: { pos: new THREE.Vector3(15.7, 3.05, -2.4) },
    owner: { pos: new THREE.Vector3(18.1, 3.2, -6.9) },
    maintenance: { pos: new THREE.Vector3(-17.2, 3.35, 6.8) },
  };
  for (const id of Object.keys(labelDefs)) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'station-label';
    el.dataset.id = id;
    el.innerHTML = `<span>${id.toUpperCase()}</span><small>LOADING</small>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      beginStation(id);
    });
    labelsHost.appendChild(el);
    labelEls[id] = { el, pos: labelDefs[id].pos, text: '', sub: '' };
  }

  // ================================================================
  // Living casino: player body, first-person arms, dealers, history wall, remnants and cleaner
  // ================================================================
  const historyWall = createHistoryWall();
  scene.add(historyWall.group);
  const dealerSystem = buildDealers();
  scene.add(dealerSystem.root);
  const cleaner = buildCleaner();
  scene.add(cleaner.group);
  const playerRig = buildPlayerCharacter(getSave());
  scene.add(playerRig.group);
  const viewArms = buildViewArms(getSave());
  camera.add(viewArms.group);
  const livingCrowd = buildLivingCrowd();
  scene.add(livingCrowd.group);
  const hubEl = document.getElementById('hub');
  const eventBannerEl = document.getElementById('living-event');
  let lastEventKey = '';
  let aftermathGroup = null;
  let activeRemnantCache = [];
  let inspecting = false;
  let seat = null;
  let cleanerJob = null;
  let cleanerCheck = 1.5;
  let whisperT = 18;
  const SEAT_LABELS = {
    chess: 'CHESS TABLE', poker: 'POKER & ROULETTE', blackjack: 'BLACKJACK DEN', sniper: 'SNIPER RANGE',
    expansion: 'UNDERGROUND WING', medical: 'MEDICAL BAY', vip: 'VIP LOUNGE', mind: 'THE MIND ROOM',
    money: 'THE MONEY ROOM', events: 'TOURNAMENTS', vault: 'VAULT DOOR',
    bar: 'THE BAR', surveillance: 'SURVEILLANCE', owner: "OWNER'S OFFICE", maintenance: 'MAINTENANCE',
  };
  const hintEl = document.getElementById('hub-hint');
  const rememberEl = document.getElementById('hub-remember');
  const seatCurtain = document.getElementById('seat-curtain');
  const seatCaption = document.getElementById('seat-caption');
  const historyHintEl = document.getElementById('history-hint');

  function updateRememberHud() {
    if (!rememberEl) return;
    const sum = world.worldSummary();
    const st = living.status();
    rememberEl.innerHTML = `<span>CASINO MEMORY · ${sum.active} REMNANTS · ${sum.cleaned} CLEANED</span><span class="${sum.cleanliness > 70 ? 'clean' : 'dirty'}">FLOOR ${sum.cleanliness}% CLEAN · HISTORY ${sum.history} ENTRIES</span><span class="living-line">LIVE: <b>${st.present} PEOPLE</b> · ${st.activeGames} AI GAMES · ${st.reputation.title} · DEBT $${st.debt.total} · STORY CH.${st.chapter} · ${st.clues}/${st.totalClues} CLUES</span>`;
  }

  function updateEventBanner() {
    const L = living.ensure(getSave());
    const ev = L.activeEvent;
    if (hubEl) hubEl.dataset.event = ev?.defId || '';
    if (!eventBannerEl) return;
    const key = ev ? `${ev.id}:${Math.max(0, Math.ceil((ev.endsAt - Date.now()) / 1000))}` : '';
    if (key === lastEventKey) return;
    lastEventKey = key;
    if (ev) {
      const left = Math.max(0, Math.ceil((ev.endsAt - Date.now()) / 1000));
      eventBannerEl.innerHTML = `<b>${ev.title} · ${left}s</b><span>${ev.text}</span>`;
      eventBannerEl.classList.add('on');
    } else {
      eventBannerEl.classList.remove('on');
      eventBannerEl.innerHTML = '';
    }
  }

  function refreshLiving() {
    livingCrowd.sync();
    updateRememberHud();
    updateEventBanner();
  }

  function refreshWorld() {
    const save = getSave();
    playerRig.refresh(save);
    viewArms.refresh(save);
    if (aftermathGroup) scene.remove(aftermathGroup);
    const list = world.remnantList();
    activeRemnantCache = list.filter((r) => !r.cleaned);
    aftermathGroup = buildRemnantsGroup(list);
    scene.add(aftermathGroup);
    historyWall.update(world.historyEntries());
    livingCrowd.sync();
    updateRememberHud();
    updateEventBanner();
  }

  function setInspect(force) {
    const next = typeof force === 'boolean' ? force : !inspecting;
    if (next === inspecting) return inspecting;
    inspecting = next;
    document.body.classList.toggle('inspect-mode', inspecting);
    if (!inspecting) player.pitch = -0.05;
    return inspecting;
  }

  function standUp() {
    seat = null;
    player.seatBlend = 0;
    seatCurtain?.classList.remove('on');
    seatCaption?.classList.remove('on');
  }

  function beginStation(id) {
    if (id === 'vault') { sfx.click(); toggleVault(); return; }
    if (seat) return;
    const st = stations[id];
    if (!st) { onStation(id); return; }
    sfx.click();
    viewArms.triggerReach();
    dealerSystem.react(id, 1.4);
    if (inspecting) setInspect(false);
    const dx = player.x - st.x;
    const dz = player.z - st.z;
    const d = Math.hypot(dx, dz) || 1;
    const r = (st.radius || 1.8) + 0.35;
    const tx = THREE.MathUtils.clamp(st.x + (dx / d) * r, -WALL_X + 1, WALL_X - 1);
    const tz = THREE.MathUtils.clamp(st.z + (dz / d) * r, -WALL_Z + 1, WALL_Z - 1);
    const fx = st.x - tx, fz = st.z - tz;
    seat = { id, t: 0, tx, tz, targetYaw: Math.atan2(-fx, -fz), called: false, dur: 0.85 };
    if (seatCurtain) seatCurtain.classList.add('on');
    if (seatCaption) {
      seatCaption.textContent = `SITTING AT ${SEAT_LABELS[id] || GAME_INFO[id]?.name || id.toUpperCase()}`;
      seatCaption.classList.add('on');
    }
  }

  function animateCleanerWalk(t) {
    const n = cleaner.npc;
    n.legs[0].rotation.x = Math.sin(t * 8) * 0.45;
    n.legs[1].rotation.x = Math.sin(t * 8 + Math.PI) * 0.45;
    n.arms.l.shoulder.rotation.x = 0.25 - Math.sin(t * 8) * 0.2;
    n.torso.position.y = 1.02 + Math.abs(Math.sin(t * 8)) * 0.02;
  }

  function tryStartCleaner(now) {
    if (!active || cleanerJob || inspecting) return;
    const target = world.cleanerCanWork(now);
    if (!target) return;
    world.noteCleaner(now);
    cleanerJob = { target, phase: 'walk', cleanT: 0 };
    cleaner.group.visible = true;
    cleaner.group.position.set(0, 0, 12.6);
    cleaner.group.rotation.y = Math.PI;
    onWhisper?.('A CLEANER COMES OUT OF THE DARK WITH A MOP. "ANOTHER ONE. I WILL GET IT."', 2800);
  }

  function updateCleaner(dt, t) {
    if (!cleanerJob) return;
    const job = cleanerJob;
    const c = cleaner.group;
    if (job.phase === 'walk') {
      const dx = job.target.x - c.position.x;
      const dz = job.target.z - c.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.85) {
        job.phase = 'clean';
        job.cleanT = 0;
        onWhisper?.(`CLEANER: "${world.KIND_LABELS[job.target.kind] || 'MESS'}... THEY ALWAYS LEAVE SOMETHING."`, 2600);
      } else {
        const sp = 1.8;
        c.position.x += (dx / d) * sp * dt;
        c.position.z += (dz / d) * sp * dt;
        c.rotation.y = Math.atan2(dx, dz);
        animateCleanerWalk(t);
      }
    } else {
      job.cleanT += dt;
      const n = cleaner.npc;
      n.torso.rotation.x = 0.32 + Math.sin(t * 7) * 0.08;
      n.arms.r.shoulder.rotation.x = 0.72 + Math.sin(t * 7) * 0.42;
      n.arms.r.elbow.rotation.x = -0.75 - Math.sin(t * 7) * 0.25;
      n.arms.l.shoulder.rotation.x = 0.42 + Math.sin(t * 7 + 1) * 0.24;
      n.head.rotation.x = 0.36;
      if (job.cleanT > 3.4) {
        world.markCleaned(job.target.id);
        refreshWorld();
        cleaner.group.visible = false;
        cleanerJob = null;
      }
    }
    // Real human walk or idle clip; the mop stays in the right hand bone.
    if (cleanerJob) cleaner.npc.tick(dt, { moving: job.phase === 'walk', speed: 1.8 });
  }

  function updateWhisper(dt) {
    whisperT -= dt;
    if (whisperT > 0 || !onWhisper || !active) return;
    whisperT = 24 + Math.random() * 16;
    const rem = activeRemnantCache.find((r) => Math.hypot(r.x - player.x, r.z - player.z) < 5.5);
    if (rem) {
      const lines = [
        `A VOICE IN THE DARK: "${world.KIND_LABELS[rem.kind] || 'AFTERMATH'}... I REMEMBER WHO LEFT IT."`,
        `A VOICE IN THE DARK: "THE VAULT KEEPS ITS RECEIPTS."`,
        `A VOICE IN THE DARK: "THEY STILL HAVEN'T CLEANED OVER THERE."`,
      ];
      onWhisper(lines[Math.floor(Math.random() * lines.length)]);
      return;
    }
    const near = dealerSystem.dealers.find((d) => Math.hypot(d.x - player.x, d.z - player.z) < 6.5);
    if (near?.line) onWhisper(near.line.toUpperCase().slice(0, 150));
  }

  function refreshImmersion() {
    refreshWorld();
  }

  refreshWorld();

  // ================================================================
  // State: built rooms
  // ================================================================
  let builtState = { poker: false, blackjack: false, sniper: false };
  function setBuilt() {
    // Every table is free and always built.
    builtState = { poker: true, blackjack: true, sniper: true };
    for (const id of ['poker', 'blackjack', 'sniper']) {
      const st = stations[id];
      st.group.clear();
      st.group.add(builtGroups[id].clone(true));
      const p = { poker: [-4.8, -2.8], blackjack: [4.8, -2.8], sniper: [14.0, -10.0] }[id];
      st.group.position.set(p[0], 0, p[1]);
      st.group.traverse((o) => { if (o.isMesh) { o.userData.station = id; o.castShadow = true; } });
      st.radius = id === 'sniper' ? 2.0 : 2.15;
    }
    // keep blockers in sync
    blockers.length = 0;
    blockers.push(...staticBlockers);
    blockers.push({ x: 0, z: 0.2, r: 1.7 });
    blockers.push({ x: 4.3, z: 10.8, r: 2.0 });
    for (const id of ['poker', 'blackjack', 'sniper']) {
      const st = stations[id];
      st.x = st.group.position.x;
      st.z = st.group.position.z;
      blockers.push({ x: st.x, z: st.z, r: st.radius });
    }
    for (const id of ['expansion', 'medical', 'vip', 'mind', 'money', 'events']) {
      const st = stations[id];
      blockers.push({ x: st.x, z: st.z, r: st.radius });
    }
    for (const id of ['poker', 'blackjack', 'sniper']) {
      if (lamps[id]) lamps[id].group.visible = true;
    }
    spectators.forEach((s) => { s.npc.group.visible = true; });
    refreshWorld();
  }

  function refreshLabels() {
    const ty = isTycoon();
    const gameStation = (id, label) => {
      if (!ty || isOpen(id)) return [`${label} — PLAY`, ty ? 'OWNED · PLAY FREE' : 'FREE TO PLAY', 'open'];
      const v = VAULT_BY_ID[GAME_TO_VAULT[id]];
      if (v && !vaultOwned(v.id)) return [`${label} — LOCKED`, `${v.name} · BUY VAULT ${formatMoney(v.vaultPrice)}`, 'locked'];
      return [`${label} — LOCKED`, `BUY ${formatMoney(gamePriceOf(id))} IN GAMES`, 'canbuild'];
    };
    const vaultStation = (stationId, openText, openSub) => {
      if (!ty) return [openText, openSub, 'open'];
      const v = VAULTS.find((x) => x.station === stationId);
      if (!v) return [openText, openSub, 'open'];
      if (vaultOwned(v.id)) {
        const owned = v.games.filter((g) => isOpen(g)).length;
        return [`${v.name} — OPEN`, `${owned}/${v.games.length} GAMES OWNED · CLICK`, 'open'];
      }
      if (vaultStatus(v.id) === 'available') return [`${v.name} — FOR SALE`, `BUY VAULT ${formatMoney(v.vaultPrice)} · CLICK`, 'canbuild'];
      return [`${v.name} — LOCKED`, 'FINISH PREVIOUS VAULT FIRST', 'locked'];
    };
    const defs = {
      chess: () => gameStation('chess', 'CHESS TABLE'),
      poker: () => gameStation('poker', 'POKER & ROULETTE'),
      blackjack: () => gameStation('blackjack', 'BLACKJACK DEN'),
      sniper: () => gameStation('sniper', 'SNIPER RANGE'),
      expansion: () => vaultStation('expansion', 'UNDERGROUND WING — OPEN', '14 FREE GAMES · CLICK'),
      medical: () => ['MEDICAL BAY — OPEN', 'HEAL INJURIES · CLICK', 'open'],
      vip: () => vaultStation('vip', 'VIP LOUNGE — OPEN', 'FREE CHAMPIONSHIP · CLICK'),
      mind: () => vaultStation('mind', 'THE MIND ROOM — OPEN', '15 PUZZLES · FREE'),
      money: () => vaultStation('money', 'THE MONEY ROOM — OPEN', '15 COIN GAMES · FREE'),
      events: () => vaultStation('events', 'TOURNAMENTS — OPEN', '6 FREE EVENTS + THE HOUSE'),
      bar: () => ['THE BAR — ENTER', 'RUMORS · DRINKS · HOUSE DEBT', 'open'],
      surveillance: () => ['SURVEILLANCE — ENTER', 'MONITORS · INCIDENT HISTORY', 'open'],
      owner: () => (living.ownerUnlocked() ? ["OWNER'S OFFICE — ENTER", 'THE OWNER IS WAITING', 'open'] : ["OWNER'S OFFICE — LOCKED", 'FIND 2 CLUES FIRST', 'locked']),
      maintenance: () => (living.ensure().story.flags.basementUnlocked ? ['MAINTENANCE — OPEN', 'ABANDONED BASEMENT', 'open'] : ['MAINTENANCE — SEALED', 'BRASS KEY REQUIRED', 'locked']),
    };
    for (const id of Object.keys(defs)) {
      const [text, sub, cls] = defs[id]();
      const entry = labelEls[id];
      if (!entry) continue;
      if (entry.text !== text || entry.sub !== sub) {
        entry.el.querySelector('span').textContent = text;
        entry.el.querySelector('small').textContent = sub;
        entry.text = text;
        entry.sub = sub;
      }
      entry.el.classList.remove('open', 'locked', 'canbuild');
      entry.el.classList.add(cls);
    }
  }

  // ================================================================
  // Vault door animation
  // ================================================================
  let vaultOpen = false;
  let doorT = 0;
  let doorDir = 0;
  function toggleVault(force) {
    const next = typeof force === 'boolean' ? force : !vaultOpen;
    if (next === vaultOpen) return;
    vaultOpen = next;
    doorDir = next ? 1 : -1;
    if (next) {
      sfx.vault();
      onVaultChange(next);
    } else {
      sfx.vault();
      onVaultChange(false);
    }
  }
  let onVaultChange = () => {};
  function setVaultListener(cb) { onVaultChange = cb; }

  // ================================================================
  // Input and interactivity
  // ================================================================
  const keys = new Set();
  let joy = { x: 0, y: 0 };
  let joyPointer = null;
  let dragLook = null;
  let moved = 0;
  let active = false;

  function onKeyDown(e) {
    if (!active) return;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.add('f');
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.add('b');
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.add('l');
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.add('r');
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.add('run');
    else if (e.code === 'KeyV') { if (active) setInspect(); }
    else if (e.code === 'KeyE' || e.code === 'Enter') {
      const st = nearestStation();
      if (st) beginStation(st);
    }
  }
  function onKeyUp(e) {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.delete('f');
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.delete('b');
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.delete('l');
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.delete('r');
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.delete('run');
  }

  const raycaster = new THREE.Raycaster();
  function pickStation(clientX, clientY) {
    const p = canvasLocal(canvas, clientX, clientY);
    const nx = (p.x / Math.max(1, p.w)) * 2 - 1;
    const ny = -(p.y / Math.max(1, p.h)) * 2 + 1;
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    const hits = raycaster.intersectObjects([chessGroup, stations.poker.group, stations.blackjack.group, stations.sniper.group, stations.expansion.group, stations.medical.group, stations.vip.group, stations.mind.group, stations.money.group, stations.events.group, stations.bar.group, stations.surveillance.group, stations.owner.group, stations.maintenance.group, vault, wallsGroup], true);
    for (const h of hits) {
      if (h.object.userData.blocksPick) return null;
      let o = h.object;
      while (o && !o.userData.station) o = o.parent;
      if (o && o.userData.station) return o.userData.station;
      let inVault = false;
      for (let p = h.object; p; p = p.parent) { if (p === vault) { inVault = true; break; } }
      if (inVault && h.distance < 9) return 'vault';
    }
    return null;
  }

  function nearestStation() {
    const dir = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const eye = new THREE.Vector3(player.x, 0, player.z);
    let best = null;
    let bestScore = 0.55;
    for (const id of ['chess', 'poker', 'blackjack', 'sniper', 'expansion', 'medical', 'vip', 'mind', 'money', 'events', 'bar', 'surveillance', 'owner', 'maintenance']) {
      const st = stations[id];
      const dx = st.x - player.x;
      const dz = st.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d > 4.4) continue;
      const dot = (dx * dir.x + dz * dir.z) / (d || 1);
      const score = dot - d * 0.05;
      if (score > bestScore) {
        bestScore = score;
        best = id;
      }
    }
    if (!best) {
      const dz = -WALL_Z + 0.6 - player.z;
      const dx = -player.x;
      const d = Math.hypot(dx, dz);
      if (d < 7 && (-dz * -dir.z + dx * dir.x) / d > 0.75) best = 'vault';
    }
    return best;
  }

  function onPointerDown(e) {
    if (!active) return;
    if (e.target === canvas && e.pointerType !== 'mouse') {
      // touch look drags
    }
    if (dragLook) return;
    dragLook = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
    moved = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  }
  function onPointerMove(e) {
    if (!dragLook || dragLook.id !== e.pointerId) return;
    const dx = e.clientX - dragLook.x;
    const dy = e.clientY - dragLook.y;
    dragLook.x = e.clientX;
    dragLook.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    const d = toAppDelta(dx, dy);
    player.yaw -= d.dx * 0.0036;
    if (!inspecting) player.pitch = THREE.MathUtils.clamp(player.pitch - d.dy * 0.003, -1.35, 1.15);
  }
  function onPointerUp(e) {
    if (!dragLook || dragLook.id !== e.pointerId) return;
    const wasClick = moved < 9;
    dragLook = null;
    if (wasClick) {
      const id = pickStation(e.clientX, e.clientY);
      if (id) beginStation(id);
    }
  }

  // Joystick
  const joyEl = document.getElementById('joystick');
  const knobEl = document.getElementById('joystick-knob');
  function onJoyDown(e) {
    e.preventDefault();
    joyPointer = e.pointerId;
    try { joyEl.setPointerCapture(e.pointerId); } catch {}
    moveJoy(e);
  }
  function moveJoy(e) {
    const r = joyEl.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const d = toAppDelta(dx, dy);
    dx = d.dx; dy = d.dy;
    const len = Math.hypot(dx, dy);
    const max = r.width * 0.36;
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    joy.x = dx / max;
    joy.y = dy / max;
    knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  function onJoyMove(e) {
    if (joyPointer !== e.pointerId) return;
    moveJoy(e);
  }
  function onJoyUp(e) {
    if (joyPointer !== e.pointerId) return;
    joyPointer = null;
    joy = { x: 0, y: 0 };
    knobEl.style.transform = 'translate(0px, 0px)';
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  joyEl.addEventListener('pointerdown', onJoyDown);
  joyEl.addEventListener('pointermove', onJoyMove);
  joyEl.addEventListener('pointerup', onJoyUp);
  joyEl.addEventListener('pointercancel', onJoyUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ================================================================
  // Render loop
  // ================================================================
  let raf = 0;
  let last = 0;
  let clockT = 0;
  let stepAccum = 0;
  let hintTimer = 0;
  const tmpV = new THREE.Vector3();

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function updatePlayer(dt) {
    let f = 0, s = 0;
    if (!seat) {
      if (keys.has('f')) f += 1;
      if (keys.has('b')) f -= 1;
      if (keys.has('l')) s -= 1;
      if (keys.has('r')) s += 1;
      f += -joy.y;
      s += joy.x;
    }
    const len = Math.hypot(f, s);
    const moving = len > 0.05 && !seat;
    const running = moving && keys.has('run');
    const legInj = getSave().injuries?.leg || 0;
    player.moving = moving;
    player.running = running;
    let cx = player.x;
    let cz = player.z;
    if (moving) {
      if (len > 1) { f /= len; s /= len; }
      const moveFactor = Math.max(0.4, 1 - 0.18 * legInj);
      const speed = (running ? 5.4 : 3.3) * moveFactor;
      const sin = Math.sin(player.yaw);
      const cos = Math.cos(player.yaw);
      const nx = player.x + (-sin * f + cos * s) * speed * dt;
      const nz = player.z + (-cos * f - sin * s) * speed * dt;
      const canStand = (x, z) => {
        if (x < -WALL_X + 0.8 || x > WALL_X - 0.8 || z < -WALL_Z + 0.8 || z > WALL_Z - 0.8) return false;
        for (const w of wallRects) {
          if (x > w.x1 - PLAYER_R && x < w.x2 + PLAYER_R && z > w.z1 - PLAYER_R && z < w.z2 + PLAYER_R) return false;
        }
        return true;
      };
      const hitsCircle = (x, z) => {
        for (const b of blockers) {
          const dx = x - b.x;
          const dz = z - b.z;
          if (dx * dx + dz * dz < b.r * b.r) return true;
        }
        return false;
      };
      const free = (x, z) => canStand(x, z) && !hitsCircle(x, z);
      // Move each axis on its own so the player slides along walls and door frames
      if (free(nx, cz)) cx = nx;
      if (free(cx, nz)) cz = nz;
      // If a built table lands on the player, push them out to the side
      for (const b of blockers) {
        const dx = cx - b.x;
        const dz = cz - b.z;
        const d = Math.hypot(dx, dz);
        if (d < b.r) {
          const px = b.x + (dx / (d || 1)) * b.r;
          const pz = b.z + (dz / (d || 1)) * b.r;
          if (canStand(px, pz)) { cx = px; cz = pz; }
          else if (canStand(px, cz)) cx = px;
          else if (canStand(cx, pz)) cz = pz;
        }
      }
      const gait = running ? 11.4 : 7.8;
      player.stepPhase += dt * gait * moveFactor;
      player.bob += dt * gait * moveFactor;
      const stepNow = Math.sin(player.stepPhase);
      if (stepNow < -0.92 && stepAccum <= 0) {
        sfx.step(Math.floor(player.stepPhase / Math.PI) % 2 === 0);
        stepAccum = running ? 0.14 : 0.2;
        if (running) sfx.step(Math.floor(player.stepPhase / Math.PI) % 2 === 1);
      }
      stepAccum -= dt;
    } else {
      player.bob += dt * 1.2;
    }
    player.x = cx;
    player.z = cz;
    const legHurt = legInj > 0;
    const bobY = Math.abs(Math.sin(player.bob)) * (legHurt ? 0.045 : 0.035) + (legHurt ? Math.abs(Math.sin(player.bob * 0.5)) * 0.055 : 0);

    // Third-person body (legs and feet stay visible in first person).
    playerRig.group.position.set(player.x, 0, player.z);
    playerRig.group.rotation.y = player.yaw + Math.PI;
    playerRig.update(dt, { moving, running, inspect: inspecting, legInj, phase: player.stepPhase, t: clockT });
    // Camera-mounted first-person arms.
    viewArms.group.visible = !inspecting;
    viewArms.update(dt, { t: clockT, bob: player.bob, moving, running });

    if (inspecting) {
      const dist = 3.45;
      const bx = THREE.MathUtils.clamp(player.x + Math.sin(player.yaw) * dist, -WALL_X + 0.5, WALL_X - 0.5);
      const bz = THREE.MathUtils.clamp(player.z + Math.cos(player.yaw) * dist, -WALL_Z + 0.5, WALL_Z - 0.5);
      camera.position.set(bx, 2.15 + Math.sin(clockT * 0.8) * 0.02, bz);
      camera.lookAt(player.x, 1.08, player.z);
    } else {
      const seatOff = player.seatBlend * 0.52;
      camera.position.set(player.x, player.y + bobY - seatOff, player.z);
      camera.rotation.set(player.pitch, player.yaw, Math.sin(player.bob * 0.5) * (legHurt ? 0.028 : 0.006));
    }
  }

  function segCrossesRect(px, pz, qx, qz, w) {
    const dx = qx - px;
    const dz = qz - pz;
    let tmin = 0, tmax = 1;
    for (const [p, d, lo, hi] of [[px, dx, w.x1, w.x2], [pz, dz, w.z1, w.z2]]) {
      if (Math.abs(d) < 1e-6) {
        if (p < lo || p > hi) return false;
      } else {
        let t1 = (lo - p) / d;
        let t2 = (hi - p) / d;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return false;
      }
    }
    return true;
  }

  function labelVisibleFromPlayer(pos) {
    const dx = pos.x - player.x;
    const dz = pos.z - player.z;
    if (dx * dx + dz * dz > 15 * 15) return false;
    for (const w of wallRects) if (segCrossesRect(player.x, player.z, pos.x, pos.z, w)) return false;
    return true;
  }

  function updateLabels() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    for (const id of Object.keys(labelEls)) {
      const entry = labelEls[id];
      tmpV.copy(entry.pos).project(camera);
      const onScreen = labelVisibleFromPlayer(entry.pos) && tmpV.z < 1 && tmpV.z > -1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.08;
      // hide labels behind walls, behind the camera, or in another vault
      if (!onScreen) {
        entry.el.classList.add('offscreen');
        continue;
      }
      entry.el.classList.remove('offscreen');
      const x = THREE.MathUtils.clamp((tmpV.x * 0.5 + 0.5) * w, 96, w - 96);
      const y = THREE.MathUtils.clamp((-tmpV.y * 0.5 + 0.5) * h, 84, h - 96);
      entry.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  function updateScene(dt, t) {
    // Guards patrol
    for (const g of guards) {
      const target = g.route[g.idx];
      const dx = target[0] - g.npc.group.position.x;
      const dz = target[1] - g.npc.group.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.12) {
        g.idx = (g.idx + 1) % g.route.length;
      } else {
        g.npc.group.position.x += (dx / d) * g.speed * dt;
        g.npc.group.position.z += (dz / d) * g.speed * dt;
        g.npc.group.rotation.y = Math.atan2(dx, dz);
        g.npc.group.position.y = Math.abs(Math.sin(t * 6 + g.idx)) * 0.03;
      }
      // Guards glance toward the player when close.
      const pdx = player.x - g.npc.group.position.x;
      const pdz = player.z - g.npc.group.position.z;
      const pd = Math.hypot(pdx, pdz);
      const targetHead = pd < 7 ? Math.max(-0.7, Math.min(0.7, Math.atan2(pdx, pdz) - g.npc.group.rotation.y)) : Math.sin(t * 0.4 + g.idx) * 0.25;
      g.npc.head.rotation.y += (targetHead - g.npc.head.rotation.y) * Math.min(1, dt * 3);
    }
    // Spectators sit and react to nearby aftermath, otherwise watch the room.
    for (const s of spectators) {
      if (!s.npc.group.visible) continue;
      let rem = null, rd = 4.5;
      for (const r of activeRemnantCache) {
        const dd = Math.hypot(r.x - s.npc.group.position.x, r.z - s.npc.group.position.z);
        if (dd < rd) { rd = dd; rem = r; }
      }
      if (rem) {
        const ang = Math.atan2(rem.x - s.npc.group.position.x, rem.z - s.npc.group.position.z) - s.npc.group.rotation.y;
        s.npc.head.rotation.y += (Math.max(-0.8, Math.min(0.8, ang)) - s.npc.head.rotation.y) * Math.min(1, dt * 2.2);
        s.npc.head.rotation.x = 0.26;
      } else {
        s.npc.head.rotation.x = 0;
        s.npc.head.rotation.y = Math.sin(t * 0.5 + s.spot.z) * 0.4;
        s.npc.head.position.y += Math.sin(t * 1.4 + s.spot.z) * 0.0006;
      }
    }
    // Smoke drift
    const pos = smokeGeo.attributes.position;
    for (let i = 0; i < smokeCount; i++) {
      const sd = smokeSeed[i];
      let y = pos.getY(i) + sd.sp * dt * 0.35;
      if (y > 6.2) y = 0.4;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(t * 0.12 + sd.ph) * dt * 0.12);
    }
    pos.needsUpdate = true;
    // Beacon spin & pulse
    beacon.userData.beams.forEach((b) => { b.rotation.y = t * 0.8; });
    beaconLight.intensity = 120 + Math.sin(t * 3.2) * 42;
    // Move the light pool to the nearest lamps and flicker them slightly
    updateLampPool(t);
    // Locked-pad beacon pulse
    for (const id of ['poker', 'blackjack', 'sniper']) {
      if (builtState[id]) continue;
      const pad = stations[id].group.children[0];
      if (pad && pad.userData && pad.userData.beacon) {
        pad.userData.beacon.rotation.y = t * 1.2;
        pad.userData.beacon.position.y = 1.4 + Math.sin(t * 2 + 1) * 0.12;
        if (pad.userData.beaconLamp) pad.userData.beaconLamp.material.color.setHex(Math.sin(t * 5) > 0 ? 0xff5540 : 0x551510);
      }
    }
    // Vault door animation
    if (doorDir !== 0) {
      doorT = THREE.MathUtils.clamp(doorT + doorDir * dt * 0.42, 0, 1);
      if ((doorDir > 0 && doorT >= 1) || (doorDir < 0 && doorT <= 0)) doorDir = 0;
    }
    const wheelT = THREE.MathUtils.clamp(doorT * 2.2, 0, 1);
    wheel.rotation.z = wheelT * Math.PI * 3;
    const slide = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp(doorT * 1.6 - 0.55, 0, 1), 0, 1);
    doorGroup.position.x = slide * 5.35;
    doorGroup.position.z = 0.35 - slide * 0.32;
    tunnelLight.intensity = slide * 220;
    tunnel.material.opacity = 1;
    // Seating transition before a game opens.
    if (seat) {
      seat.t = Math.min(1, seat.t + dt / seat.dur);
      const ease = seat.t < 0.5 ? 2 * seat.t * seat.t : 1 - Math.pow(-2 * seat.t + 2, 2) / 2;
      player.x += (seat.tx - player.x) * Math.min(1, dt * 4.2);
      player.z += (seat.tz - player.z) * Math.min(1, dt * 4.2);
      let diff = seat.targetYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 4.5);
      player.seatBlend = ease;
      player.reach = Math.max(player.reach, 1 - seat.t);
      if (seat.t >= 0.66 && !seat.called) { seat.called = true; onStation(seat.id); }
    }
    // Living casino: dealers work the tables, cleaner works, NPCs react to remnants.
    let nearestRem = null, nrd = 6.5;
    for (const r of activeRemnantCache) {
      const dd = Math.hypot(r.x - player.x, r.z - player.z);
      if (dd < nrd) { nrd = dd; nearestRem = r; }
    }
    dealerSystem.update(dt, t, player, nearestRem);
    livingCrowd.update(dt, t, player);
    updateEventBanner();
    updateCleaner(dt, t);
    cleanerCheck -= dt;
    if (cleanerCheck <= 0) { cleanerCheck = 2; tryStartCleaner(Date.now()); }
    updateWhisper(dt);
    if (historyHintEl) {
      const hx = 6.76 - player.x, hz = 12.8 - player.z;
      const hd = Math.hypot(hx, hz);
      const dirx = -Math.sin(player.yaw), dirz = -Math.cos(player.yaw);
      const facing = hd > 0.1 && (hx * dirx + hz * dirz) / hd > 0.05;
      historyHintEl.classList.toggle('on', hd < 5 && facing && !seat);
    }
    // Camera and labels
    updatePlayer(dt);
    updateLabels();
    // Hint text based on nearest station
    hintTimer -= dt;
    if (hintTimer <= 0 && active) {
      hintTimer = 0.2;
      const near = nearestStation();
      if (hintEl) {
        if (seat) hintEl.textContent = 'SITTING DOWN…';
        else if (inspecting) hintEl.textContent = 'INSPECTION MODE — drag to turn the character · WASD to walk · V to return';
        else if (near === 'vault') hintEl.textContent = 'VAULT DOOR — click it or press E to open / close';
        else if (near) hintEl.textContent = `Press E to sit down: ${SEAT_LABELS[near] || GAME_INFO[near]?.name || near}`;
        else hintEl.textContent = 'Explore the basement — WASD walk · SHIFT run · drag to look · V inspect body · E interact · HOUSE opens the living floor';
      }
    }
  }

  function loop(now) {
    if (!active) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    clockT += dt;
    updateScene(dt, clockT);
    renderer.render(scene, camera);
  }

  function enter() {
    active = true;
    standUp();
    if (inspecting) setInspect(false);
    refreshWorld();
    resize();
    last = performance.now();
    raf = requestAnimationFrame(loop);
    // Keep the player where they stood, so leaving a table returns them to that vault.
    if (player.z < -WALL_Z + 0.8 || player.z > WALL_Z - 0.8 || player.x < -WALL_X + 0.8 || player.x > WALL_X - 0.8) {
      player.x = 0;
      player.z = 13.2;
      player.yaw = 0;
      player.pitch = -0.05;
    }
  }
  function leave() {
    active = false;
    cancelAnimationFrame(raf);
    standUp();
  }

  // initial setup
  setBuilt({});
  resize();

  return {
    enter,
    leave,
    setBuilt,
    refreshLabels,
    refreshBoard: drawBoard,
    toggleVault,
    isVaultOpen: () => vaultOpen,
    setVaultListener,
    resize,
    camera,
    renderer,
    player,
    toggleInspect: () => setInspect(),
    isInspecting: () => inspecting,
    standUp,
    refreshImmersion,
    refreshWorld,
    refreshLiving,
    reactAt: (station, sec) => dealerSystem.react(station, sec),
  };
}
