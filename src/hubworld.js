// Living casino objects: detailed low-poly humans, first-person arms, player body,
// actual 3D aftermath remnants, cleaners and the persistent history wall.
import * as THREE from 'three';
import { gamblerFor, getGambler } from './gamblers.js';
import { themeFor } from './roomthemes.js';
import { KIND_LABELS, historyEntries } from './world.js';
import { makeHuman, buildViewArms, applyCharacterState } from './humans.js';
export { makeHuman, buildViewArms, applyCharacterState };

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.08, ...opts });

function boxMesh(parent, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cylMesh(parent, rt, rb, h, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function sphereMesh(parent, r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// Full third-person player body plus visible first-person legs in the hub.
export function buildPlayerCharacter(save = {}) {
  const npc = makeHuman({
    accessories: true, model: 'businessMan', coat: 0x2b2320, trousers: 0x1b1918, shirt: 0x2f2520,
    skin: 0xc4916d, hair: 0x1a120e, accent: 0xc58f3a, firstPersonLegs: true,
  });
  const { group, head, torso, arms, legs } = npc;
  function refresh(s = save) {
    applyCharacterState(npc, s);
  }
  refresh(save || {});
  function update(dt, st = {}) {
    const t = st.t || 0;
    const moving = Boolean(st.moving);
    const running = Boolean(st.running);
    const inspect = Boolean(st.inspect);
    const legHurt = (st.legInj || 0) > 0;
    const speed = st.speed || (moving ? (running ? 4.6 : 2.2) : 0);
    const phase = st.phase || 0;
    // Real human clips drive the walk and run; slow the legs when a leg injury is active.
    npc.setFirstPerson(!inspect);
    head.rotation.x = Math.sin(t * 1.1) * 0.015;
    torso.position.y = 1.02 + (moving ? Math.abs(Math.sin(phase)) * 0.025 : Math.sin(t * 1.5) * 0.006);
    torso.rotation.x = running ? 0.12 : moving ? 0.04 : 0.01;
    npc.tick(dt, { moving, running, speed: legHurt ? speed * 0.55 : speed });
    void legs; void arms;
  }
  return { npc, group, head, torso, arms, legs, refresh, update };
}

// ============================================================
// Persistent 3D aftermath remnants
// ============================================================
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let cache = null;
function propsCache() {
  if (cache) return cache;
  const blood = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const blobs = [[128, 132, 76, 58], [78, 112, 38, 30], [174, 148, 46, 34], [132, 82, 34, 28], [94, 176, 30, 22], [186, 102, 22, 18]];
    for (const [x, y, rx, ry] of blobs) {
      const grd = g.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
      grd.addColorStop(0, 'rgba(108,8,12,0.95)');
      grd.addColorStop(0.72, 'rgba(86,5,9,0.82)');
      grd.addColorStop(1, 'rgba(60,2,4,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = 'rgba(115,8,12,0.85)';
      g.beginPath();
      g.ellipse(40 + i * 20, 58 + (i % 3) * 52, 4 + (i % 4), 3 + (i % 3), 0.4, 0, Math.PI * 2);
      g.fill();
    }
  });
  const bullet = canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = 64, cy = 64;
    const grd = g.createRadialGradient(cx, cy, 2, cx, cy, 44);
    grd.addColorStop(0, 'rgba(8,5,5,1)');
    grd.addColorStop(0.35, 'rgba(20,10,10,0.95)');
    grd.addColorStop(0.62, 'rgba(70,45,35,0.55)');
    grd.addColorStop(1, 'rgba(40,30,25,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(10,6,6,0.85)';
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const r = 22 + (i % 3) * 16;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
      g.lineTo(cx + Math.cos(a + 0.12) * r, cy + Math.sin(a + 0.12) * r);
      g.stroke();
    }
  });
  const cardFace = canvasTex(128, 180, (g, w, h) => {
    g.fillStyle = '#efe7d6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9bca4'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#a51d22'; g.font = '900 32px Georgia, serif'; g.textAlign = 'left';
    g.fillText('A', 16, 40);
    g.font = '900 62px Georgia, serif'; g.textAlign = 'center';
    g.fillText('♥', w / 2, h / 2 + 24);
    g.font = '900 32px Georgia, serif'; g.textAlign = 'left';
    g.fillText('A', 16, h - 18);
  });
  const dieFace = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#efe7d2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b9aa90'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#7a0f12';
    for (const [x, y] of [[34, 34], [94, 34], [64, 64], [34, 94], [94, 94]]) {
      g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill();
    }
  });
  const sheet = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9c0ad'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,55,45,0.3)'; g.lineWidth = 4;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 36, 0); g.lineTo(i * 36 + 40, h); g.stroke(); }
    g.fillStyle = 'rgba(96,8,12,0.86)';
    g.beginPath(); g.ellipse(140, 150, 70, 52, 0.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(80, 96, 28, 20, 0.5, 0, Math.PI * 2); g.fill();
  });
  cache = { blood, bullet, cardFace, dieFace, sheet };
  return cache;
}

function decal(parent, tex, size, x, z, rot = 0, opacity = 0.9) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = rot;
  m.position.set(x, 0.014, z);
  parent.add(m);
  return m;
}

// Build a real 3D remnant object from a persistent aftermath record.
export function makeRemnantObject(entry) {
  const C = propsCache();
  const g = new THREE.Group();
  g.position.set(entry.x, 0, entry.z);
  g.rotation.y = entry.rot || 0;
  g.scale.setScalar(entry.s || 1);
  g.userData.remnantId = entry.id;
  g.userData.kind = entry.kind;
  const cleaned = Boolean(entry.cleaned);
  const kind = entry.kind;

  if (cleaned) {
    // Cleaned areas leave subtle traces: faint blood, pale bullet residue or dust.
    if (['blood', 'bloodtrail', 'body', 'glass', 'bottle'].includes(kind)) decal(g, C.blood, 1.15, 0, 0, entry.rot || 0, 0.2);
    else if (kind === 'bullet') decal(g, C.bullet, 0.34, 0, 0, (entry.rot || 0) + 0.3, 0.35);
    else {
      const dust = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), new THREE.MeshBasicMaterial({ color: 0x3a3330, transparent: true, opacity: 0.2, depthWrite: false }));
      dust.rotation.x = -Math.PI / 2; dust.position.y = 0.012; g.add(dust);
    }
    return g;
  }

  const skin = std(0xd2a27d, { roughness: 0.68 });
  const bloodM = std(0x7a0f12, { roughness: 0.42 });
  const leather = std(0x2a1d16, { roughness: 0.62 });
  if (kind === 'finger') {
    decal(g, C.blood, 0.5, 0, 0, 0, 0.85);
    const finger = new THREE.Group();
    finger.position.set(0, 0.07, 0);
    finger.rotation.z = 0.6;
    cylMesh(finger, 0.026, 0.032, 0.19, skin, 0, 0.06, 0, 0, 0, Math.PI / 2, 8);
    cylMesh(finger, 0.02, 0.022, 0.09, skin, 0.13, 0.06, 0, 0, 0, Math.PI / 2 - 0.55, 8);
    sphereMesh(finger, 0.033, bloodM, -0.075, 0.06, 0, 1, 0.85, 1);
    const nail = boxMesh(finger, 0.045, 0.008, 0.032, std(0xe6c7b0, { roughness: 0.5 }), 0.135, 0.105, 0);
    void nail;
    g.add(finger);
  } else if (kind === 'blood') {
    decal(g, C.blood, 1.7, 0, 0, entry.rot || 0, 0.92);
    sphereMesh(g, 0.18, bloodM, 0.32, 0.016, 0.1, 1.6, 0.05, 1.1);
  } else if (kind === 'bloodtrail') {
    for (let i = 0; i < 5; i++) {
      const fx = -0.65 + i * 0.32;
      const fp = decal(g, C.blood, 0.34, fx, (i % 2 ? 0.12 : -0.12), (i % 2 ? 0.2 : -0.22), 0.8);
      fp.scale.set(0.8, 1.35, 1);
    }
  } else if (kind === 'shoe') {
    boxMesh(g, 0.17, 0.1, 0.34, leather, 0, 0.075, 0.06, 0, 0.3, 0.08);
    boxMesh(g, 0.18, 0.035, 0.35, std(0x0f0d0c, { roughness: 0.7 }), 0, 0.02, 0.06, 0, 0.3, 0.08);
    boxMesh(g, 0.14, 0.18, 0.15, leather, 0, 0.15, -0.1, 0.2, 0.3, 0.08);
    decal(g, C.blood, 0.55, 0.1, 0.18, 0.2, 0.6);
  } else if (kind === 'bullet') {
    decal(g, C.bullet, 0.62, 0, 0, entry.rot || 0, 0.95);
    const shell = cylMesh(g, 0.016, 0.016, 0.075, std(0xc89a45, { roughness: 0.3, metalness: 0.85 }), 0.18, 0.04, 0.2, Math.PI / 2, 0.4, 0);
    shell.castShadow = false;
  } else if (kind === 'body') {
    decal(g, C.blood, 2.3, 0, 0, 0, 0.9);
    const bodyG = new THREE.Group();
    bodyG.rotation.y = 0.3;
    g.add(bodyG);
    // Prone covered body under a stained sheet.
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 1.72), new THREE.MeshStandardMaterial({ map: C.sheet, roughness: 0.93 }));
    sheet.position.set(0, 0.15, 0);
    sheet.rotation.y = 0.05;
    sheet.castShadow = true;
    bodyG.add(sheet);
    sphereMesh(bodyG, 0.17, std(0xbba98c, { roughness: 0.9 }), 0, 0.18, 0.76, 1, 0.75, 1.05);
    // Visible shoes under the sheet.
    for (const s of [-1, 1]) boxMesh(bodyG, 0.14, 0.1, 0.27, std(0x14110f, { roughness: 0.6 }), s * 0.15, 0.06, -0.9);
    // Splatter across the sheet and floor.
    for (const [x, z, r] of [[0.2, 0.3, 0.14], [-0.24, 0.6, 0.09], [0.08, -0.2, 0.11]]) {
      const sp = sphereMesh(bodyG, r, bloodM, x, 0.26, z, 1.4, 0.18, 1.1);
      sp.castShadow = false;
    }
  } else if (kind === 'debris') {
    for (let i = 0; i < 8; i++) {
      const a = i * 1.7;
      const r = 0.12 + (i % 3) * 0.14;
      const chunk = boxMesh(g, 0.18 + (i % 3) * 0.07, 0.09 + (i % 2) * 0.08, 0.15 + (i % 2) * 0.06, std(i % 2 ? 0x7a766e : 0x5c5852, { roughness: 0.95 }), Math.cos(a) * r, 0.06 + (i % 4) * 0.02, Math.sin(a) * r, 0.1 * i, a, 0.2 * i);
      chunk.castShadow = false;
    }
    boxMesh(g, 0.45, 0.03, 0.06, std(0x2a2622, { roughness: 0.7 }), 0.12, 0.04, 0.22, 0, 0.8, 0);
  } else if (kind === 'cards') {
    for (let i = 0; i < 5; i++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.27), new THREE.MeshStandardMaterial({ map: C.cardFace, roughness: 0.55, side: THREE.DoubleSide }));
      card.rotation.x = -Math.PI / 2;
      card.rotation.z = i * 0.8 + 0.3;
      card.position.set(Math.cos(i * 1.3) * 0.22, 0.018 + i * 0.002, Math.sin(i * 1.3) * 0.2);
      g.add(card);
    }
  } else if (kind === 'chips') {
    for (let i = 0; i < 7; i++) {
      const col = [0xb3262c, 0x1c1c1e, 0xe8e2d2, 0x1c2e4a, 0x2f6b44][i % 5];
      cylMesh(g, 0.055, 0.055, 0.018, std(col, { roughness: 0.5 }), Math.cos(i * 1.9) * 0.3, 0.02 + (i % 3) * 0.018, Math.sin(i * 1.9) * 0.26, 0, i, 0, 14);
    }
  } else if (kind === 'dice') {
    for (let i = 0; i < 2; i++) {
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshStandardMaterial({ map: C.dieFace, roughness: 0.55 }));
      die.position.set(i ? 0.2 : -0.15, 0.07, i ? 0.02 : 0.1);
      die.rotation.set(0.2 + i * 0.3, i ? 0.7 : 0.2, 0.1 * i);
      die.castShadow = true;
      g.add(die);
    }
    decal(g, C.blood, 0.5, 0.15, -0.1, 0.4, 0.55);
  } else if (kind === 'chair') {
    const woodM = std(0x3a2415, { roughness: 0.82 });
    const chair = new THREE.Group();
    chair.rotation.set(0.5, 0.4, 0.3);
    chair.position.y = 0.22;
    g.add(chair);
    boxMesh(chair, 0.55, 0.07, 0.52, woodM, 0, 0, 0);
    boxMesh(chair, 0.55, 0.6, 0.07, woodM, 0, 0.48, -0.24, -0.2, 0, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxMesh(chair, 0.06, 0.6, 0.06, woodM, sx * 0.22, -0.36, sz * 0.2, 0, 0, sx * 0.12);
    // Broken leg lying beside it.
    boxMesh(g, 0.055, 0.055, 0.52, woodM, 0.55, 0.04, 0.25, 0, 0.9, 0);
  } else if (kind === 'glass') {
    for (let i = 0; i < 9; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 3), new THREE.MeshStandardMaterial({ color: 0xaee6ff, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.62, emissive: 0x17333f, emissiveIntensity: 0.4 }));
      shard.position.set(Math.cos(i * 2.2) * (0.15 + (i % 4) * 0.15), 0.04, Math.sin(i * 2.2) * (0.15 + (i % 3) * 0.16));
      shard.rotation.set(Math.PI / 2 + i * 0.2, i * 0.4, 0.3);
      g.add(shard);
    }
    decal(g, C.blood, 0.6, 0.18, 0.22, 0.4, 0.55);
  } else if (kind === 'coins') {
    for (let i = 0; i < 8; i++) {
      cylMesh(g, 0.06, 0.06, 0.016, std(0xe0b04a, { roughness: 0.25, metalness: 0.9 }), Math.cos(i * 1.8) * 0.3, 0.018 + (i % 3) * 0.018, Math.sin(i * 1.8) * 0.26, 0, i, 0, 16);
    }
  } else if (kind === 'bottle') {
    const glassM = std(0x2b4a32, { roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.7 });
    const bottle = new THREE.Group();
    bottle.position.set(0.18, 0.08, -0.05);
    bottle.rotation.z = Math.PI / 2 - 0.15;
    g.add(bottle);
    cylMesh(bottle, 0.07, 0.085, 0.34, glassM, 0, 0, 0, 0, 0, 0, 12);
    cylMesh(bottle, 0.028, 0.04, 0.19, glassM, 0, 0.26, 0, 0, 0, 0, 10);
    decal(g, C.blood, 0.85, -0.05, 0.02, 0.2, 0.35);
  } else {
    decal(g, C.blood, 1.2, 0, 0, 0, 0.5);
  }
  return g;
}

export function buildRemnantsGroup(remnants = []) {
  const host = new THREE.Group();
  host.name = 'aftermath';
  for (const entry of remnants) {
    try { host.add(makeRemnantObject(entry)); } catch { /* keep the hub running */ }
  }
  return host;
}

// ============================================================
// The casino history wall
// ============================================================
function drawHistory(canvas, entries) {
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  g.fillStyle = '#0a0706'; g.fillRect(0, 0, W, H);
  const bg = g.createRadialGradient(W * 0.5, 0, 20, W * 0.5, H * 0.4, W * 0.75);
  bg.addColorStop(0, '#3a1210'); bg.addColorStop(0.55, '#170a09'); bg.addColorStop(1, '#070404');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // Frame lines.
  g.strokeStyle = '#b98a3a'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20);
  g.strokeStyle = 'rgba(255,220,150,0.15)'; g.lineWidth = 2; g.strokeRect(20, 20, W - 40, H - 40);
  g.textAlign = 'center';
  g.fillStyle = '#f0cf8e';
  g.font = '900 40px "Segoe UI", sans-serif';
  g.fillText('THE VAULT REMEMBERS', W / 2, 58);
  g.fillStyle = '#b58b62';
  g.font = '700 15px "Segoe UI", sans-serif';
  g.fillText('HISTORY WALL · EVERY GAMBLER WHO SAT DOWN · SURVIVORS AND THE CLAIMED', W / 2, 82);

  const rows = 3, cols = 3;
  const cw = 318, ch = 142, gap = 12;
  const sx = 24, sy = 98;
  const items = entries.slice(0, 9);
  const palettes = [
    ['#c7906a', '#2a1b14', '#3b302a'], ['#8f5c3c', '#11161c', '#2f3f52'], ['#d3a17e', '#3a2312', '#5a3a22'],
    ['#a26e4c', '#1f1a18', '#3e4a33'], ['#e2b592', '#5c1e26', '#4a2a2a'], ['#7d5238', '#0e0e10', '#3a2a4a'],
  ];
  for (let i = 0; i < cols * rows; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    const x = sx + col * (cw + gap), y = sy + row * (ch + gap);
    const e = items[i];
    g.fillStyle = 'rgba(20,14,12,0.92)';
    g.fillRect(x, y, cw, ch);
    g.strokeStyle = e?.player ? '#d9a54c' : 'rgba(255,255,255,0.1)';
    g.lineWidth = e?.player ? 3 : 1.5;
    g.strokeRect(x, y, cw, ch);
    if (!e) {
      g.textAlign = 'center';
      g.fillStyle = '#4b4038'; g.font = '700 14px "Segoe UI", sans-serif';
      g.fillText('EMPTY FRAME', x + cw / 2, y + ch / 2 + 5);
      g.fillText('ANOTHER NAME WILL FILL IT', x + cw / 2, y + ch / 2 + 24);
      continue;
    }
    // Procedural photo.
    const seed = Math.abs(Number(e.seed) || 7);
    const pal = palettes[seed % palettes.length];
    const px = x + 12, py = y + 14, pw = 82, ph = 108;
    g.fillStyle = '#090706'; g.fillRect(px - 3, py - 3, pw + 6, ph + 6);
    const grd = g.createLinearGradient(px, py, px + pw, py + ph);
    grd.addColorStop(0, '#2b2320'); grd.addColorStop(1, '#0c0908');
    g.fillStyle = grd; g.fillRect(px, py, pw, ph);
    // Shoulders / clothing.
    g.fillStyle = e.player ? (e.status === 'claimed' ? '#5e0c10' : '#7a4f20') : pal[2];
    g.beginPath();
    g.ellipse(px + pw / 2, py + ph + 14, 40, 40, 0, Math.PI, 0);
    g.fill();
    // Head.
    g.fillStyle = e.player && e.status === 'claimed' ? '#b9917a' : pal[0];
    g.beginPath();
    g.ellipse(px + pw / 2, py + 48, 22, 28, 0, 0, Math.PI * 2);
    g.fill();
    // Hair / hood shadow.
    g.fillStyle = e.player ? '#14100d' : pal[1];
    g.beginPath();
    g.arc(px + pw / 2, py + 40, 24, Math.PI * 1.04, Math.PI * 1.96);
    g.fill();
    // Eyes.
    g.fillStyle = '#100c0a';
    g.beginPath(); g.arc(px + pw / 2 - 8, py + 46, 2.6, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(px + pw / 2 + 8, py + 46, 2.6, 0, Math.PI * 2); g.fill();
    // Mouth.
    g.strokeStyle = e.status === 'claimed' ? '#6b0d12' : '#4a2b22';
    g.lineWidth = 2;
    g.beginPath();
    if (e.status === 'claimed') g.arc(px + pw / 2, py + 67, 7, 0, Math.PI);
    else g.moveTo(px + pw / 2 - 7, py + 64), g.lineTo(px + pw / 2 + 7, py + 64);
    g.stroke();
    // Red cross for the claimed.
    if (e.status === 'claimed') {
      g.strokeStyle = 'rgba(215,45,40,0.85)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(px + 8, py + 8); g.lineTo(px + pw - 8, py + ph - 8); g.stroke();
      g.beginPath(); g.moveTo(px + pw - 8, py + 8); g.lineTo(px + 8, py + ph - 8); g.stroke();
    }
    if (e.player) {
      g.fillStyle = '#d9a54c';
      g.fillRect(px - 3, py - 16, 44, 16);
      g.fillStyle = '#1a0f05'; g.font = '900 11px "Segoe UI", sans-serif'; g.textAlign = 'center';
      g.fillText('YOU', px + 19, py - 4);
    }
    // Text.
    g.textAlign = 'left';
    g.fillStyle = e.player ? '#ffe3ae' : '#efe3d2';
    g.font = `900 ${e.player ? 15 : 14}px "Segoe UI", sans-serif`;
    g.fillText(e.name.slice(0, 18), x + 106, y + 30);
    g.fillStyle = '#d9a54c';
    g.font = '700 10px "Segoe UI", sans-serif';
    g.fillText((e.game || '').slice(0, 24), x + 106, y + 49);
    g.fillStyle = '#9d8f7d';
    g.font = '700 10px "Segoe UI", sans-serif';
    g.fillText((e.record || '').slice(0, 26), x + 106, y + 65);
    g.fillStyle = '#d8c6b2';
    g.font = '700 10px "Segoe UI", sans-serif';
    g.fillText((e.outcome || '').slice(0, 27), x + 106, y + 82);
    // Status stamp.
    const stamp = e.status === 'survivor' ? ['SURVIVOR', '#7de8a7', 'rgba(80,220,140,0.12)']
      : e.status === 'claimed' ? ['CLAIMED', '#ff6e62', 'rgba(230,50,40,0.14)']
      : e.status === 'missing' ? ['MISSING', '#c9b6ff', 'rgba(150,120,255,0.12)']
      : ['STILL BREATHING', '#ffc46b', 'rgba(255,180,90,0.12)'];
    g.fillStyle = stamp[2];
    g.fillRect(x + 104, y + 96, 154, 26);
    g.strokeStyle = stamp[1]; g.lineWidth = 1.5;
    g.strokeRect(x + 104, y + 96, 154, 26);
    g.fillStyle = stamp[1];
    g.font = '900 11px "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.fillText(stamp[0], x + 181, y + 113);
    g.textAlign = 'left';
  }
  g.textAlign = 'center';
  g.fillStyle = 'rgba(240,207,142,0.65)';
  g.font = '700 12px "Segoe UI", sans-serif';
  g.fillText('EVERY LOSS STAYS ON THE WALL. YOUR PHOTO IS ADDED AFTER EVERY MATCH.', W / 2, H - 16);
}

export function createHistoryWall() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 560;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const group = new THREE.Group();
  group.position.set(6.76, 0, 12.8);
  group.rotation.y = -Math.PI / 2;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.82), new THREE.MeshBasicMaterial({ map: tex }));
  wall.position.set(0, 2.78, 0.02);
  group.add(wall);
  const frameM = std(0x211815, { roughness: 0.6, metalness: 0.25 });
  const goldM = std(0xc58f3a, { roughness: 0.32, metalness: 0.82 });
  boxMesh(group, 0.12, 2.12, 0.1, frameM, -1.72, 2.78, 0.01);
  boxMesh(group, 0.12, 2.12, 0.1, frameM, 1.72, 2.78, 0.01);
  boxMesh(group, 3.56, 0.12, 0.1, frameM, 0, 3.86, 0.01);
  boxMesh(group, 3.56, 0.12, 0.1, frameM, 0, 1.7, 0.01);
  boxMesh(group, 3.35, 0.035, 0.12, goldM, 0, 3.93, 0.04);
  boxMesh(group, 3.35, 0.035, 0.12, goldM, 0, 1.63, 0.04);
  // Small top lamps so the wall reads in the dark hallway.
  for (const s of [-1, 1]) {
    boxMesh(group, 0.07, 0.5, 0.07, frameM, s * 1.2, 4.18, 0.1);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd69a }));
    lamp.position.set(s * 1.2, 4.0, 0.24);
    group.add(lamp);
  }
  function update(entries) {
    drawHistory(canvas, entries || historyEntries());
    tex.needsUpdate = true;
  }
  update(historyEntries());
  return { group, mesh: wall, update, canvas };
}

// ============================================================
// Physical dealers and opponents in the hub
// ============================================================
const DEALER_LOOKS = {
  rook: { model: 'casualMan', coat: 0x2a1414, hat: 'hood', skin: 0xbc8a66, hair: 0x100c0a, female: false, mask: false, glasses: false },
  vera: { model: 'businessWoman', coat: 0x541218, trousers: 0x161214, skin: 0xd0a07c, hair: 0x241511, female: true, hat: 'fedora' },
  milo: { model: 'casualMan', coat: 0x27402f, trousers: 0x1a1614, skin: 0xc4916d, hair: 0x3a2a1c, hat: 'cap' },
  lola: { model: 'businessWoman', coat: 0x7c2d5a, skin: 0xe0b08a, hair: 0x2b1812, female: true, hat: 'none', dress: true },
  cipher: { model: 'businessMan', coat: 0x1c3a48, skin: 0xb78663, hair: 0x120f0e, glasses: true, hat: 'hood' },
  mint: { model: 'businessMan', coat: 0x364d24, skin: 0xd1a17e, hair: 0x2a1e15, hat: 'fedora' },
  madame: { model: 'businessWoman', coat: 0x4a0f2f, skin: 0xdcb492, hair: 0xd8d0c4, female: true, hat: 'none', dress: true },
  hex: { model: 'casualMan', coat: 0x3a2654, skin: 0xcda27f, hair: 0x120e10, mask: true, hat: 'hood' },
  tick: { model: 'businessMan', coat: 0x4c3f18, skin: 0xc79a77, hair: 0x3a2f1c, glasses: true, hat: 'fedora' },
  dealer: { model: 'soldier', coat: 0x280a0a, skin: 0xbd9070, hair: 0x0e0c0b, hat: 'hood', mask: true },
  nurse: { model: 'doctor', coat: 0xd9ded8, trousers: 0xcbd2cc, skin: 0xd6aa87, hair: 0x2a1b13, female: true, hat: 'nurse', apron: true },
};

const STATION_DEALER = {
  chess: { game: 'chess', x: 0, z: -1.28, ry: 0 },
  poker: { game: 'poker', x: -4.8, z: -4.15, ry: 0 },
  blackjack: { game: 'blackjack', x: 4.8, z: -4.1, ry: 0 },
  expansion: { game: 'deathdice', x: -17.65, z: -10.0, ry: Math.PI / 2 },
  medical: { game: 'nurse', x: -13.55, z: 9.0, ry: Math.PI / 2 },
  vip: { game: 'vipchampionship', x: 13.55, z: 9.0, ry: Math.PI / 2 },
  mind: { game: 'combination', x: -14.55, z: 0.0, ry: Math.PI / 2 },
  money: { game: 'coinflip', x: 14.55, z: 0.0, ry: -Math.PI / 2 },
  events: { game: 'house', x: 0.0, z: -10.35, ry: 0 },
};

export function buildDealers() {
  const dealers = [];
  const root = new THREE.Group();
  root.name = 'dealers';
  for (const [station, cfg] of Object.entries(STATION_DEALER)) {
    const gameId = cfg.game === 'nurse' ? null : cfg.game;
    const g = gameId ? gamblerFor(gameId) : getGambler('milo');
    const lookKey = station === 'medical' ? 'nurse' : gameId === 'vipchampionship' ? 'madame' : g.id;
    const look = { ...(DEALER_LOOKS[lookKey] || DEALER_LOOKS.lola) };
    if (gameId === 'vipchampionship') look.coat = 0x4a0f2f;
    const npc = makeHuman({ ...look, accent: g.accent || 0xd9a54c, scale: 1.04 });
    npc.group.position.set(cfg.x, 0, cfg.z);
    npc.group.rotation.y = cfg.ry;
    root.add(npc.group);
    const entry = {
      station, gameId, npc, group: npc.group, x: cfg.x, z: cfg.z,
      seed: (station.length * 1.7) % 6,
      reactT: 0, gesture: station === 'events' || station === 'vip' ? 0.6 : 1.1,
      line: gameId ? `${g.short}: ${g.intro}` : 'NURSE: "Treatment is paid up front. The blood on the floor is not covered."',
    };
    dealers.push(entry);
  }
  function update(dt, t, playerPos, nearestRemnant) {
    for (const d of dealers) {
      const n = d.npc;
      const dx = playerPos.x - d.x, dz = playerPos.z - d.z;
      const dist = Math.hypot(dx, dz);
      const worldAng = Math.atan2(dx, dz);
      const rel = Math.max(-0.85, Math.min(0.85, worldAng - d.group.rotation.y));
      const lookAtPlayer = dist < 10;
      n.head.rotation.y += ((lookAtPlayer ? rel : Math.sin(t * 0.3 + d.seed) * 0.3) - n.head.rotation.y) * Math.min(1, dt * 3.5);
      n.head.rotation.x = Math.sin(t * 0.8 + d.seed) * 0.03 - (lookAtPlayer && dist < 4 ? 0.05 : 0);
      // Breathing.
      n.torso.position.y = 1.02 + Math.sin(t * 1.5 + d.seed) * 0.008;
      n.torso.scale.y = 1 + Math.sin(t * 1.5 + d.seed) * 0.007;
      // Blink.
      const blink = (Math.sin(t * 0.63 + d.seed * 2.1) > 0.985) ? 0.12 : 1;
      n.eyes.forEach((e) => { e.scale.y = blink; });
      // Hands work the table: shuffle, dice, chips, fan.
      const act = d.reactT > 0 ? 1 : 0;
      d.reactT = Math.max(0, d.reactT - dt);
      const speed = d.gesture * 2.2;
      const wave = Math.sin(t * speed + d.seed);
      n.arms.r.shoulder.rotation.x = 0.3 + wave * 0.24 + act * 0.45;
      n.arms.r.elbow.rotation.x = -0.85 - wave * 0.25 - act * 0.45;
      n.arms.l.shoulder.rotation.x = 0.28 - wave * 0.2 + act * 0.35;
      n.arms.l.elbow.rotation.x = -0.8 + wave * 0.2 - act * 0.35;
      n.arms.r.shoulder.rotation.z = -0.12 + wave * 0.05;
      n.arms.l.shoulder.rotation.z = 0.12 - wave * 0.05;
      // Mouth moves during reactions.
      n.mouth.scale.x = d.reactT > 0 ? 1.25 : 1;
      if (d.reactT > 0) n.torso.rotation.x = 0.08 + Math.sin(d.reactT * 18) * 0.025;
      else n.torso.rotation.x = 0;
      // If a remnant is close, the dealer looks down at it with a nervous gesture.
      if (nearestRemnant) {
        const rx = nearestRemnant.x - d.x, rz = nearestRemnant.z - d.z;
        const rd = Math.hypot(rx, rz);
        if (rd < 4.2) {
          const rAngle = Math.atan2(rx, rz) - d.group.rotation.y;
          n.head.rotation.y += (Math.max(-0.9, Math.min(0.9, rAngle)) - n.head.rotation.y) * Math.min(1, dt * 2);
          n.head.rotation.x = 0.34;
        }
      }
      // Run the real human Idle clip, then blend the head look and reaction lean on top.
      n.tick(dt, { moving: false });
    }
  }
  function react(station, sec = 1.4) {
    for (const d of dealers) {
      if (d.station === station || station === 'all') d.reactT = Math.max(d.reactT, sec);
    }
  }
  return { root, dealers, update, react };
}

export function buildCleaner() {
  const npc = makeHuman({ model: 'worker', role: 'Cleaner', coat: 0x5a5f58, trousers: 0x2a2d2b, skin: 0xb98964, hair: 0x1d1512, hat: 'cap', apron: true, accent: 0xc9c2b2, scale: 1.02 });
  // Mop in the right hand.
  const woodM = std(0x4a3320, { roughness: 0.85 });
  const mop = new THREE.Group();
  mop.position.set(0, 0.15, -0.42);
  mop.rotation.set(1.2, 0, 0.2);
  npc.arms.r.elbow.add(mop);
  cylMesh(mop, 0.022, 0.026, 1.45, woodM, 0, 0.3, 0, 0, 0, 0, 8);
  boxMesh(mop, 0.28, 0.07, 0.16, std(0x9a8d76, { roughness: 0.95 }), 0, -0.43, 0);
  // Bucket in the left hand.
  const bucket = new THREE.Group();
  bucket.position.set(0, -0.35, 0.02);
  npc.arms.l.elbow.add(bucket);
  cylMesh(bucket, 0.2, 0.16, 0.32, std(0x5a6368, { roughness: 0.4, metalness: 0.5 }), 0, -0.18, 0, 0, 0, 0, 14);
  cylMesh(bucket, 0.18, 0.18, 0.02, std(0x284a52, { roughness: 0.2, metalness: 0.2 }), 0, -0.04, 0, 0, 0, 0, 14);
  npc.group.visible = false;
  return { npc, group: npc.group, mop, bucket, active: false };
}

// Build a small 3D opponent for a game room showcase.
export function buildRoomOpponent(gameId, theme) {
  const g = gamblerFor(gameId);
  const looks = DEALER_LOOKS[g.id] || DEALER_LOOKS.lola;
  const npc = makeHuman({ ...looks, accent: theme.accent, scale: 1.05 });
  npc.group.position.set(1.15, 0, -2.05);
  npc.group.rotation.y = -0.12;
  return npc;
}

export function updateRoomOpponent(npc, t, dt) {
  if (!npc) return;
  const n = npc;
  n.torso.position.y = 1.02 + Math.sin(t * 1.5) * 0.008;
  n.torso.scale.y = 1 + Math.sin(t * 1.5) * 0.006;
  n.head.rotation.y = Math.sin(t * 0.55) * 0.22 + 0.1;
  n.head.rotation.x = Math.sin(t * 0.8) * 0.03;
  const blink = (Math.sin(t * 0.63 + 1.4) > 0.985) ? 0.12 : 1;
  n.eyes.forEach((e) => { e.scale.y = blink; });
  const wave = Math.sin(t * 2.1);
  n.arms.r.shoulder.rotation.x = 0.3 + wave * 0.22;
  n.arms.r.elbow.rotation.x = -0.85 - wave * 0.25;
  n.arms.l.shoulder.rotation.x = 0.25 - wave * 0.18;
  n.arms.l.elbow.rotation.x = -0.75 + wave * 0.2;
  // Play the real Idle clip and add the shoulder lean, gesture swing and head turn on top.
  n.torso.rotation.x = 0;
  n.tick(dt || 0.016, { moving: false });
}

// Export labels so the hub hint can show what a remnant is.
export function remnantLabel(entry) {
  return KIND_LABELS[entry?.kind] || 'AFTERMATH';
}
