// Sniper Duel: cover-based 3D shooting with destructible walls. Win: +$250.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { toAppDelta } from './orientation.js';

const PAYOUT = 250;
const AI_HP = 100;
const PLAYER_HP = 100;

const DIFFS = {
  beginner: { label: 'BEGINNER', reaction: 2.1, acc: 0.2, rest: [2.6, 4.2], dmg: 20 },
  experienced: { label: 'EXPERIENCED', reaction: 1.5, acc: 0.32, rest: [2.0, 3.4], dmg: 26 },
  expert: { label: 'EXPERT', reaction: 1.05, acc: 0.44, rest: [1.4, 2.6], dmg: 32 },
  legendary: { label: 'LEGENDARY', reaction: 0.7, acc: 0.58, rest: [0.95, 1.8], dmg: 38 },
};

const MATERIALS = {
  drywall: { hp: 34, color: 0xc6b9a2, rough: 0.95, metal: 0.02 },
  wood: { hp: 58, color: 0x7b5030, rough: 0.85, metal: 0.02 },
  brick: { hp: 92, color: 0x8a4030, rough: 0.9, metal: 0.03 },
  concrete: { hp: 145, color: 0x8c8880, rough: 0.92, metal: 0.04 },
  steel: { hp: 320, color: 0x4b535c, rough: 0.38, metal: 0.8 },
};

const BARRIER_X = [-3.4, 0, 3.4];
const PLAYER_COVER_X = [-4.0, -2.0, 0, 2.0, 4.0];

function makeTex(draw, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function floorTexture() {
  return makeTex((g, w, h) => {
    g.fillStyle = '#34302c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const s = Math.random() > 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${s},${s},${s},${0.02 + Math.random() * 0.05})`;
      g.beginPath();
      g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 18, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
}

function wallTexture() {
  return makeTex((g, w, h) => {
    g.fillStyle = '#49433d';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      const s = Math.random() > 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${s},${s},${s},${0.015 + Math.random() * 0.045})`;
      g.beginPath();
      g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 30, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = 3;
    for (let y = 0; y <= h; y += 86) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
}

export function mountSniper(stage, ctx) {
  let difficultyKey = 'experienced';
  let diff = DIFFS[difficultyKey];
  let running = false;
  let ended = false;
  let raf = 0;
  let last = 0;
  const timers = new Set();
  const cleanupFns = [];
  let sensitivity = 1;

  stage.innerHTML = `
    <div class="sn-wrap" id="sn-wrap">
      <canvas id="sn-canvas"></canvas>
      <div class="sn-scope-overlay"></div>
      <div class="sn-crosshair"></div>
      <div class="sn-damage" id="sn-damage"></div>
      <div class="sn-hud">
        <div class="sn-top">
          <div class="sn-vitals">
            <div class="sn-label">YOUR HEALTH <span id="sn-hp-num">100</span></div>
            <div class="sn-bar hp"><i id="sn-hp-bar"></i></div>
            <div class="sn-label">YOUR COVER <span id="sn-cover-num">100%</span></div>
            <div class="sn-bar cover"><i id="sn-cover-bar"></i></div>
            <div class="sn-label">ENEMY SNIPER <span id="sn-ai-num">100</span></div>
            <div class="sn-bar ai"><i id="sn-ai-bar"></i></div>
          </div>
          <div>
            <div class="sn-ammo" id="sn-ammo">AMMO 5 / 5</div>
            <div class="sn-keys">WASD / A D move · C hold cover · Q E peek<br/>Click canvas aim · Left click fire · Z scope<br/>R reload · F fire (fallback)</div>
            <div class="sn-keys" style="pointer-events:auto">SENS <input id="sn-sens" type="range" min="0.4" max="2.5" step="0.1" value="1" style="width:84px;vertical-align:middle;accent-color:#d9a54c"/></div>
          </div>
        </div>
        <div class="sn-msg" id="sn-msg"></div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div class="sn-hint">Break the enemy wall with shots. Hold COVER to hide. Peek with Q / E or step out to fire.</div>
          <div class="sn-controls" id="sn-controls">
            <button class="btn-outline" data-hold="left" type="button">◀</button>
            <button class="btn-outline" data-hold="right" type="button">▶</button>
            <button class="btn-outline" data-hold="cover" type="button">COVER</button>
            <button class="btn-outline" data-hold="peekL" type="button">PEEK L</button>
            <button class="btn-outline" data-hold="peekR" type="button">PEEK R</button>
            <button class="btn-primary" data-act="fire" type="button">FIRE</button>
            <button class="btn-outline" data-act="scope" type="button">SCOPE</button>
            <button class="btn-outline" data-act="reload" type="button">RELOAD</button>
          </div>
        </div>
      </div>
      <div id="sn-overlay"></div>
    </div>
  `;
  const wrap = stage.querySelector('#sn-wrap');
  const canvas = stage.querySelector('#sn-canvas');
  const overlay = stage.querySelector('#sn-overlay');
  const el = (id) => stage.querySelector('#' + id);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    overlay.innerHTML = `<div class="sn-result"><div class="result-card lose"><h2>NO WEBGL</h2><p>This device cannot render the sniper range.</p><button class="btn-primary" id="sn-fail-back">BACK TO VAULT</button></div></div>`;
    overlay.querySelector('#sn-fail-back').onclick = () => ctx.exit();
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050404);
  scene.fog = new THREE.FogExp2(0x070404, 0.03);
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.05, 90);
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 1.62, 9);

  // ---------------- Range environment ----------------
  const floorTex = floorTexture();
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(4, 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 34), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9, color: 0x9a938b }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0);
  scene.add(floor);

  const wallTex = wallTexture();
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(3, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, color: 0x9b938a });
  const mkWall = (w, h, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  };
  mkWall(18, 6.2, 0, 3.1, -15, 0);
  mkWall(18, 6.2, 0, 3.1, 12, Math.PI);
  mkWall(27, 6.2, -9, 3.1, -1.5, Math.PI / 2);
  mkWall(27, 6.2, 9, 3.1, -1.5, -Math.PI / 2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 27), new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 6.2, -1.5);
  scene.add(ceil);
  // Ribs and pillars along the range
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x2b2c2e, roughness: 0.5, metalness: 0.55 });
  for (let z = -13; z <= 10; z += 4.2) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(18, 0.42, 0.5), ribMat);
    rib.position.set(0, 5.95, z);
    scene.add(rib);
    for (const x of [-8.4, 8.4]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.75, 6.2, 0.75), new THREE.MeshStandardMaterial({ color: 0x383431, roughness: 0.9 }));
      p.position.set(x, 3.1, z);
      scene.add(p);
    }
  }
  // Distance markers and side lights
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x17140f });
  for (const [z, label] of [[-3, '10M'], [-7, '14M'], [4, '4M']]) {
    const signTex = makeTex((g, w, h) => {
      g.fillStyle = '#0e0c0a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d9a54c';
      g.lineWidth = 8;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#f0cf8e';
      g.font = '900 64px "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, w / 2, h / 2);
    }, 256, 128);
    for (const x of [-8.3, 8.3]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
      sign.position.set(x + (x < 0 ? 0.4 : -0.4), 2.8, z);
      sign.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(sign);
    }
  }
  void stripMat;

  scene.add(new THREE.AmbientLight(0x4a4340, 1.15));
  scene.add(new THREE.HemisphereLight(0x5a4c48, 0x120c0a, 0.6));
  const rangeLights = [];
  for (const [x, y, z, color, intensity] of [
    [0, 4.9, 3.5, 0xffb066, 45],
    [0, 4.9, -2.5, 0xff8a5a, 40],
    [0, 4.9, -8.5, 0xff5030, 34],
    [-6, 3.2, -0.5, 0xff3020, 14],
    [6, 3.2, -0.5, 0xff3020, 14],
  ]) {
    const l = new THREE.PointLight(color, intensity, 20, 1.7);
    l.position.set(x, y, z);
    scene.add(l);
    rangeLights.push({ l, base: intensity, ph: Math.random() * 9 });
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 0.32, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x2a231e, side: THREE.DoubleSide }));
    housing.position.set(x, y + 0.15, z);
    scene.add(housing);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color }));
    bulb.position.set(x, y + 0.05, z);
    scene.add(bulb);
  }

  // Dust particles
  const dustCount = 120;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 17;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 5;
    dustPos[i * 3 + 2] = -14 + Math.random() * 24;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xb8a58e, size: 0.055, transparent: true, opacity: 0.35, depthWrite: false }));
  scene.add(dust);

  // ---------------- AI cover barriers ----------------
  const aiBlocks = [];
  const aiBlockMeshes = [];
  const rebarGroup = new THREE.Group();
  scene.add(rebarGroup);
  const blockGeo = new THREE.BoxGeometry(0.88, 0.7, 0.46);
  const layout = [
    ['drywall', 'wood'],
    ['brick', 'concrete'],
    ['concrete', 'steel'],
  ];
  for (let b = 0; b < 3; b++) {
    for (let c = 0; c < 2; c++) {
      for (let r = 0; r < 3; r++) {
        const type = layout[b][c];
        const def = MATERIALS[type];
        const mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: def.rough, metalness: def.metal });
        mat.color.multiplyScalar(0.88 + Math.random() * 0.22);
        const mesh = new THREE.Mesh(blockGeo, mat);
        const x = BARRIER_X[b] + (c ? 0.45 : -0.45);
        const y = 0.36 + r * 0.72;
        mesh.position.set(x, y, -3);
        mesh.userData.block = true;
        scene.add(mesh);
        const block = { mesh, hp: def.hp, maxHp: def.hp, type, barrier: b, col: c, row: r, x, y, z: -3 };
        aiBlocks.push(block);
        aiBlockMeshes.push(mesh);
        // Material detail: mortar/plank lines via slight edge bars
        if (type === 'wood') {
          const plank = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.48), new THREE.MeshStandardMaterial({ color: 0x4b2d17, roughness: 0.9 }));
          plank.position.set(x, y - 0.16, -3);
          mesh.add(plank);
          plank.position.set(0, -0.16, 0);
        } else if (type === 'brick') {
          for (const yy of [-0.18, 0.16]) {
            const line = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.48), new THREE.MeshStandardMaterial({ color: 0x5e2a20 }));
            line.position.set(0, yy, 0);
            mesh.add(line);
          }
        } else if (type === 'steel') {
          const plate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.4, metalness: 0.8 }));
          plate.position.set(0, 0.26, 0);
          mesh.add(plate);
          for (const sx of [-0.34, 0.34]) {
            const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), new THREE.MeshStandardMaterial({ color: 0x8b959e, metalness: 0.9, roughness: 0.3 }));
            rivet.position.set(sx, -0.26, 0.24);
            mesh.add(rivet);
          }
        }
      }
    }
  }

  // ---------------- Player cover wall ----------------
  const playerBlocks = [];
  const pBlockGeo = new THREE.BoxGeometry(1.92, 0.58, 0.42);
  for (let c = 0; c < PLAYER_COVER_X.length; c++) {
    const isSteel = c === 0 || c === 4;
    const def = isSteel ? MATERIALS.steel : MATERIALS.concrete;
    for (let r = 0; r < 2; r++) {
      const mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: def.rough, metalness: def.metal });
      mat.color.multiplyScalar(0.9 + Math.random() * 0.16);
      const mesh = new THREE.Mesh(pBlockGeo, mat);
      const x = PLAYER_COVER_X[c];
      const y = 0.33 + r * 0.6;
      const z = 6.35;
      mesh.position.set(x, y, z);
      scene.add(mesh);
      playerBlocks.push({ mesh, hp: def.hp, maxHp: def.hp, type: isSteel ? 'steel' : 'concrete', col: c, row: r, x, y, z });
    }
  }

  // ---------------- AI sniper ----------------
  const aiGroup = new THREE.Group();
  scene.add(aiGroup);
  const aiMats = {
    coat: new THREE.MeshStandardMaterial({ color: 0x241c19, roughness: 0.9 }),
    pants: new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.92 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xc08a63, roughness: 0.75 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0e0d0c, roughness: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: 0x7e1618, roughness: 0.7 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3b4148, roughness: 0.35, metalness: 0.8 }),
  };
  const addBox = (parent, w, h, d, mat, x, y, z, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    m.rotation.y = ry;
    parent.add(m);
    return m;
  };
  // legs (behind wall), torso, head, cap, arms + rifle
  for (const s of [-1, 1]) addBox(aiGroup, 0.17, 0.72, 0.2, aiMats.pants, s * 0.13, 0.42, 0);
  addBox(aiGroup, 0.56, 0.66, 0.34, aiMats.coat, 0, 1.07, 0);
  addBox(aiGroup, 0.4, 0.26, 0.05, aiMats.red, 0, 1.16, 0.19);
  addBox(aiGroup, 0.24, 0.3, 0.24, aiMats.skin, 0, 1.56, 0);
  addBox(aiGroup, 0.31, 0.11, 0.3, aiMats.dark, 0, 1.74, 0);
  addBox(aiGroup, 0.28, 0.04, 0.2, aiMats.dark, 0, 1.69, 0.23);
  for (const s of [-1, 1]) {
    addBox(aiGroup, 0.15, 0.52, 0.17, aiMats.coat, s * 0.35, 1.1, 0.18, -0.75, s * 0.2);
  }
  // rifle held forward toward player (+z)
  const aiRifle = new THREE.Group();
  aiRifle.position.set(0.12, 1.26, 0.42);
  aiGroup.add(aiRifle);
  addBox(aiRifle, 0.07, 0.1, 1.15, aiMats.metal, 0, 0, 0.25);
  addBox(aiRifle, 0.1, 0.15, 0.4, aiMats.dark, 0, -0.02, -0.35);
  addBox(aiRifle, 0.06, 0.2, 0.3, aiMats.dark, 0, 0.14, 0.15);
  const aiMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  aiMuzzle.position.set(0, 0.02, 0.87);
  aiMuzzle.visible = false;
  aiRifle.add(aiMuzzle);

  // Generous invisible hitboxes for raycasting
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  const aiHeadHit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.42), hitMat);
  aiHeadHit.position.set(0, 1.58, 0);
  aiHeadHit.userData.aiPart = 'head';
  const aiBodyHit = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.05, 0.56), hitMat);
  aiBodyHit.position.set(0, 1.02, 0);
  aiBodyHit.userData.aiPart = 'body';
  aiGroup.add(aiHeadHit, aiBodyHit);
  const aiHitMeshes = [aiHeadHit, aiBodyHit];

  // Muzzle flash light near AI
  const aiFlash = new THREE.PointLight(0xffc27a, 0, 14, 1.8);
  scene.add(aiFlash);

  // ---------------- Player viewmodel ----------------
  const viewModel = new THREE.Group();
  camera.add(viewModel);
  scene.add(camera);
  {
    const vmBody = new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: 0.45, metalness: 0.65 });
    const vmWood = new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.72 });
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.6), vmWood);
    stock.position.set(0.1, -0.05, 0.28);
    viewModel.add(stock);
    const recv = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.42), vmBody);
    recv.position.set(0, 0.02, -0.12);
    viewModel.add(recv);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.95, 10), vmBody);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, -0.75);
    viewModel.add(barrel);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.44, 12), vmBody);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.16, -0.14);
    viewModel.add(scope);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.043, 12), new THREE.MeshBasicMaterial({ color: 0x1b3746 }));
    lens.position.set(0, 0.16, 0.085);
    viewModel.add(lens);
    viewModel.position.set(0.27, -0.27, -0.5);
    viewModel.rotation.set(0.02, -0.06, 0.02);
  }

  // ---------------- Impact helpers ----------------
  const holes = [];
  const holeGeo = new THREE.CircleGeometry(0.055, 8);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x0d0b09, transparent: true, opacity: 0.9 });
  function addHole(x, y, z, faceZ) {
    const h = new THREE.Mesh(holeGeo, holeMat);
    h.position.set(x, y, z);
    h.rotation.y = faceZ > 0 ? 0 : Math.PI;
    h.scale.setScalar(0.8 + Math.random() * 0.6);
    scene.add(h);
    holes.push(h);
    if (holes.length > 46) {
      const old = holes.shift();
      scene.remove(old);
    }
  }
  const debris = [];
  const debrisGeo = new THREE.BoxGeometry(1, 1, 1);
  function spawnDebris(x, y, z, color, count, power = 1) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(debrisGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
      const s = 0.04 + Math.random() * 0.08;
      m.scale.set(s * (0.6 + Math.random()), s * (0.5 + Math.random()), s * (0.6 + Math.random()));
      m.position.set(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.5, z + 0.1);
      m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2.6 * power, 1 + Math.random() * 2.4 * power, 0.6 + Math.random() * 2.2 * power);
      m.userData.life = 0.8 + Math.random() * 0.5;
      scene.add(m);
      debris.push(m);
    }
  }
  const tracers = [];
  const tracerMat = new THREE.LineBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.85 });
  function spawnTracer(from, to) {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const line = new THREE.Line(geo, tracerMat.clone());
    line.userData.life = 0.09;
    scene.add(line);
    tracers.push(line);
  }

  // ---------------- AI state ----------------
  const ai = {
    hp: AI_HP,
    barrier: 1,
    baseX: BARRIER_X[1],
    peekSide: 0,
    peekT: 0,
    state: 'hidden',
    timer: 2.4,
    lean: 0,
    leanTarget: 0,
    z: -4.35,
    lastKnownX: 0,
    hitFlash: 0,
  };

  function aiBarrierHealth(b) {
    let hp = 0;
    for (const bl of aiBlocks) if (bl.barrier === b && bl.hp > 0) hp += bl.hp;
    return hp;
  }
  function aiBlockAtBarrier(b) {
    return aiBlocks.filter((bl) => bl.barrier === b && bl.hp > 0).length;
  }

  function pickAiBarrier() {
    // Prefer intact barriers, with some randomness so the AI does not camp one spot.
    const scores = [0, 1, 2].map((b) => ({
      b,
      score: aiBarrierHealth(b) + (Math.random() * 90 - 30) + (b === ai.barrier ? 45 : 0),
    }));
    scores.sort((a, c) => c.score - a.score);
    return scores[0].b;
  }

  // ---------------- Player / input state ----------------
  const keys = new Set();
  const state = {
    playerX: 0,
    targetFov: 55,
    scoped: false,
    covered: false,
    coverHeld: false,
    peekL: false,
    peekR: false,
    ammo: 5,
    magSize: 5,
    reloading: false,
    reloadT: 0,
    cooldown: 0,
    recoil: 0,
    moving: false,
    walked: 0,
    yaw: 0,
    pitch: 0,
    hp: PLAYER_HP,
    lockWanted: false,
  };
  let lookPointer = null;
  let lookMoved = 0;

  function isScoped() {
    return state.scoped;
  }
  function setMsg(text, ms = 1600) {
    const m = el('sn-msg');
    m.textContent = text;
    m.classList.add('show');
    const t = setTimeout(() => { timers.delete(t); m.classList.remove('show'); }, ms);
    timers.add(t);
  }

  // ---------------- UI updates ----------------
  function updateHud() {
    el('sn-hp-num').textContent = String(Math.max(0, Math.round(state.hp)));
    el('sn-hp-bar').style.width = `${Math.max(0, state.hp)}%`;
    el('sn-ai-num').textContent = String(Math.max(0, Math.round(ai.hp)));
    el('sn-ai-bar').style.width = `${Math.max(0, ai.hp)}%`;
    el('sn-ammo').textContent = state.reloading ? 'RELOADING…' : `AMMO ${state.ammo} / ${state.magSize}`;
    // cover at current column
    const col = nearestCoverCol();
    let hp = 0, max = 0;
    for (const b of playerBlocks) {
      if (b.col === col) {
        max += b.maxHp;
        hp += Math.max(0, b.hp);
      }
    }
    const pct = max ? Math.round((hp / max) * 100) : 0;
    el('sn-cover-num').textContent = `${pct}%`;
    el('sn-cover-bar').style.width = `${pct}%`;
    wrap.classList.toggle('scoped', state.scoped);
    const scopeBtn = wrap.querySelector('[data-act="scope"]');
    if (scopeBtn) scopeBtn.classList.toggle('active', state.scoped);
    const coverBtn = wrap.querySelector('[data-hold="cover"]');
    if (coverBtn) coverBtn.classList.toggle('active', state.coverHeld);
  }

  function nearestCoverCol() {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < PLAYER_COVER_X.length; i++) {
      const d = Math.abs(PLAYER_COVER_X[i] - state.playerX);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  // ---------------- Damage ----------------
  function damageAiBlock(block, dmg) {
    block.hp -= dmg;
    addHole(block.x + (Math.random() - 0.5) * 0.4, block.y + (Math.random() - 0.5) * 0.3, block.z + 0.245, 1);
    spawnDebris(block.x, block.y, block.z + 0.2, block.mesh.material.color.getHex(), 6, 0.7);
    sfx.hit();
    if (block.hp <= 0) destroyAiBlock(block);
  }

  function destroyAiBlock(block) {
    scene.remove(block.mesh);
    const ai2 = aiBlockMeshes.indexOf(block.mesh);
    if (ai2 >= 0) aiBlockMeshes.splice(ai2, 1);
    const bi = aiBlocks.indexOf(block);
    if (bi >= 0) aiBlocks.splice(bi, 1);
    spawnDebris(block.x, block.y, block.z + 0.2, block.mesh.material.color.getHex(), 18, 1.25);
    // Exposed rebar in stronger materials
    if (block.type === 'concrete' || block.type === 'brick' || block.type === 'steel') {
      const rust = new THREE.MeshStandardMaterial({ color: 0x6e3b25, roughness: 0.85, metalness: 0.4 });
      const n = block.type === 'steel' ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const h = 0.55 + Math.random() * 0.35;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, h, 5), rust);
        rod.position.set(block.x + (i - (n - 1) / 2) * 0.24, block.y + (Math.random() - 0.5) * 0.2, block.z + 0.05 * (Math.random() - 0.5));
        rod.rotation.z = (Math.random() - 0.5) * 0.35;
        rebarGroup.add(rod);
      }
    }
    if (block.barrier === ai.barrier && aiBlockAtBarrier(block.barrier) === 0) {
      setMsg('COVER DESTROYED — THE SNIPER IS EXPOSED', 2200);
    }
  }

  function damagePlayerBlock(block, dmg) {
    block.hp -= dmg;
    addHole(block.x + (Math.random() - 0.5) * 0.9, block.y + (Math.random() - 0.5) * 0.3, block.z - 0.22, -1);
    spawnDebris(block.x, block.y, block.z - 0.15, block.mesh.material.color.getHex(), 6, 0.7);
    if (block.hp <= 0) {
      scene.remove(block.mesh);
      const i = playerBlocks.indexOf(block);
      if (i >= 0) playerBlocks.splice(i, 1);
      spawnDebris(block.x, block.y, block.z - 0.15, block.mesh.material.color.getHex(), 16, 1.1);
      setMsg('YOUR COVER IS BREAKING — MOVE TO A NEW POSITION', 2200);
    }
  }

  function damagePlayer(dmg, reason = 'HIT') {
    if (ended) return;
    state.hp -= dmg;
    const vig = el('sn-damage');
    vig.classList.add('on');
    const t = setTimeout(() => { timers.delete(t); vig.classList.remove('on'); }, 240);
    timers.add(t);
    sfx.hit();
    sfx.pain();
    setMsg(`${reason} −${Math.round(dmg)} HP`, 1400);
    updateHud();
    if (state.hp <= 0) endDuel(false, 'You were hit behind cover. The range goes dark.');
  }

  function damageAI(dmg, part) {
    ai.hp -= dmg;
    ai.hitFlash = 1;
    spawnDebris(aiGroup.position.x, 1.2 + Math.random() * 0.4, aiGroup.position.z - 0.1, 0x8c1414, 8, 0.65);
    sfx.hit();
    if (part === 'head') setMsg('HEADSHOT!', 1400);
    else setMsg(`HIT — ${Math.round(dmg)} DAMAGE`, 1100);
    updateHud();
    if (ai.hp <= 0) {
      sfx.pain();
      spawnDebris(aiGroup.position.x, 1.1, aiGroup.position.z - 0.1, 0x8c1414, 16, 0.9);
      endDuel(true, 'The enemy sniper is down.');
    } else {
      // Getting shot makes the AI relocate sooner.
      ai.state = 'recover';
      ai.timer = 0.25;
    }
  }

  // ---------------- Shooting ----------------
  const raycaster = new THREE.Raycaster();
  function playerFire() {
    if (!running || ended) return;
    if (state.reloading) return;
    if (state.cooldown > 0) return;
    if (state.covered) {
      setMsg('RELEASE COVER TO FIRE', 900);
      return;
    }
    if (state.ammo <= 0) {
      startReload();
      return;
    }
    state.ammo -= 1;
    state.cooldown = 1.05;
    state.recoil = 1;
    sfx.sniper();
    // The shot reveals your position to the AI.
    ai.lastKnownX = state.playerX;
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const targets = [...aiBlockMeshes, ...aiHitMeshes];
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length) {
      const h = hits[0];
      if (h.object.userData.aiPart) {
        const part = h.object.userData.aiPart;
        damageAI(part === 'head' ? 100 : 52, part);
      } else {
        const block = aiBlocks.find((b) => b.mesh === h.object);
        if (block) {
          const coverDmg = block.type === 'steel' ? 72 : block.type === 'concrete' ? 95 : 130;
          damageAiBlock(block, coverDmg);
        }
      }
    } else {
      // Miss: dust puff on the back wall
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const dist = Math.abs((dir.z || 0.001)) > 0.05 ? (-15 - camera.position.z) / dir.z : 20;
      const px = camera.position.x + dir.x * dist;
      const py = camera.position.y + dir.y * dist;
      spawnDebris(px, py, -14.9, 0x8b8378, 5, 0.5);
    }
    updateHud();
  }

  function startReload() {
    if (state.reloading || state.ammo === state.magSize) return;
    state.reloading = true;
    state.reloadT = 1.5;
    sfx.reload();
    updateHud();
  }

  // ---------------- AI behaviour ----------------
  function aiFire() {
    if (!running || ended) return;
    const from = new THREE.Vector3(aiGroup.position.x + (ai.peekSide || 0) * 0.35, 1.4, -3.65);
    const muzzlePos = from.clone();
    aiMuzzle.getWorldPosition(muzzlePos);
    aiMuzzle.visible = true;
    aiFlash.position.copy(muzzlePos);
    aiFlash.intensity = 22;
    sfx.gunshot();
    const setMuzzleOff = setTimeout(() => { timers.delete(setMuzzleOff); aiMuzzle.visible = false; aiFlash.intensity = 0; }, 70);
    timers.add(setMuzzleOff);

    const col = nearestCoverCol();
    const colBlocks = playerBlocks.filter((b) => b.col === col && b.hp > 0);
    if (state.covered && colBlocks.length) {
      // Bullets chew through your cover wall
      const block = colBlocks[colBlocks.length - 1 - Math.floor(Math.random() * colBlocks.length)];
      spawnTracer(muzzlePos, new THREE.Vector3(block.x + (Math.random() - 0.5) * 0.4, block.y, block.z));
      damagePlayerBlock(block, diff.dmg);
      updateHud();
      return;
    }
    // Player is exposed (or cover is gone)
    const guessX = ai.lastKnownX;
    const wrongSpot = Math.abs(state.playerX - guessX) > 1.15;
    let chance = diff.acc;
    if (state.covered) chance *= 0.55; // crouched with no cover left
    if (state.peekL || state.peekR) chance *= 0.62;
    if (state.moving) chance *= 0.72;
    if (wrongSpot) chance *= 0.28;
    const vestX = (Math.random() - 0.5) * 1.8;
    if (Math.random() < chance) {
      spawnTracer(muzzlePos, new THREE.Vector3(state.playerX, 1.35, 8.9));
      damagePlayer(diff.dmg + Math.random() * 6, 'SNIPED');
    } else {
      spawnTracer(muzzlePos, new THREE.Vector3(guessX + vestX + (wrongSpot ? 0.9 * Math.sign(state.playerX - guessX || 1) : 0), 1.2 + Math.random() * 0.5, 8.9));
      spawnDebris(state.playerX + vestX * 0.6, 1.2, 6.15, 0x8b8378, 3, 0.5);
    }
  }

  function updateAi(dt) {
    // AIM the AI body along its current barrier
    ai.lean += (ai.leanTarget - ai.lean) * Math.min(1, dt * 7);
    const targetX = ai.baseX + ai.lean;
    aiGroup.position.x += (targetX - aiGroup.position.x) * Math.min(1, dt * 9);
    aiGroup.position.z = ai.z;
    // Face the player
    aiGroup.rotation.y = Math.atan2(camera.position.x - aiGroup.position.x, camera.position.z - aiGroup.position.z);
    aiGroup.visible = true; // body is hidden naturally behind the cover blocks
    if (!running || ended) return;
    ai.timer -= dt;
    if (ai.state === 'hidden') {
      ai.leanTarget = 0;
      // Relocate to another barrier while hidden if current cover is weak or by chance
      const currentHp = aiBarrierHealth(ai.barrier);
      const wantMove = currentHp <= 0 || Math.random() < dt * 0.18;
      if ((wantMove && Math.abs(ai.baseX - aiGroup.position.x) < 0.05) || ai.barrier === -1) {
        const nb = pickAiBarrier();
        if (nb !== ai.barrier) {
          ai.barrier = nb;
          ai.baseX = BARRIER_X[nb];
        }
      }
      if (ai.timer <= 0) {
        ai.barrier = pickAiBarrier();
        ai.baseX = BARRIER_X[ai.barrier];
        ai.peekSide = Math.random() < 0.5 ? -1 : 1;
        ai.leanTarget = ai.peekSide * 1.22;
        ai.state = 'peek';
        ai.timer = diff.reaction;
        // While peeking, the AI sees the player if not fully behind cover
        if (!state.covered || !playerBlocks.some((b) => b.col === nearestCoverCol())) {
          ai.lastKnownX = state.playerX;
        } else {
          ai.lastKnownX = state.playerX + (Math.random() - 0.5) * 0.5;
        }
      }
    } else if (ai.state === 'peek') {
      if (ai.timer <= 0) {
        aiFire();
        ai.state = 'recover';
        ai.timer = 0.45;
      }
    } else if (ai.state === 'recover') {
      if (ai.timer <= 0) {
        ai.leanTarget = 0;
        ai.state = 'hidden';
        ai.timer = diff.rest[0] + Math.random() * (diff.rest[1] - diff.rest[0]);
      }
    }
    // Visual hit flash: tint red briefly
    if (ai.hitFlash > 0) {
      ai.hitFlash = Math.max(0, ai.hitFlash - dt * 4);
      aiMats.coat.emissive = new THREE.Color(0x5a0808);
      aiMats.coat.emissiveIntensity = ai.hitFlash * 0.8;
    } else {
      aiMats.coat.emissiveIntensity = 0;
    }
  }

  // ---------------- Input ----------------
  function onKeyDown(e) {
    if (!running || ended) return;
    const c = e.code;
    if (c === 'KeyA' || c === 'ArrowLeft') keys.add('left');
    else if (c === 'KeyD' || c === 'ArrowRight') keys.add('right');
    else if (c === 'KeyC' || c === 'ShiftLeft' || c === 'ShiftRight') state.coverHeld = true;
    else if (c === 'KeyQ') state.peekL = true;
    else if (c === 'KeyE') state.peekR = true;
    else if (c === 'KeyR') startReload();
    else if (c === 'KeyZ') { state.scoped = !state.scoped; sfx.click(); }
    else if (c === 'KeyF' || c === 'Enter') playerFire();
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
  }
  function onKeyUp(e) {
    const c = e.code;
    if (c === 'KeyA' || c === 'ArrowLeft') keys.delete('left');
    else if (c === 'KeyD' || c === 'ArrowRight') keys.delete('right');
    else if (c === 'KeyC' || c === 'ShiftLeft' || c === 'ShiftRight') state.coverHeld = false;
    else if (c === 'KeyQ') state.peekL = false;
    else if (c === 'KeyE') state.peekR = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  cleanupFns.push(() => window.removeEventListener('keydown', onKeyDown), () => window.removeEventListener('keyup', onKeyUp));

  function applyLook(dx, dy) {
    const zoom = camera.fov / 55;
    const s = 0.0021 * sensitivity * zoom;
    state.yaw -= dx * s;
    state.pitch = THREE.MathUtils.clamp(state.pitch - dy * s, -0.7, 0.7);
  }
  function onPointerDown(e) {
    if (!running || ended) return;
    if (e.target !== canvas) return;
    if (e.pointerType === 'mouse' && e.button === 0) {
      if (document.pointerLockElement === canvas) {
        playerFire();
        return;
      }
      // First click grabs the mouse; if pointer lock is unavailable fall back to firing after drag check.
      if (canvas.requestPointerLock) {
        try {
          const p = canvas.requestPointerLock();
          if (p && p.catch) p.catch(() => { state.lockWanted = false; });
        } catch { /* fallback drag */ }
        state.lockWanted = true;
        return;
      }
      playerFire();
      return;
    }
    if (e.pointerType !== 'mouse') {
      lookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      lookMoved = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
  }
  function onPointerMove(e) {
    if (document.pointerLockElement === canvas) {
      const md = toAppDelta(e.movementX || 0, e.movementY || 0);
      applyLook(md.dx, md.dy);
      return;
    }
    if (lookPointer && lookPointer.id === e.pointerId) {
      const dx = e.clientX - lookPointer.x;
      const dy = e.clientY - lookPointer.y;
      lookPointer.x = e.clientX;
      lookPointer.y = e.clientY;
      lookMoved += Math.abs(dx) + Math.abs(dy);
      const d = toAppDelta(dx, dy);
      applyLook(d.dx * 1.15, d.dy * 1.15);
    }
  }
  function onPointerUp(e) {
    if (lookPointer && lookPointer.id === e.pointerId) {
      lookPointer = null;
    }
  }
  function onMouseDownLocked(e) {
    if (document.pointerLockElement === canvas) {
      if (e.button === 0) playerFire();
      else if (e.button === 2) { state.scoped = !state.scoped; sfx.click(); }
    }
  }
  function onContextMenu(e) { if (e.target === canvas) e.preventDefault(); }
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);
  document.addEventListener('mousedown', onMouseDownLocked);
  cleanupFns.push(
    () => canvas.removeEventListener('pointerdown', onPointerDown),
    () => canvas.removeEventListener('pointermove', onPointerMove),
    () => canvas.removeEventListener('pointerup', onPointerUp),
    () => canvas.removeEventListener('pointercancel', onPointerUp),
    () => canvas.removeEventListener('contextmenu', onContextMenu),
    () => document.removeEventListener('mousedown', onMouseDownLocked),
  );

  // Touch/click buttons
  wrap.querySelectorAll('[data-hold]').forEach((btn) => {
    const key = btn.dataset.hold;
    const set = (v) => {
      if (key === 'left') { v ? keys.add('left') : keys.delete('left'); }
      else if (key === 'right') { v ? keys.add('right') : keys.delete('right'); }
      else if (key === 'cover') state.coverHeld = v;
      else if (key === 'peekL') state.peekL = v;
      else if (key === 'peekR') state.peekR = v;
      btn.classList.toggle('active', v);
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); try { btn.setPointerCapture(e.pointerId); } catch {} });
    btn.addEventListener('pointerup', () => set(false));
    btn.addEventListener('pointercancel', () => set(false));
    btn.addEventListener('pointerleave', () => { if (document.pointerLockElement !== canvas) set(false); });
  });
  wrap.querySelector('[data-act="fire"]')?.addEventListener('click', () => playerFire());
  wrap.querySelector('[data-act="scope"]')?.addEventListener('click', () => { if (running && !ended) { state.scoped = !state.scoped; sfx.click(); } });
  wrap.querySelector('[data-act="reload"]')?.addEventListener('click', () => startReload());
  el('sn-sens').addEventListener('input', (e) => { sensitivity = Number(e.target.value) || 1; });

  // ---------------- Overlays ----------------
  function showIntro() {
    overlay.innerHTML = `
      <div class="sn-result">
        <div class="result-card" style="width:min(560px,calc(94 * var(--vw, 1vw)))">
          <div class="kicker">SNIPER RANGE · COVER AND KILL</div>
          <h2>DUEL SETUP</h2>
          <p>Move along your wall. Hold COVER to hide. Peek with Q / E or step out to fire. Bullets break walls:
            drywall breaks first, reinforced steel almost never. Break the enemy barrier or catch a peek. First to drop the other wins.</p>
          <div class="diff-row" id="sn-diffs">
            ${Object.entries(DIFFS).map(([k, d]) => `<button type="button" class="btn-outline diff-btn ${k === difficultyKey ? 'gold' : ''}" data-diff="${k}">${d.label}</button>`).join('')}
          </div>
          <div class="mg-small" style="margin:12px 0">Win: +$${PAYOUT}. Desktop: click the range to lock your mouse. Mobile: drag to aim and use the buttons.</div>
          <div class="mg-actions">
            <button class="btn-primary" id="sn-start" type="button">BEGIN DUEL</button>
            <button class="btn-outline" id="sn-back" type="button">BACK TO VAULT</button>
          </div>
        </div>
      </div>
    `;
    overlay.querySelectorAll('[data-diff]').forEach((b) => {
      b.onclick = () => {
        difficultyKey = b.dataset.diff;
        diff = DIFFS[difficultyKey];
        overlay.querySelectorAll('[data-diff]').forEach((x) => x.classList.toggle('gold', x === b));
        sfx.click();
      };
    });
    overlay.querySelector('#sn-start').onclick = () => { overlay.innerHTML = ''; startDuel(); };
    overlay.querySelector('#sn-back').onclick = () => ctx.exit();
  }

  function showResult(won, detail) {
    ended = true;
    running = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
    const box = document.createElement('div');
    box.className = 'sn-result';
    box.innerHTML = `
      <div class="result-card ${won ? '' : 'lose'}" style="width:min(460px,calc(94 * var(--vw, 1vw)))">
        <div class="kicker">SNIPER RANGE</div>
        <h2>${won ? 'TARGET DOWN' : 'YOU ARE DOWN'}</h2>
        <p>${detail}</p>
        <div class="result-payout">${won ? `+$${PAYOUT} EARNED` : 'NO PAYOUT'}</div>
        <div class="mg-actions">
          <button class="btn-primary" id="sn-again" type="button">DUEL AGAIN</button>
          <button class="btn-outline" id="sn-leave" type="button">BACK TO VAULT</button>
        </div>
      </div>
    `;
    overlay.innerHTML = '';
    overlay.appendChild(box);
    box.querySelector('#sn-again').onclick = () => { overlay.innerHTML = ''; resetDuel(); showIntro(); };
    box.querySelector('#sn-leave').onclick = () => ctx.exit();
  }

  function endDuel(won, detail) {
    if (ended) return;
    ended = true;
    running = false;
    if (won) {
      ctx.record('sniper', true, PAYOUT);
      sfx.win();
    } else {
      ctx.record('sniper', false, 0);
      sfx.lose();
    }
    const t = setTimeout(() => { timers.delete(t); showResult(won, detail); }, won ? 650 : 900);
    timers.add(t);
    updateHud();
  }

  // ---------------- Reset & loop ----------------
  function resetBlocks() {
    // Restore AI wall to full HP
    for (const b of aiBlocks) {
      if (!aiBlockMeshes.includes(b.mesh)) {
        scene.add(b.mesh);
        aiBlockMeshes.push(b.mesh);
      }
      b.hp = b.maxHp;
    }
    // AI blocks may have been spliced out when destroyed: rebuild list from scene? Simplest:
    if (aiBlocks.length < 18) {
      // Remove leftover rebar and rebuild destroyed blocks
      while (rebarGroup.children.length) rebarGroup.remove(rebarGroup.children[0]);
      const existing = new Set(aiBlocks.map((b) => `${b.barrier}-${b.col}-${b.row}`));
      for (let b = 0; b < 3; b++) for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
        const key = `${b}-${c}-${r}`;
        if (!existing.has(key)) {
          const type = layout[b][c];
          const def = MATERIALS[type];
          const mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: def.rough, metalness: def.metal });
          const mesh = new THREE.Mesh(blockGeo, mat);
          const x = BARRIER_X[b] + (c ? 0.45 : -0.45);
          const y = 0.36 + r * 0.72;
          mesh.position.set(x, y, -3);
          scene.add(mesh);
          const block = { mesh, hp: def.hp, maxHp: def.hp, type, barrier: b, col: c, row: r, x, y, z: -3 };
          aiBlocks.push(block);
          aiBlockMeshes.push(mesh);
        }
      }
    }
    // Restore player wall
    const existingP = new Set(playerBlocks.map((b) => `${b.col}-${b.row}`));
    for (let c = 0; c < PLAYER_COVER_X.length; c++) for (let r = 0; r < 2; r++) {
      const key = `${c}-${r}`;
      if (!existingP.has(key)) {
        const isSteel = c === 0 || c === 4;
        const def = isSteel ? MATERIALS.steel : MATERIALS.concrete;
        const mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: def.rough, metalness: def.metal });
        const mesh = new THREE.Mesh(pBlockGeo, mat);
        const x = PLAYER_COVER_X[c];
        const y = 0.33 + r * 0.6;
        mesh.position.set(x, y, 6.35);
        scene.add(mesh);
        playerBlocks.push({ mesh, hp: def.hp, maxHp: def.hp, type: isSteel ? 'steel' : 'concrete', col: c, row: r, x, y, z: 6.35 });
      }
    }
    for (const b of playerBlocks) b.hp = b.maxHp;
    for (const h of holes) scene.remove(h);
    holes.length = 0;
    for (const d of debris) scene.remove(d);
    debris.length = 0;
    for (const t of tracers) scene.remove(t);
    tracers.length = 0;
    ai.peekSide = 0;
    ai.lean = 0;
    ai.leanTarget = 0;
    ai.barrier = 1;
    ai.baseX = BARRIER_X[1];
    ai.state = 'hidden';
    ai.timer = 2.2;
    aiGroup.position.set(BARRIER_X[1], 0, ai.z);
  }

  function resetDuel() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    resetBlocks();
    ai.hp = AI_HP;
    ai.lastKnownX = 0;
    state.playerX = 0;
    state.yaw = 0;
    state.pitch = 0;
    state.scoped = false;
    state.covered = false;
    state.coverHeld = false;
    state.peekL = false;
    state.peekR = false;
    state.ammo = state.magSize;
    state.reloading = false;
    state.reloadT = 0;
    state.cooldown = 0;
    state.recoil = 0;
    state.hp = PLAYER_HP;
    state.moving = false;
    keys.clear();
    ended = false;
    running = false;
    updateHud();
  }

  function startDuel() {
    ended = false;
    running = true;
    last = performance.now();
    setMsg('DUEL START — FIND THE ENEMY SNIPER', 2000);
    updateHud();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  cleanupFns.push(() => window.removeEventListener('resize', resize));

  function update(dt, t) {
    // Player movement
    let move = 0;
    if (keys.has('left')) move -= 1;
    if (keys.has('right')) move += 1;
    const prevX = state.playerX;
    if (running && !ended && move !== 0) {
      const speed = state.scoped ? 1.7 : 3.4;
      state.playerX = THREE.MathUtils.clamp(state.playerX + move * speed * dt, -4.4, 4.4);
    }
    state.moving = Math.abs(state.playerX - prevX) > 0.0002;
    if (state.moving) {
      state.walked += dt * 7;
      if (Math.sin(state.walked) < -0.9 && Math.sin(state.walked - dt * 7) >= -0.9) sfx.step();
    }
    state.covered = state.coverHeld;
    // Peek lean offsets
    const peek = (state.peekR ? 1 : 0) - (state.peekL ? 1 : 0);
    // Camera target
    let eyeY = 1.62;
    let eyeX = state.playerX + peek * 0.62;
    let roll = peek * 0.045;
    if (state.covered) { eyeY = 1.04; eyeX = state.playerX; roll = 0; }
    else if (peek !== 0) { eyeY = 1.38; }
    state.recoil = Math.max(0, state.recoil - dt * 3.4);
    const recoilPitch = state.recoil * 0.05;
    const bob = state.moving ? Math.abs(Math.sin(state.walked)) * 0.028 : 0;
    // Reload dip
    let dip = 0;
    if (state.reloading) {
      state.reloadT -= dt;
      dip = Math.sin(THREE.MathUtils.clamp(1 - state.reloadT / 1.5, 0, 1) * Math.PI) * 0.16;
      if (state.reloadT <= 0) {
        state.reloading = false;
        state.ammo = state.magSize;
        sfx.chip();
        updateHud();
      }
    }
    camera.position.set(eyeX, eyeY + bob - dip, 9);
    camera.rotation.set(state.pitch + recoilPitch, state.yaw, roll);
    // FOV zoom
    const targetFov = state.scoped ? 14 : 55;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
    camera.updateProjectionMatrix();
    viewModel.visible = !state.scoped && camera.fov > 34;
    viewModel.position.y = -0.27 - dip * 0.8;
    viewModel.rotation.x = 0.02 - state.recoil * 0.06;
    // cooldown
    if (state.cooldown > 0) state.cooldown = Math.max(0, state.cooldown - dt);
    // Dust drift
    const dp = dustGeo.attributes.position;
    for (let i = 0; i < dustCount; i++) {
      dp.setY(i, dp.getY(i) + dt * 0.05);
      if (dp.getY(i) > 5.6) dp.setY(i, 0.4);
      dp.setX(i, dp.getX(i) + Math.sin(t * 0.2 + i) * dt * 0.05);
    }
    dp.needsUpdate = true;
    // flicker lights
    for (const rl of rangeLights) rl.l.intensity = rl.base * (0.9 + Math.sin(t * 6 + rl.ph) * 0.06) * (Math.random() > 0.99 ? 0.35 : 1);
    // AI
    updateAi(dt);
    // Debris physics
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.userData.life -= dt;
      d.userData.v.y -= 7.5 * dt;
      d.position.addScaledVector(d.userData.v, dt);
      d.rotation.x += dt * 5;
      d.rotation.y += dt * 3;
      if (d.position.y < 0.03) { d.position.y = 0.03; d.userData.v.multiplyScalar(0.3); d.userData.v.y = 0; }
      if (d.userData.life <= 0) {
        scene.remove(d);
        debris.splice(i, 1);
      }
    }
    // Tracers
    for (let i = tracers.length - 1; i >= 0; i--) {
      const tr = tracers[i];
      tr.userData.life -= dt;
      tr.material.opacity = Math.max(0, tr.userData.life / 0.09) * 0.85;
      if (tr.userData.life <= 0) {
        scene.remove(tr);
        tr.geometry.dispose();
        tr.material.dispose();
        tracers.splice(i, 1);
      }
    }
    updateHud();
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    update(dt, now / 1000);
    renderer.render(scene, camera);
  }

  // initial
  resetBlocks();
  aiGroup.position.set(BARRIER_X[1], 0, ai.z);
  resize();
  // Render one frame behind the intro
  camera.position.set(0, 1.62, 9);
  renderer.render(scene, camera);
  showIntro();
  raf = requestAnimationFrame(loop);

  return () => {
    running = false;
    ended = true;
    cancelAnimationFrame(raf);
    raf = 0;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    for (const fn of cleanupFns) { try { fn(); } catch {} }
    if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
    renderer.dispose();
  };
}
