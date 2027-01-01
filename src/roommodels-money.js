// 3D models for the 15 Money Room coin tables and the 6 tournament stages.
import * as THREE from 'three';

const gold = 0xd9a54c, steel = 0x8a9099, wood = 0x4a2c17, woodDark = 0x2b180d;

function flatCoin(H, g, x, y, z, r, color) {
  H.cyl(g, r, r, r * 0.22, color, x, y + r * 0.11, z, { seg: 30, metalness: 0.9, roughness: 0.28 });
  H.torus(g, r * 0.9, r * 0.06, color, x, y + r * 0.24, z, { rx: Math.PI / 2, metalness: 0.92, roughness: 0.25, tseg: 26 });
  H.cyl(g, r * 0.55, r * 0.55, r * 0.06, color, x, y + r * 0.25, z, { seg: 22, metalness: 0.92, roughness: 0.24 });
}

export const MONEY_MODELS = {
  coinflip(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.cyl(g, 1.0, 1.15, 0.2, 0x201a10, 0, 0.1, 0, { seg: 28, roughness: 0.7 });
    H.cyl(g, 0.55, 0.72, 0.52, 0x3a2c18, 0, 0.44, 0, { seg: 20, roughness: 0.62 });
    H.torus(g, 0.56, 0.05, gold, 0, 0.72, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
    const c = H.coin(g, 0, 1.45, 0, 0.9, cc);
    const s1 = H.coin(g, -1.45, 0.55, 0.2, 0.34, 0xffe07a);
    const s2 = H.coin(g, 1.45, 0.5, 0.25, 0.3, 0xffd24a, true);
    H.stack(g, 1.05, 0.1, 0.72, 5, 0xb3262c, 0.15);
    H.stack(g, -1.12, 0.1, 0.64, 4, 0x2f6b44, 0.15);
    H.anim((t) => { c.rotation.y = t * 1.3; c.position.y = 1.45 + Math.sin(t * 1.9) * 0.08; s1.rotation.y = -t * 0.8; s2.rotation.x = t * 0.7; });
  },

  coinslide(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.box(g, 3.4, 0.16, 1.3, 0x1c1610, 0, 0.08, 0, { roughness: 0.8 });
    H.box(g, 0.18, 0.9, 0.9, 0x33261a, -1.55, 0.5, 0, { roughness: 0.7 });
    const ramp = H.box(g, 3.0, 0.12, 0.86, 0x3a2c1c, 0, 0.95, 0, { rz: -0.2, roughness: 0.65 });
    H.box(g, 0.08, 0.03, 0.9, 0xffe9b0, 0.92, 1.01, 0, { rz: -0.2, emissive: 0xffd27a, emissiveIntensity: 0.7 });
    H.box(g, 3.0, 0.03, 0.06, 0xffd24a, 0, 0.972, 0.44, { rz: -0.2, metalness: 0.8 });
    H.box(g, 3.0, 0.03, 0.06, 0xffd24a, 0, 0.972, -0.44, { rz: -0.2, metalness: 0.8 });
    const c = H.coin(g, 0.2, 1.34, 0.05, 0.32, cc, true);
    const marker = H.box(g, 0.06, 0.56, 0.1, 0xb3262c, -1.3, 1.18, 0.5, { rz: -0.2, roughness: 0.6 });
    H.anim((t) => {
      const x = 0.25 + Math.sin(t * 0.7) * 0.62;
      c.position.x = x;
      c.position.y = 1.06 - x * 0.2 + 0.33;
      c.rotation.z = -x / 0.32;
      marker.position.y = 1.16 + Math.max(0, Math.sin(t * 1.4)) * 0.08;
    });
  },

  coinstack(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.table(g, { r: 1.2, top: 0.72, color: 0x2e2416, rim: woodDark, oval: 1.15 });
    const stack = new THREE.Group(); stack.position.set(-0.2, 0.74, 0); g.add(stack);
    for (let i = 0; i < 7; i++) flatCoin(H, stack, Math.sin(i * 0.9) * 0.03, i * 0.11, Math.cos(i) * 0.02, 0.48, i % 2 ? cc : 0xffd24a);
    const lean = H.coin(g, 0.62, 1.12, 0.22, 0.36, cc);
    const c2 = H.coin(g, -0.85, 0.95, 0.3, 0.3, 0xffe07a, true);
    const target = H.torus(g, 0.55, 0.04, 0x8cffb4, 0, 0.745, 0.02, { rx: Math.PI / 2, emissive: 0x35e080, emissiveIntensity: 1.0 });
    H.stack(g, 0.95, 0.74, -0.35, 4, 0x2f6b44, 0.14);
    H.anim((t) => {
      stack.rotation.z = Math.sin(t * 1.5) * 0.06;
      stack.children.forEach((c, i) => { c.position.x = Math.sin(t * 1.5 + i * 0.7) * 0.012 * (i / 4); });
      lean.rotation.y = Math.sin(t * 1.2) * 0.35 + 0.4;
      c2.rotation.y = -t * 0.6;
      target.rotation.z = t * 0.4;
    });
  },

  cointoss(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.box(g, 3.4, 0.16, 1.8, 0x1e1810, 0, 0.08, 0, { roughness: 0.82 });
    const spots = [[-1.15, 0.15, 0x35e080, 0.26], [0, -0.32, 0xffd24a, 0.32], [1.15, 0.2, 0xb3262c, 0.2]];
    const coins = [];
    spots.forEach(([x, z, c, r], i) => {
      H.torus(g, r, 0.045, c, x, 0.22, z, { rx: Math.PI / 2, emissive: c, emissiveIntensity: 0.9, tseg: 30 });
      H.torus(g, r * 0.55, 0.035, c, x, 0.23, z, { rx: Math.PI / 2, emissive: c, emissiveIntensity: 0.7, tseg: 24 });
      H.cyl(g, 0.34, 0.26, 0.36, 0x4a3a22, x, 0.36, z, { seg: 18, roughness: 0.65 });
      H.cyl(g, 0.28, 0.28, 0.04, 0x1a140c, x, 0.55, z, { seg: 18 });
      H.torus(g, 0.35, 0.035, gold, x, 0.54, z, { rx: Math.PI / 2, metalness: 0.82, roughness: 0.3 });
      const c1 = H.coin(g, x, 1.8, z - 0.3, 0.2, cc, true);
      coins.push({ c1, x, z, i });
    });
    H.anim((t) => {
      coins.forEach(({ c1, x, z, i }) => {
        const ph = (t * 0.55 + i * 0.33) % 1;
        const h = Math.sin(ph * Math.PI);
        c1.position.set(x + (ph - 0.5) * 0.5, 0.7 + h * 1.25, z - 0.1);
        c1.rotation.x = t * 3 + i; c1.rotation.z = t * 2;
      });
    });
  },

  coincatch(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.box(g, 3.0, 0.16, 1.2, 0x1c1610, 0, 0.08, 0, { roughness: 0.8 });
    const tray = new THREE.Group(); tray.position.set(0, 1.0, 0); g.add(tray);
    H.box(tray, 2.3, 0.1, 1.05, 0x4a3a22, 0, 0, 0, { roughness: 0.6, metalness: 0.2 });
    H.box(tray, 2.4, 0.26, 0.1, 0x33261a, 0, 0.14, 0.5);
    H.box(tray, 2.4, 0.26, 0.1, 0x33261a, 0, 0.14, -0.5);
    H.box(tray, 0.1, 0.26, 1.05, 0x33261a, -1.15, 0.14, 0);
    H.box(tray, 0.1, 0.26, 1.05, 0x33261a, 1.15, 0.14, 0);
    H.torus(tray, 0.42, 0.05, 0xffd24a, 0, 0.08, 0, { rx: Math.PI / 2, emissive: 0xffb02a, emissiveIntensity: 0.5 });
    const coins = [];
    for (let i = 0; i < 5; i++) coins.push(H.coin(g, -0.9 + i * 0.45, 2.2, (i % 2 ? 0.18 : -0.18), 0.22, i % 2 ? cc : 0xffe07a, i > 2));
    H.cyl(g, 0.3, 0.36, 0.55, 0x2a2014, -1.65, 0.7, 0.3, { seg: 18 });
    H.cyl(g, 0.28, 0.28, 0.05, 0x1a140c, -1.65, 0.98, 0.3, { seg: 18 });
    H.stack(g, 1.55, 0.16, 0.42, 5, 0x2f6b44, 0.15);
    H.anim((t) => {
      tray.position.x = Math.sin(t * 0.85) * 0.55;
      tray.rotation.z = Math.sin(t * 0.85 + 0.6) * 0.06;
      coins.forEach((c, i) => {
        const ph = (t * 0.5 + i * 0.2) % 1;
        c.position.x = tray.position.x * (0.35 + i * 0.14) + Math.sin(t * 2.2 + i) * 0.12;
        c.position.y = 2.5 - ph * 1.25;
        c.position.z = (i % 2 ? 0.2 : -0.2);
        c.rotation.x = t * 2 + i; c.rotation.y = t * 1.3;
        c.visible = ph < 0.92;
      });
    });
  },

  coinmatch(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.cyl(g, 1.0, 1.15, 0.16, 0x1e180e, 0, 0.08, 0, { seg: 26 });
    const board = new THREE.Group(); board.position.set(0, 1.0, 0); board.rotation.x = -0.45; g.add(board);
    H.box(board, 2.7, 0.12, 1.7, 0x3a2c1a, 0, 0, 0, { roughness: 0.65 });
    H.box(board, 2.45, 0.05, 1.45, 0x241c12, 0, 0.08, 0);
    const vals = [['1', 0], ['3', 1], ['5', 2], ['2', 3], ['4', 4], ['6', 5]];
    vals.forEach(([v, i]) => {
      const x = -0.72 + (i % 3) * 0.72, z = -0.34 + Math.floor(i / 3) * 0.68;
      H.cyl(board, 0.26, 0.26, 0.1, cc, x, 0.16, z, { seg: 22, metalness: 0.9, roughness: 0.28 });
      H.torus(board, 0.25, 0.03, 0x8a5a1c, x, 0.22, z, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3, tseg: 24 });
      const tex = H.canvasTex(`cm-${v}`, 64, 64, (c, w, h) => { c.fillStyle = '#ffe6ae'; c.font = '900 42px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v, w / 2, h / 2 + 2); });
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      n.rotation.x = -Math.PI / 2; n.position.set(x, 0.22, z); board.add(n);
    });
    const plaque = new THREE.Group(); plaque.position.set(1.55, 1.1, 0.35); plaque.rotation.y = -0.45; g.add(plaque);
    H.box(plaque, 0.9, 1.0, 0.12, 0x2a2014, 0, 0, 0, { roughness: 0.7 });
    const tx = H.canvasTex('cm-target', 128, 128, (c, w, h) => {
      c.fillStyle = '#120d08'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd27a'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ffd27a'; c.font = '800 18px Arial'; c.textAlign = 'center'; c.fillText('TARGET', w / 2, 30);
      c.fillStyle = '#fff3d8'; c.font = '900 56px Georgia'; c.fillText('15', w / 2, 88);
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshBasicMaterial({ map: tx }));
    face.position.z = 0.07; plaque.add(face);
    H.anim((t) => {
      board.rotation.z = Math.sin(t * 0.7) * 0.025;
      plaque.position.y = 1.1 + Math.sin(t * 1.4) * 0.05;
      plaque.rotation.y = -0.45 + Math.sin(t * 0.8) * 0.16;
    });
  },

  coinmemory(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.cyl(g, 1.0, 1.15, 0.16, 0x1f1a12, 0, 0.08, 0, { seg: 26 });
    const board = new THREE.Group(); board.position.set(0, 1.05, 0); board.rotation.x = -0.4; g.add(board);
    H.box(board, 2.2, 0.14, 2.0, 0x352a1a, 0, 0, 0, { roughness: 0.62 });
    H.box(board, 1.95, 0.04, 1.75, 0x201a12, 0, 0.08, 0);
    const flips = [];
    for (let i = 0; i < 9; i++) {
      const r = Math.floor(i / 3), c = i % 3;
      const x = (c - 1) * 0.6, z = (r - 1) * 0.55;
      if (i < 4) {
        const coin = H.coin(board, x, 0.24, z, 0.21, cc, true);
        flips.push(coin);
      } else {
        H.cyl(board, 0.22, 0.22, 0.06, 0x3a2e1e, x, 0.11, z, { seg: 22, roughness: 0.6, metalness: 0.3 });
        H.torus(board, 0.21, 0.025, gold, x, 0.145, z, { rx: Math.PI / 2, metalness: 0.8, roughness: 0.32, tseg: 24 });
        const mark = H.box(board, 0.12, 0.03, 0.03, 0xffd27a, x, 0.15, z, { ry: 0.8 });
        flips.push(mark);
      }
    }
    H.anim((t) => {
      board.rotation.z = Math.sin(t * 0.65) * 0.02;
      flips.forEach((f, i) => { if (f.geometry && f.geometry.type === 'CylinderGeometry') f.rotation.y = Math.sin(t * 1.6 + i) * 0.7; });
    });
  },

  highestcoin(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.table(g, { r: 1.25, top: 0.75, color: 0x2c2216, rim: woodDark, oval: 1.2 });
    const cups = [];
    for (let i = 0; i < 3; i++) {
      const x = -1.05 + i * 1.05;
      const cup = new THREE.Group(); cup.position.set(x, 1.32, 0); g.add(cup);
      H.cyl(cup, 0.26, 0.46, 0.62, i === 1 ? 0x3a2e1a : 0x2a2218, 0, 0, 0, { seg: 22, roughness: 0.55, metalness: i === 1 ? 0.4 : 0.15 });
      H.torus(cup, 0.27, 0.04, i === 1 ? 0xffe07a : gold, 0, 0.31, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
      H.cyl(cup, 0.075, 0.07, 0.08, gold, 0, 0.36, 0, { seg: 12, metalness: 0.85, roughness: 0.3 });
      cups.push(cup);
    }
    const coin = H.coin(g, 0, 0.94, 0.15, 0.3, cc);
    H.stack(g, 1.3, 0.77, 0.52, 4, 0x2f6b44, 0.14);
    H.stack(g, -1.3, 0.77, 0.5, 3, 0xb3262c, 0.14);
    H.anim((t) => {
      cups.forEach((c, i) => { c.position.y = 1.32 + Math.sin(t * 1.4 + i * 0.8) * (i === 1 ? 0.09 : 0.04); c.rotation.y = Math.sin(t * 0.6 + i) * 0.25; });
      coin.rotation.y = t * 0.9;
    });
  },

  coinrace(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.box(g, 3.9, 0.16, 1.8, 0x1a1c12, 0, 0.08, 0, { roughness: 0.82 });
    const pts = [];
    for (let i = 0; i <= 10; i++) { const x = -1.8 + i * 0.36; pts.push([x, 0.46, Math.sin(x * 2.3) * 0.52]); }
    for (let i = 0; i < pts.length - 1; i++) {
      H.beam(g, pts[i], pts[i + 1], 0.1, 0x2e3a26, { roughness: 0.7, seg: 8 });
      H.beam(g, [pts[i][0], pts[i][1] + 0.12, pts[i][2] - 0.14], [pts[i + 1][0], pts[i + 1][1] + 0.12, pts[i + 1][2] - 0.14], 0.02, 0x8cffb4, { emissive: 0x35e080, emissiveIntensity: 0.5, seg: 6 });
      H.beam(g, [pts[i][0], pts[i][1] + 0.12, pts[i][2] + 0.14], [pts[i + 1][0], pts[i + 1][1] + 0.12, pts[i + 1][2] + 0.14], 0.02, 0x8cffb4, { emissive: 0x35e080, emissiveIntensity: 0.5, seg: 6 });
    }
    // Checkered finish gate
    const chk = H.canvasTex('race-check', 96, 96, (c, w, h) => {
      for (let r = 0; r < 6; r++) for (let f = 0; f < 6; f++) { c.fillStyle = (r + f) % 2 ? '#f2ead8' : '#141210'; c.fillRect(f * 16, r * 16, 16, 16); }
    });
    const gate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.6 }));
    gate.position.set(1.95, 0.8, 0); g.add(gate);
    H.box(g, 0.08, 0.8, 0.08, gold, 1.95, 0.6, 0.55, { metalness: 0.8, roughness: 0.35 });
    H.box(g, 0.08, 0.8, 0.08, gold, 1.95, 0.6, -0.55, { metalness: 0.8, roughness: 0.35 });
    const c1 = H.coin(g, -1.5, 0.7, 0, 0.26, cc, true);
    const c2 = H.coin(g, -1.5, 0.7, -0.3, 0.24, 0x35e080, true);
    H.anim((t) => {
      const p1 = (t * 0.28) % 1, p2 = (t * 0.28 + 0.17) % 1;
      const x1 = -1.8 + p1 * 3.5, x2 = -1.8 + p2 * 3.5;
      c1.position.set(x1, 0.72, Math.sin(x1 * 2.3) * 0.52);
      c2.position.set(x2, 0.7, Math.sin(x2 * 2.3) * 0.52 - 0.02);
      c1.rotation.y = t * 3; c2.rotation.y = -t * 3;
    });
  },

  coindrop(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.box(g, 2.8, 0.16, 1.1, 0x1a140e, 0, 0.08, 0, { roughness: 0.82 });
    H.box(g, 2.4, 2.5, 0.16, 0x2a2118, 0, 1.4, -0.4, { roughness: 0.75 });
    H.box(g, 0.16, 2.5, 0.34, 0x3a2e1e, -1.18, 1.4, -0.24, { roughness: 0.65 });
    H.box(g, 0.16, 2.5, 0.34, 0x3a2e1e, 1.18, 1.4, -0.24, { roughness: 0.65 });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5 - (r % 2); c++) {
        const x = (c - (4 - (r % 2)) / 2) * 0.44;
        H.sphere(g, 0.07, 0xffd27a, x, 2.35 - r * 0.36, -0.24, { metalness: 0.85, roughness: 0.3, emissive: 0xffb02a, emissiveIntensity: 0.25, seg: 10 });
      }
    }
    const slots = [['50', 0x4a2a20], ['100', 0x2a4a34], ['250', gold], ['100', 0x2a4a34], ['50', 0x4a2a20]];
    slots.forEach(([v, c], i) => {
      H.box(g, 0.42, 0.36, 0.3, c, -0.88 + i * 0.44, 0.42, -0.24, { roughness: 0.55, metalness: 0.3 });
      const tex = H.canvasTex(`slot-${v}-${i}`, 64, 64, (x, w, h) => { x.fillStyle = '#ffe6ae'; x.font = '900 22px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v, w / 2, h / 2); });
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      n.position.set(-0.88 + i * 0.44, 0.43, -0.08); g.add(n);
    });
    const drop = H.coin(g, 0, 2.6, -0.18, 0.23, cc, true);
    H.anim((t) => {
      const ph = (t * 0.55) % 1;
      const y = 2.65 - ph * 2.25;
      drop.position.set(Math.sin(ph * 14) * 0.42 * (0.4 + ph), y, -0.14);
      drop.rotation.z = ph * 8; drop.rotation.y = ph * 5;
      drop.visible = ph < 0.96;
    });
  },

  cointower(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.cyl(g, 1.0, 1.15, 0.2, 0x1c1a14, 0, 0.1, 0, { seg: 26 });
    const tower = new THREE.Group(); tower.position.set(0, 0.22, 0); g.add(tower);
    for (let i = 0; i < 10; i++) {
      flatCoin(H, tower, Math.sin(i * 0.8) * 0.035, i * 0.125, Math.cos(i * 0.7) * 0.025, 0.46 - (i % 3) * 0.015, i % 2 ? cc : 0xffd24a);
    }
    H.torus(tower, 0.56, 0.04, 0x8cffb4, 0, 2.0, 0, { rx: Math.PI / 2, emissive: 0x35e080, emissiveIntensity: 1.0 });
    // Wind streaks
    for (let i = 0; i < 3; i++) {
      H.tube(g, [[-2.4, 1.0 + i * 0.42, 0.5], [-1.2, 1.14 + i * 0.4, 0.55], [0, 0.94 + i * 0.38, 0.5], [1.2, 1.12 + i * 0.4, 0.55], [2.4, 0.98 + i * 0.42, 0.5]], 0.018, 0x9ad0ff, { transparent: true, opacity: 0.45, emissive: 0x5aa8ff, emissiveIntensity: 0.3 });
    }
    const side = [];
    for (let i = 0; i < 3; i++) side.push(H.coin(g, -1.5 + i * 1.5, 0.55, 0.58, 0.24, i === 1 ? 0x35e080 : cc, true));
    H.stack(g, 1.45, 0.22, 0.2, 4, 0xb3262c, 0.14);
    H.anim((t) => {
      tower.rotation.z = Math.sin(t * 1.35) * 0.075;
      tower.children.forEach((c, i) => { c.position.x = Math.sin(t * 1.35 + i * 0.2) * 0.01 * i; });
      side.forEach((s, i) => { s.rotation.y = t * 0.8 + i; s.position.y = 0.55 + Math.sin(t * 1.8 + i) * 0.05; });
    });
  },

  threecoins(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.box(g, 3.4, 0.16, 1.2, 0x201a10, 0, 0.08, 0, { roughness: 0.82 });
    const coins = [];
    for (let i = 0; i < 3; i++) {
      const x = -1.15 + i * 1.15;
      H.cyl(g, 0.3, 0.42, 0.45, 0x3a2c18, x, 0.38, 0, { seg: 20, roughness: 0.62 });
      H.torus(g, 0.31, 0.045, gold, x, 0.61, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
      const c = H.coin(g, x, 1.42, 0, 0.56, i === 2 ? 0xffe07a : cc);
      coins.push(c);
      H.stack(g, x + 0.05, 0.16, 0.55, 3, i % 2 ? 0x2f6b44 : 0xb3262c, 0.13);
    }
    H.box(g, 0.06, 0.5, 0.06, gold, -1.82, 0.45, 0.2, { metalness: 0.8 });
    H.box(g, 0.06, 0.5, 0.06, gold, 1.82, 0.45, 0.2, { metalness: 0.8 });
    H.anim((t) => {
      coins.forEach((c, i) => {
        c.rotation.y = t * 1.5 + i * 0.9;
        c.position.y = 1.42 + Math.sin(t * 1.7 + i * 0.8) * 0.08;
      });
    });
  },

  coinshuffle(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.table(g, { r: 1.3, top: 0.75, color: 0x2a4a36, rim: wood, oval: 1.25 });
    const cups = [];
    for (let i = 0; i < 3; i++) {
      const cup = new THREE.Group(); cup.position.set(-1.05 + i * 1.05, 1.16, 0); g.add(cup);
      H.cyl(cup, 0.3, 0.46, 0.62, i === 1 ? 0x3a2a1a : 0x2a2018, 0, 0, 0, { seg: 22, roughness: 0.55, metalness: 0.15 });
      H.torus(cup, 0.31, 0.04, gold, 0, 0.32, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
      H.cyl(cup, 0.08, 0.075, 0.09, gold, 0, 0.37, 0, { seg: 12, metalness: 0.85, roughness: 0.3 });
      if (i === 1) {
        const ring = H.torus(cup, 0.33, 0.035, 0xffd27a, 0, 0.05, 0, { rx: Math.PI / 2, emissive: 0xffb02a, emissiveIntensity: 1.2, tseg: 28 });
        cup.userData.ring = ring;
      }
      cups.push(cup);
    }
    const marked = H.coin(g, 0, 0.88, 0.1, 0.28, cc);
    H.stack(g, 1.45, 0.77, 0.4, 4, 0xb3262c, 0.14);
    H.stack(g, -1.45, 0.77, 0.4, 3, 0x2f6b44, 0.14);
    H.anim((t) => {
      const a = Math.sin(t * 0.9);
      cups[0].position.x = -1.05 + a * 0.45;
      cups[1].position.x = 0 - a * 0.25;
      cups[2].position.x = 1.05 + Math.sin(t * 0.9 + 2.1) * 0.35;
      cups[1].position.y = 1.16 + Math.max(0, Math.sin(t * 0.9)) * 0.32;
      marked.rotation.y = t * 0.8;
      marked.position.y = 0.88 + Math.max(0, Math.sin(t * 0.9)) * 0.1;
    });
  },

  coincollector(H, g, theme, ctx) {
    const cc = ctx.coinColor;
    H.box(g, 3.6, 0.16, 1.6, 0x1c1610, 0, 0.08, 0, { roughness: 0.82 });
    // Money sack
    const sack = H.sphere(g, 0.72, 0x6a5234, -0.95, 1.0, 0, { roughness: 0.95, seg: 20, rings: 16 });
    sack.scale.set(0.95, 1.05, 0.8);
    H.cyl(g, 0.2, 0.34, 0.34, 0x6a5234, -0.95, 1.82, 0, { seg: 14, roughness: 0.95 });
    H.torus(g, 0.24, 0.045, 0x3a2a16, -0.95, 1.7, 0, { rx: Math.PI / 2, roughness: 0.85 });
    const dollar = H.canvasTex('sack-dollar', 128, 128, (c, w, h) => {
      c.fillStyle = '#ffd27a'; c.font = '900 92px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', w / 2, h / 2 + 4);
    });
    const glyph = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: dollar, transparent: true }));
    glyph.position.set(-0.95, 1.05, 0.59); glyph.rotation.x = -0.15; g.add(glyph);
    // Coin pile
    [[-0.2, 0.25, 0.35, 0.24], [0.15, 0.9, 0.25, 0.22], [0.42, 0.6, 0.48, 0.2], [-0.55, 0.75, 0.5, 0.2], [0.72, 0.95, 0.25, 0.22], [0.1, 0.7, 0.05, 0.22], [0.55, 0.7, -0.1, 0.2]].forEach(([x, y, z, r], i) => H.coin(g, x, y, z, r, i % 3 === 0 ? 0xffe07a : cc, i > 4));
    // Hand cart
    const cart = new THREE.Group(); cart.position.set(1.55, 0, 0.05); g.add(cart);
    H.box(cart, 1.1, 0.5, 0.8, 0x4a3620, 0, 0.62, 0, { roughness: 0.75 });
    H.box(cart, 1.2, 0.1, 0.9, 0x33261a, 0, 0.9, 0, { roughness: 0.7 });
    for (const sx of [-1, 1]) {
      H.cyl(cart, 0.28, 0.28, 0.12, 0x2a2018, sx * 0.35, 0.28, 0.42, { rx: Math.PI / 2, seg: 18, roughness: 0.6 });
      H.cyl(cart, 0.1, 0.1, 0.15, gold, sx * 0.35, 0.28, 0.42, { rx: Math.PI / 2, seg: 12, metalness: 0.8 });
    }
    H.beam(cart, [0.5, 0.9, 0], [1.05, 1.42, 0], 0.04, 0x5a4630, { roughness: 0.7 });
    H.beam(cart, [1.0, 1.36, -0.22], [1.0, 1.36, 0.22], 0.045, 0x5a4630, { roughness: 0.7 });
    for (let i = 0; i < 4; i++) flatCoin(H, cart, -0.32 + (i % 2) * 0.42, 0.96 + Math.floor(i / 2) * 0.09, -0.15 + (i % 2) * 0.25, 0.26, i === 2 ? 0xffe07a : cc);
    // Falling coins
    const rain = [H.coin(g, -0.4, 2.4, 0.2, 0.2, cc, true), H.coin(g, 0.2, 2.7, 0.1, 0.18, 0xffe07a, true), H.coin(g, 1.5, 2.5, 0, 0.2, cc, true)];
    H.anim((t) => {
      sack.scale.y = 1.05 + Math.sin(t * 1.5) * 0.025;
      glyph.position.y = 1.05 + Math.sin(t * 1.5) * 0.02;
      rain.forEach((c, i) => {
        const ph = (t * 0.5 + i * 0.31) % 1;
        c.position.y = 2.8 - ph * 1.9;
        c.position.x = [-0.4, 0.2, 1.5][i] + Math.sin(t * 2 + i) * 0.1;
        c.rotation.x = t * 3 + i; c.rotation.z = t * 2;
        c.visible = ph < 0.9;
      });
    });
  },

  goldencoin(H, g, theme, ctx) {
    H.cyl(g, 1.35, 1.55, 0.2, 0x241a0e, 0, 0.1, 0, { seg: 30 });
    H.cyl(g, 0.85, 1.05, 0.34, 0x3a2a12, 0, 0.37, 0, { seg: 26, roughness: 0.55, metalness: 0.3 });
    H.torus(g, 0.86, 0.06, 0xffd24a, 0, 0.55, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
    // Velvet cushion
    const cushion = H.sphere(g, 0.72, 0x8a1630, 0, 0.64, 0, { roughness: 0.95, seg: 22, rings: 14 });
    cushion.scale.set(1.15, 0.3, 0.8);
    H.torus(g, 0.72, 0.045, 0xffd27a, 0, 0.72, 0, { rx: Math.PI / 2, metalness: 0.8, roughness: 0.32, tseg: 32 });
    const c = H.coin(g, 0, 1.66, 0, 0.96, 0xffe066);
    // Light rays
    const rays = new THREE.Group(); rays.position.set(0, 2.5, -0.4); g.add(rays);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = H.cone(rays, 0.12, 2.0, 0xffe07a, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, { transparent: true, opacity: 0.12, emissive: 0xffd24a, emissiveIntensity: 1.2, depthWrite: false, seg: 8 });
      ray.rotation.z = Math.sin(a) * 0.35; ray.rotation.x = Math.cos(a) * 0.35; ray.rotation.z += Math.PI;
    }
    const sparks = [];
    for (let i = 0; i < 8; i++) {
      sparks.push(H.sphere(g, 0.05, 0xfff2b0, Math.cos(i) * 1.0, 1.6 + Math.sin(i * 2) * 0.5, 0.4, { emissive: 0xffe07a, emissiveIntensity: 2.2, seg: 8 }));
    }
    H.anim((t) => {
      c.rotation.y = t * 0.85;
      c.position.y = 1.66 + Math.sin(t * 1.5) * 0.06;
      rays.rotation.y = t * 0.35;
      cushion.scale.x = 1.15 + Math.sin(t * 1.2) * 0.02;
      sparks.forEach((s, i) => { const a = t * 0.9 + i * 0.8; s.position.set(Math.cos(a) * 1.05, 1.5 + Math.sin(t * 1.8 + i) * 0.45, Math.sin(a) * 0.55 + 0.25); s.scale.setScalar(0.7 + Math.abs(Math.sin(t * 3 + i)) * 0.7); });
    });
  },
};

export const TOURNEY_MODELS = {
  puzzleduel(H, g) {
    H.cyl(g, 1.15, 1.35, 0.18, 0x16142a, 0, 0.09, 0, { seg: 28 });
    H.cyl(g, 0.65, 0.82, 0.4, 0x262044, 0, 0.38, 0, { seg: 22, roughness: 0.6 });
    const qTex = H.canvasTex('pd-q', 128, 128, (c, w, h) => {
      c.fillStyle = '#241c44'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9a0ff'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#e8dcff'; c.font = '900 92px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#8a6cff'; c.shadowBlur = 16; c.fillText('?', w / 2, h / 2 + 6);
    });
    const qm = new THREE.MeshStandardMaterial({ map: qTex, roughness: 0.45, metalness: 0.25 });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), qm);
    cube.position.set(0, 1.5, 0); g.add(cube);
    H.octa(g, 0.3, 0x6fd6ff, -1.25, 1.05, 0.15, { emissive: 0x3ab0ff, emissiveIntensity: 0.8, metalness: 0.4 });
    H.octa(g, 0.3, 0xffd27a, 1.25, 1.05, 0.15, { emissive: 0xffa82a, emissiveIntensity: 0.8, metalness: 0.4 });
    H.figure(g, { x: -1.25, z: -0.75, scale: 0.55, coat: 0x3a2a60, hat: 'hood' });
    H.figure(g, { x: 1.25, z: -0.75, scale: 0.55, coat: 0x3a2a1c, hat: 'fedora' });
    H.anim((t) => { cube.rotation.y = t * 0.7; cube.rotation.x = Math.sin(t * 0.9) * 0.25; cube.position.y = 1.5 + Math.sin(t * 1.6) * 0.08; });
  },

  coinwars(H, g, theme, ctx) {
    H.cyl(g, 1.9, 2.05, 0.22, 0x201a12, 0, 0.11, 0, { seg: 36, roughness: 0.75 });
    H.torus(g, 1.9, 0.07, 0xffd24a, 0, 0.23, 0, { rx: Math.PI / 2, metalness: 0.82, roughness: 0.32, tseg: 40 });
    const cc = ctx.coinColor;
    const stacks = [];
    [[-1.25, -0.35, 0xb3262c], [1.25, -0.35, 0x2f6b44], [-1.25, 0.55, 0x3a5a9a], [1.25, 0.55, 0xffb24a]].forEach(([x, z, c], i) => {
      H.cyl(g, 0.32, 0.4, 0.3, 0x2e2418, x, 0.35, z, { seg: 18 });
      const st = new THREE.Group(); st.position.set(x, 0.5, z); g.add(st);
      for (let k = 0; k < 3 + (i % 2); k++) flatCoin(H, st, 0, k * 0.11, 0, 0.26, k % 2 ? cc : 0xffd24a);
      H.box(g, 0.05, 0.9, 0.05, gold, x + 0.42, 0.65, z, { metalness: 0.8 });
      H.box(g, 0.42, 0.28, 0.04, c, x + 0.42, 1.12, z, { roughness: 0.65 });
      stacks.push(st);
    });
    const center = H.coin(g, 0, 1.45, 0, 0.62, 0xffe07a);
    H.torus(g, 0.45, 0.05, 0xffd24a, 0, 0.28, 0.2, { rx: Math.PI / 2, emissive: 0xffb02a, emissiveIntensity: 0.8 });
    H.anim((t) => {
      center.rotation.y = t * 0.95;
      center.position.y = 1.45 + Math.sin(t * 1.7) * 0.08;
      stacks.forEach((s, i) => { s.rotation.y = Math.sin(t * 0.7 + i) * 0.12; });
    });
  },

  brainvsbrain(H, g) {
    H.cyl(g, 1.15, 1.35, 0.18, 0x141a2c, 0, 0.09, 0, { seg: 28 });
    H.cyl(g, 0.62, 0.8, 0.42, 0x222a44, 0, 0.39, 0, { seg: 22, roughness: 0.6 });
    const brain = new THREE.Group(); brain.position.set(0, 1.38, 0); g.add(brain);
    for (const s of [-1, 1]) {
      const hemi = H.sphere(brain, 0.52, 0xf08aa8, s * 0.38, 0, 0, { roughness: 0.55, metalness: 0.05, seg: 22, rings: 16 });
      hemi.scale.set(0.9, 0.82, 1.08);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        H.sphere(brain, 0.2, i % 2 ? 0xff9ab8 : 0xd96a8c, s * 0.38 + Math.cos(a) * 0.34, 0.12 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.42, { roughness: 0.6, seg: 12, rings: 8 });
      }
    }
    H.cyl(brain, 0.16, 0.22, 0.32, 0xc46a84, 0, -0.46, -0.05, { seg: 14, roughness: 0.6 });
    H.box(brain, 0.03, 0.82, 1.0, 0x7a1a34, 0, 0.02, 0.02, { roughness: 0.8 });
    const orbs = [];
    for (let i = 0; i < 4; i++) {
      const tex = H.canvasTex(`brain-${i}`, 64, 64, (c, w, h) => { c.fillStyle = '#16243c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#9ad0ff'; c.lineWidth = 4; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#d8efff'; c.font = '900 34px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['?', '7', '∑', '?'][i], w / 2, h / 2 + 2); });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2, emissive: 0x2a5a9a, emissiveIntensity: 0.3 }));
      g.add(box); orbs.push(box);
    }
    H.anim((t) => {
      brain.position.y = 1.38 + Math.sin(t * 1.3) * 0.06;
      brain.rotation.y = Math.sin(t * 0.6) * 0.28;
      orbs.forEach((b, i) => { const a = t * 0.6 + i * (Math.PI / 2); b.position.set(Math.cos(a) * 1.45, 1.6 + Math.sin(t * 1.5 + i) * 0.28, Math.sin(a) * 0.7); b.rotation.x = t * 0.8 + i; b.rotation.y = t * 0.6; });
    });
  },

  vaultrace(H, g) {
    H.box(g, 3.2, 0.18, 1.8, 0x1c1812, 0, 0.09, 0, { roughness: 0.82 });
    H.box(g, 2.8, 2.5, 0.32, 0x241e18, 0, 1.5, -0.45, { roughness: 0.8 });
    const door = new THREE.Group(); door.position.set(0, 1.5, -0.22); g.add(door);
    H.cyl(door, 1.08, 1.08, 0.2, 0x3a4048, 0, 0, 0, { rx: Math.PI / 2, seg: 40, metalness: 0.6, roughness: 0.4 });
    H.torus(door, 1.08, 0.1, gold, 0, 0, 0, { metalness: 0.85, roughness: 0.3, tseg: 44 });
    H.torus(door, 0.66, 0.05, 0x2a2e34, 0, 0, 0.13, { metalness: 0.7, roughness: 0.4 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; H.sphere(door, 0.065, 0x8a9099, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.12, { metalness: 0.85, roughness: 0.3, seg: 10 }); }
    const handle = new THREE.Group(); handle.position.z = 0.2; door.add(handle);
    H.torus(handle, 0.34, 0.06, gold, 0, 0, 0, { metalness: 0.88, roughness: 0.28, tseg: 28 });
    H.box(handle, 0.74, 0.09, 0.09, gold, 0, 0, 0, { metalness: 0.88, roughness: 0.28 });
    H.box(handle, 0.09, 0.74, 0.09, gold, 0, 0, 0, { metalness: 0.88, roughness: 0.28 });
    H.cyl(handle, 0.14, 0.14, 0.14, gold, 0, 0, 0.05, { rx: Math.PI / 2, seg: 18, metalness: 0.88, roughness: 0.28 });
    // Five racelocks on a beam
    const bar = H.box(g, 2.9, 0.12, 0.24, 0x2a2118, 0, 0.55, 0.55, { roughness: 0.7 });
    for (let i = 0; i < 5; i++) {
      const x = -1.16 + i * 0.58;
      H.box(g, 0.28, 0.28, 0.18, i < 3 ? 0xffd27a : 0x4a4040, x, 0.78, 0.6, { metalness: 0.7, roughness: 0.35, emissive: i < 3 ? 0xffb02a : 0, emissiveIntensity: 0.45 });
      H.torus(g, 0.11, 0.028, 0x1a1c20, x, 0.94, 0.6, { metalness: 0.7, roughness: 0.4, tseg: 20 });
    }
    // Key
    const key = new THREE.Group(); key.position.set(1.35, 1.05, 0.55); key.rotation.z = 0.35; g.add(key);
    H.torus(key, 0.16, 0.045, 0xffe07a, 0, 0, 0, { metalness: 0.88, roughness: 0.28, tseg: 26 });
    H.box(key, 0.08, 0.5, 0.06, 0xffe07a, 0, -0.38, 0, { metalness: 0.88, roughness: 0.28 });
    H.box(key, 0.2, 0.07, 0.06, 0xffe07a, 0.08, -0.55, 0, { metalness: 0.88, roughness: 0.28 });
    H.box(key, 0.16, 0.07, 0.06, 0xffe07a, 0.06, -0.42, 0, { metalness: 0.88, roughness: 0.28 });
    H.anim((t) => { handle.rotation.z = Math.sin(t * 0.8) * 0.5; key.position.y = 1.05 + Math.sin(t * 1.6) * 0.07; key.rotation.z = 0.35 + Math.sin(t * 0.9) * 0.18; bar.position.y = 0.55; });
  },

  doubleorsolve(H, g) {
    H.box(g, 3.2, 0.16, 1.6, 0x1e1812, 0, 0.08, 0, { roughness: 0.82 });
    H.cyl(g, 0.42, 0.55, 0.2, 0x3a2c1c, 0, 0.2, 0, { seg: 20, roughness: 0.65 });
    H.box(g, 0.16, 2.0, 0.16, gold, 0, 1.2, 0, { metalness: 0.82, roughness: 0.32 });
    H.sphere(g, 0.14, 0xffd27a, 0, 2.24, 0, { metalness: 0.85, roughness: 0.3 });
    H.cyl(g, 0.08, 0.1, 0.08, 0x2a2014, 0, 2.02, 0, { seg: 12 });
    const beam = new THREE.Group(); beam.position.set(0, 2.0, 0); g.add(beam);
    H.box(beam, 2.5, 0.09, 0.12, 0xffd27a, 0, 0, 0, { metalness: 0.85, roughness: 0.3 });
    H.sphere(beam, 0.1, 0xffe07a, -1.2, 0, 0, { metalness: 0.85, roughness: 0.3 });
    H.sphere(beam, 0.1, 0xffe07a, 1.2, 0, 0, { metalness: 0.85, roughness: 0.3 });
    // Left pan: coins. Right pan: puzzle cube.
    const panA = new THREE.Group(); panA.position.set(-1.2, 0, 0); beam.add(panA);
    H.cyl(panA, 0.5, 0.38, 0.09, 0x3a4048, 0, -0.78, 0, { seg: 24, metalness: 0.6, roughness: 0.4 });
    H.torus(panA, 0.5, 0.035, gold, 0, -0.74, 0, { rx: Math.PI / 2, metalness: 0.82, roughness: 0.32, tseg: 30 });
    for (const s of [-1, 1]) H.beam(panA, [s * 0.42, 0, 0], [s * 0.4, -0.74, 0], 0.012, 0x9a8a6a, { metalness: 0.7, roughness: 0.4 });
    const cc = 0xffd24a;
    flatCoin(H, panA, -0.1, -0.72, 0, 0.22, cc); flatCoin(H, panA, 0.16, -0.72, 0.08, 0.18, 0xffe07a);
    const panB = new THREE.Group(); panB.position.set(1.2, 0, 0); beam.add(panB);
    H.cyl(panB, 0.5, 0.38, 0.09, 0x3a4048, 0, -0.78, 0, { seg: 24, metalness: 0.6, roughness: 0.4 });
    H.torus(panB, 0.5, 0.035, gold, 0, -0.74, 0, { rx: Math.PI / 2, metalness: 0.82, roughness: 0.32, tseg: 30 });
    for (const s of [-1, 1]) H.beam(panB, [s * 0.42, 0, 0], [s * 0.4, -0.74, 0], 0.012, 0x9a8a6a, { metalness: 0.7, roughness: 0.4 });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), H.mat(0x8a6cff, { roughness: 0.45, metalness: 0.25, emissive: 0x5a3cff, emissiveIntensity: 0.35 }));
    cube.position.set(0, -0.42, 0); cube.rotation.set(0.4, 0.6, 0.2); panB.add(cube);
    H.anim((t) => {
      beam.rotation.z = Math.sin(t * 1.25) * 0.12;
      cube.rotation.y = t * 0.7;
      panA.rotation.z = -beam.rotation.z; panB.rotation.z = -beam.rotation.z;
    });
  },

  survival(H, g, theme) {
    H.cyl(g, 1.8, 1.95, 0.24, 0x241416, 0, 0.12, 0, { seg: 36, roughness: 0.8 });
    H.torus(g, 1.8, 0.08, 0xff7a6a, 0, 0.24, 0, { rx: Math.PI / 2, emissive: 0xff5a4a, emissiveIntensity: 0.7, tseg: 40 });
    // Cage bars along the back
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      const x = Math.cos(a) * 1.62, z = Math.sin(a) * 1.3;
      H.cyl(g, 0.035, 0.035, 2.1, 0x6a7078, x, 1.3, z, { seg: 8, metalness: 0.8, roughness: 0.35 });
    }
    H.torus(g, 1.65, 0.05, 0x6a7078, 0, 2.32, 0, { rx: Math.PI / 2, metalness: 0.8, roughness: 0.35, tseg: 36 });
    // Eight contestants as glowing cores on plinths
    const cols = [0xff6b6b, 0x6fa8ff, 0xffd24a, 0x9dffb9, 0xc48cff, 0xff9a5c, 0x8ff0ff, 0xffe07a];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const x = Math.cos(a) * 1.15, z = Math.sin(a) * 1.15;
      H.cyl(g, 0.2, 0.26, 0.42, 0x33201e, x, 0.45, z, { seg: 14, roughness: 0.65 });
      const isYou = i === 7;
      const orb = H.octa(g, isYou ? 0.3 : 0.23, cols[i], x, 0.95 + (isYou ? 0.2 : 0), z, { emissive: cols[i], emissiveIntensity: isYou ? 1.6 : 0.8, metalness: 0.4, roughness: 0.3 });
      H.anim((t) => { orb.rotation.y = t * 0.9 + i; orb.position.y = 0.95 + (isYou ? 0.24 : 0) + Math.sin(t * 1.8 + i * 0.8) * 0.08; });
    }
    H.cyl(g, 0.45, 0.55, 0.4, 0x3a241e, 0, 0.44, 0, { seg: 20, roughness: 0.6 });
    const hero = H.octa(g, 0.3, 0xffe07a, 0, 1.28, 0, { emissive: 0xffd24a, emissiveIntensity: 1.8, metalness: 0.5, roughness: 0.28 });
    const ring = H.torus(g, 0.55, 0.035, 0xffe07a, 0, 1.26, 0, { rx: Math.PI / 2, emissive: 0xffd24a, emissiveIntensity: 1.2, tseg: 30 });
    H.anim((t) => { hero.rotation.y = t * 0.8; hero.position.y = 1.28 + Math.sin(t * 1.6) * 0.07; ring.rotation.z = t * 0.5; });
  },
};
