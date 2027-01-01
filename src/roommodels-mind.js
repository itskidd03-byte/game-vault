// 3D centerpieces for the 15 Mind Room puzzle tables.
import * as THREE from 'three';

export const MIND_MODELS = {
  combination(H, g) {
    H.box(g, 2.2, 0.2, 1.3, 0x1c1a28, 0, 0.1, 0, { roughness: 0.8 });
    H.box(g, 1.55, 1.0, 0.52, 0x3a4250, 0, 1.02, 0, { metalness: 0.65, roughness: 0.38 });
    H.torus(g, 0.56, 0.12, 0x9aa4b2, 0, 1.56, 0, { metalness: 0.82, roughness: 0.3, tseg: 36 });
    H.box(g, 1.62, 0.14, 0.58, 0x8fa8ff, 0, 1.5, 0, { emissive: 0x5a78ff, emissiveIntensity: 0.6, roughness: 0.4 });
    const dials = [];
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Group(); d.position.set(-0.45 + i * 0.45, 1.02, 0.32); g.add(d);
      H.cyl(d, 0.2, 0.2, 0.14, 0xffd27a, 0, 0, 0, { rx: Math.PI / 2, seg: 22, metalness: 0.85, roughness: 0.3 });
      H.cyl(d, 0.12, 0.12, 0.17, 0x1a1820, 0, 0, 0, { rx: Math.PI / 2, seg: 18 });
      H.box(d, 0.05, 0.14, 0.06, 0xffd27a, 0, 0.12, 0.06, { metalness: 0.85 });
      dials.push(d);
    }
    H.anim((t) => { dials.forEach((d, i) => { d.rotation.z = Math.round((t * 0.5 + i * 0.35) * 2) * 0.35 + Math.sin(t + i) * 0.1; }); });
  },

  sliding(H, g) {
    H.cyl(g, 0.9, 1.05, 0.18, 0x141a2c, 0, 0.09, 0, { seg: 24 });
    const tray = new THREE.Group(); tray.position.set(0, 1.0, 0); tray.rotation.x = -0.5; g.add(tray);
    H.box(tray, 1.92, 0.14, 1.92, 0x4a3624, 0, 0, 0, { roughness: 0.62 });
    H.box(tray, 1.74, 0.06, 1.74, 0x1a2030, 0, 0.09, 0);
    const nums = ['1', '2', '3', '4', '5', '6', '7', '8', ''];
    const tiles = [];
    nums.forEach((n, i) => {
      const r = Math.floor(i / 3), c = i % 3;
      if (!n) return;
      const x = (c - 1) * 0.56, z = (r - 1) * 0.56;
      H.box(tray, 0.5, 0.1, 0.5, 0x2c3a5a, x, 0.17, z, { roughness: 0.45, metalness: 0.15 });
      const tex = H.canvasTex(`tile-${n}`, 96, 96, (ctx, w, h) => {
        ctx.fillStyle = '#243350'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#6fd6ff'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.fillStyle = '#d8f2ff'; ctx.font = '900 52px "Segoe UI", Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, w / 2, h / 2 + 3);
      });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: 0x1a3a5a, emissiveIntensity: 0.35 }));
      face.rotation.x = -Math.PI / 2; face.position.set(x, 0.225, z); tray.add(face);
      if (n === '5') tiles.push(face);
    });
    H.anim((t) => { tray.rotation.z = Math.sin(t * 0.8) * 0.05; if (tiles[0]) tiles[0].position.x = -0.56 + Math.max(0, Math.sin(t * 1.3)) * 0.56; });
  },

  checkmate(H, g) {
    H.cyl(g, 0.9, 1.1, 0.2, 0x181430, 0, 0.1, 0, { seg: 24 });
    const board = new THREE.Group(); board.position.set(0, 0.75, 0); board.rotation.x = 0.35; g.add(board);
    H.box(board, 2.05, 0.12, 2.05, 0x4a3424, 0, 0, 0, { roughness: 0.6 });
    const tex = H.canvasTex('mind-board', 256, 256, (c, w, h) => {
      const n = 8, s = w / n;
      for (let r = 0; r < n; r++) for (let f = 0; f < n; f++) { c.fillStyle = (r + f) % 2 ? '#d9c8f2' : '#4a3a6a'; c.fillRect(f * s, r * s, s, s); }
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.86), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.066; board.add(top);
    const q = H.chessPiece(board, 'q', 0xe9e2ff, 0.35, 0.07, 0.3, 1.7);
    H.chessPiece(board, 'k', 0x4a2a5a, -0.4, 0.07, -0.1, 1.8);
    H.chessPiece(board, 'r', 0xb48cff, -0.55, 0.07, 0.55, 1.3);
    H.chessPiece(board, 'p', 0xe9e2ff, 0.6, 0.07, -0.5, 1.1);
    const crown = new THREE.Group(); crown.position.set(0, 1.85, 0); g.add(crown);
    H.cyl(crown, 0.24, 0.3, 0.2, 0xffd27a, 0, 0, 0, { seg: 14, metalness: 0.85, roughness: 0.3 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; H.cone(crown, 0.065, 0.22, 0xffd27a, Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22, { seg: 8, metalness: 0.85, roughness: 0.3 }); }
    H.anim((t) => { crown.rotation.y = t * 0.8; crown.position.y = 1.85 + Math.sin(t * 1.5) * 0.08; q.rotation.y = Math.sin(t * 0.6) * 0.25; });
  },

  wires(H, g) {
    H.box(g, 2.9, 0.16, 0.9, 0x101c28, 0, 0.08, 0, { roughness: 0.8 });
    H.box(g, 2.7, 1.25, 0.16, 0x142436, 0, 1.1, -0.25, { roughness: 0.7 });
    H.box(g, 2.8, 0.08, 0.2, 0x7dffd0, 0, 1.76, -0.25, { emissive: 0x3de0b0, emissiveIntensity: 0.8 });
    const cols = [0xff6b6b, 0xffd24a, 0x6fd6ff, 0x9dffb9];
    const lights = [];
    for (let i = 0; i < 4; i++) {
      const y = 0.62 + i * 0.26;
      H.box(g, 0.3, 0.2, 0.14, cols[i], -1.05, y, -0.08, { emissive: cols[i], emissiveIntensity: 0.55, roughness: 0.4 });
      H.box(g, 0.3, 0.2, 0.14, cols[3 - i], 1.05, y, -0.08, { emissive: cols[3 - i], emissiveIntensity: 0.55, roughness: 0.4 });
      const p = H.tube(g, [[-0.9, y, -0.06], [-0.6, y + (i % 2 ? 0.4 : -0.32), 0.22], [-0.2, y + (i % 2 ? -0.22 : 0.36), 0.3], [0.25, y + 0.22, 0.3], [0.62, y + (i % 2 ? -0.28 : 0.25), 0.2], [0.9, y, -0.06]], 0.034, cols[i], { emissive: cols[i], emissiveIntensity: 0.45, roughness: 0.45 });
      lights.push(p);
    }
    H.anim((t) => { lights.forEach((l, i) => { l.scale.x = 1 + Math.sin(t * 2.2 + i) * 0.02; }); });
  },

  shapes(H, g) {
    H.cyl(g, 1.0, 1.2, 0.16, 0x1c1828, 0, 0.08, 0, { seg: 24 });
    H.cyl(g, 0.55, 0.68, 0.34, 0x302840, 0, 0.33, 0, { seg: 20 });
    // Silhouette frame behind
    const frame = new THREE.Group(); frame.position.set(0, 1.55, -0.65); g.add(frame);
    H.box(frame, 2.5, 0.1, 0.12, 0xffb86c, 0, 1.1, 0, { emissive: 0xff9a3c, emissiveIntensity: 0.5 });
    H.box(frame, 2.5, 0.1, 0.12, 0xffb86c, 0, -1.1, 0, { emissive: 0xff9a3c, emissiveIntensity: 0.5 });
    H.box(frame, 0.1, 2.3, 0.12, 0xffb86c, -1.2, 0, 0, { emissive: 0xff9a3c, emissiveIntensity: 0.5 });
    H.box(frame, 0.1, 2.3, 0.12, 0xffb86c, 1.2, 0, 0, { emissive: 0xff9a3c, emissiveIntensity: 0.5 });
    const sh1 = H.octa(g, 0.4, 0xffb86c, -0.65, 1.45, 0.1, { metalness: 0.45, roughness: 0.35 });
    const sh2 = H.cone(g, 0.36, 0.7, 0x8fd0ff, 0.1, 1.3, 0.15, { seg: 4, metalness: 0.4, roughness: 0.35 });
    const sh3 = H.box(g, 0.55, 0.55, 0.55, 0xc49aff, 0.8, 1.6, 0.05, { metalness: 0.4, roughness: 0.35, rx: 0.5, ry: 0.5 });
    const sh4 = H.torus(g, 0.3, 0.1, 0xffe07a, -0.1, 1.95, -0.2, { metalness: 0.5, roughness: 0.35 });
    H.anim((t) => {
      sh1.rotation.y = t * 0.8; sh1.position.y = 1.45 + Math.sin(t * 1.6) * 0.1;
      sh2.rotation.y = -t * 0.7; sh2.position.y = 1.3 + Math.sin(t * 1.4 + 1) * 0.1;
      sh3.rotation.y = t * 0.6 + t; sh3.position.y = 1.6 + Math.sin(t * 1.7 + 2) * 0.1;
      sh4.rotation.x = t * 0.5; sh4.position.y = 1.95 + Math.sin(t * 1.2 + 3) * 0.08;
    });
  },

  memorytest(H, g) {
    const cols = [0xff6b8a, 0x6fa8ff, 0x7dffb0, 0xffd24a];
    const orbs = [];
    for (let i = 0; i < 4; i++) {
      const x = -1.65 + i * 1.1;
      H.cyl(g, 0.34, 0.44, 0.72, 0x241c34, x, 0.36, 0, { seg: 20, roughness: 0.6 });
      H.torus(g, 0.36, 0.05, 0xff8ad8, x, 0.72, 0, { rx: Math.PI / 2, emissive: 0xff8ad8, emissiveIntensity: 0.6 });
      const orb = H.sphere(g, 0.3, cols[i], x, 1.12, 0, { emissive: cols[i], emissiveIntensity: 1.2, roughness: 0.25, seg: 22 });
      const ring = H.torus(g, 0.44, 0.035, cols[i], x, 1.12, 0, { rx: Math.PI / 2, emissive: cols[i], emissiveIntensity: 0.9, tseg: 30 });
      orbs.push({ orb, ring });
      H.anim((t) => {
        const phase = (t * 0.75 - i * 0.22) % 1;
        const active = phase > 0.78 ? Math.sin(((phase - 0.78) / 0.22) * Math.PI) : 0;
        orb.scale.setScalar(0.9 + active * 0.35);
        orb.position.y = 1.12 + active * 0.12;
        ring.rotation.z = t * 0.6 + i;
        ring.scale.setScalar(1 + active * 0.22);
      });
    }
  },

  labyrinth(H, g) {
    H.box(g, 2.8, 0.18, 2.5, 0x121c18, 0, 0.09, 0, { roughness: 0.85 });
    const walls = [[-0.8, -0.65, 1.2, 0.12], [-0.8, 0.55, 1.2, 0.12], [0.15, -0.15, 0.12, 1.3], [0.95, 0.35, 0.12, 1.1], [-0.15, 1.0, 1.3, 0.12], [0.95, -0.65, 0.12, 0.8], [-1.15, 0.05, 0.12, 0.8]];
    for (const [x, z, w, d] of walls) H.box(g, w, 0.42, d, 0x2a4a3e, x, 0.4, z, { roughness: 0.75 });
    H.box(g, 0.36, 0.06, 0.36, 0x2fd780, 0.15, 0.22, -0.9, { emissive: 0x1fd873, emissiveIntensity: 1.4 });
    const ball = H.sphere(g, 0.13, 0xffd24a, 0, 0.32, 0, { metalness: 0.85, roughness: 0.25, emissive: 0xffb02a, emissiveIntensity: 0.7 });
    const skull = new THREE.Group(); skull.position.set(1.05, 0.6, -1.0); g.add(skull);
    H.sphere(skull, 0.2, 0xe8e6dc, 0, 0, 0, { roughness: 0.7 });
    H.box(skull, 0.2, 0.16, 0.16, 0xe8e6dc, 0, -0.18, 0.02);
    for (const s of [-1, 1]) H.sphere(skull, 0.045, 0x0a0a0a, s * 0.075, 0.02, 0.16, { seg: 8 });
    H.anim((t) => {
      const a = t * 1.1;
      ball.position.x = Math.sin(a) * 0.62;
      ball.position.z = Math.cos(a * 1.3) * 0.72;
      ball.position.y = 0.33 + Math.abs(Math.sin(t * 4)) * 0.05;
      skull.rotation.y = Math.sin(t * 1.6) * 0.35;
      skull.position.y = 0.6 + Math.sin(t * 2.1) * 0.04;
    });
  },

  decoder(H, g) {
    H.box(g, 2.2, 0.16, 0.8, 0x12182c, 0, 0.08, 0, { roughness: 0.8 });
    H.box(g, 0.34, 0.55, 0.34, 0x1c243c, 0, 0.42, -0.1, { roughness: 0.6 });
    const outer = new THREE.Group(); outer.position.set(0, 1.5, 0); g.add(outer);
    H.cyl(outer, 1.0, 1.0, 0.12, 0x2a3858, 0, 0, 0, { rx: Math.PI / 2, seg: 40, metalness: 0.6, roughness: 0.4 });
    H.torus(outer, 1.0, 0.08, 0x9ad0ff, 0, 0, 0, { metalness: 0.85, roughness: 0.3, tseg: 44, emissive: 0x4a9aff, emissiveIntensity: 0.35 });
    const inner = new THREE.Group(); inner.position.set(0, 1.5, 0.1); g.add(inner);
    H.cyl(inner, 0.62, 0.62, 0.14, 0x1a2438, 0, 0, 0, { rx: Math.PI / 2, seg: 32, metalness: 0.6, roughness: 0.4 });
    H.torus(inner, 0.62, 0.06, 0xffd27a, 0, 0, 0, { metalness: 0.85, roughness: 0.3, emissive: 0xffb02a, emissiveIntensity: 0.3 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      H.box(outer, 0.12, 0.16, 0.1, i % 2 ? 0x9ad0ff : 0x6a8ad0, Math.sin(a) * 0.86, Math.cos(a) * 0.86, 0.1, { rz: -a, emissive: 0x4a8aff, emissiveIntensity: 0.35 });
      const b = a + 0.26;
      H.box(inner, 0.09, 0.12, 0.1, 0xffd27a, Math.sin(b) * 0.5, Math.cos(b) * 0.5, 0.1, { rz: -b });
    }
    const eye = H.octa(g, 0.3, 0x9ad0ff, 0, 1.5, 0.32, { emissive: 0x4aa0ff, emissiveIntensity: 1.5, metalness: 0.5, roughness: 0.25 });
    H.anim((t) => { outer.rotation.z = t * 0.3; inner.rotation.z = -t * 0.55; eye.rotation.y = t * 0.9; });
  },

  gears(H, g) {
    H.box(g, 2.9, 0.16, 0.7, 0x1a1820, 0, 0.08, 0, { roughness: 0.8 });
    H.box(g, 2.6, 1.9, 0.16, 0x221e28, 0, 1.15, -0.55, { roughness: 0.75 });
    H.box(g, 2.7, 0.1, 0.22, 0xffc46c, 0, 2.12, -0.55, { emissive: 0xffa030, emissiveIntensity: 0.5 });
    const g1 = H.gear(g, 0.72, 12, 0xffc46c, 0.14);
    g1.position.set(-0.2, 1.2, 0.05);
    const g2 = H.gear(g, 0.46, 9, 0x9ad0ff, 0.14);
    g2.position.set(-1.25, 0.95, 0.05);
    const g3 = H.gear(g, 0.52, 10, 0xff8a5c, 0.14);
    g3.position.set(0.88, 1.52, 0.05);
    for (const [x, y] of [[-0.2, 1.2], [-1.25, 0.95], [0.88, 1.52]]) H.cyl(g, 0.12, 0.12, 0.24, 0x5a5f66, x, y, 0.05, { rx: Math.PI / 2, seg: 14, metalness: 0.85, roughness: 0.3 });
    H.anim((t) => {
      g1.rotation.z = t * 0.7;
      g2.rotation.z = -t * 1.12;
      g3.rotation.z = -t * 0.98;
    });
  },

  matchstick(H, g) {
    H.box(g, 1.6, 0.24, 0.8, 0x2a1a12, 0, 0.12, 0, { roughness: 0.8 });
    H.box(g, 0.3, 1.1, 0.3, 0x3a261a, 0, 0.7, -0.2, { roughness: 0.8 });
    const slate = new THREE.Group(); slate.position.set(0, 1.35, 0); slate.rotation.x = -0.18; g.add(slate);
    H.box(slate, 2.7, 1.55, 0.12, 0x1c1410, 0, 0, 0, { roughness: 0.85 });
    H.box(slate, 2.5, 1.36, 0.04, 0x2c2a28, 0, 0, 0.07, { roughness: 0.9 });
    const stick = (x1, y1, x2, y2) => {
      H.beam(slate, [x1, y1, 0.11], [x2, y2, 0.11], 0.032, 0xe8d8b0, { roughness: 0.8, seg: 8 });
      H.sphere(slate, 0.055, 0xff5a2a, x2, y2, 0.11, { emissive: 0xff3a1a, emissiveIntensity: 1.4, seg: 8 });
    };
    // VI + IV = X made from matchsticks.
    stick(-1.02, 0.42, -0.86, 0.02); stick(-1.02, 0.42, -1.18, 0.02);
    stick(-0.68, 0.4, -0.68, -0.02); stick(-0.44, 0.42, -0.44, -0.02);
    stick(-0.18, 0.2, 0.02, 0.2); stick(-0.08, 0.32, -0.08, 0.08);
    stick(0.28, 0.4, 0.28, -0.02); stick(0.52, 0.42, 0.36, 0.02); stick(0.52, 0.42, 0.68, 0.02);
    stick(0.84, 0.24, 1.12, 0.24); stick(0.84, 0.08, 1.12, 0.08);
    stick(1.36, 0.42, 1.6, 0.0); stick(1.36, 0.0, 1.6, 0.42);
    const flame = H.cone(slate, 0.09, 0.26, 0xffb24a, -1.35, 0.55, 0.12, { emissive: 0xff7a2a, emissiveIntensity: 2.4, seg: 10 });
    H.box(slate, 0.05, 0.5, 0.05, 0xe8d8b0, -1.4, 0.25, 0.12, { rz: 0.35 });
    H.anim((t) => { flame.scale.y = 0.8 + Math.sin(t * 9) * 0.25; flame.scale.x = 0.9 + Math.sin(t * 7) * 0.12; slate.rotation.z = Math.sin(t * 0.6) * 0.015; });
  },

  safecracker(H, g) {
    H.box(g, 2.6, 0.18, 1.1, 0x1c1a16, 0, 0.09, 0, { roughness: 0.8 });
    const safe = new THREE.Group(); safe.position.set(-0.35, 1.05, 0); g.add(safe);
    H.box(safe, 1.7, 1.8, 1.2, 0x3a3f45, 0, 0, 0, { metalness: 0.55, roughness: 0.4 });
    H.box(safe, 1.5, 1.6, 0.1, 0x4a525c, 0, 0, 0.62, { metalness: 0.6, roughness: 0.35 });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) H.box(safe, 0.12, 0.12, 0.14, 0x8a9099, sx * 0.66, sy * 0.68, 0.68, { metalness: 0.8 });
    const dial = new THREE.Group(); dial.position.set(-0.18, 0, 0.7); safe.add(dial);
    H.cyl(dial, 0.34, 0.34, 0.12, 0xffd27a, 0, 0, 0, { rx: Math.PI / 2, seg: 28, metalness: 0.88, roughness: 0.28 });
    H.torus(dial, 0.34, 0.055, 0x1a1c20, 0, 0, 0.05, { metalness: 0.7, roughness: 0.4 });
    for (let i = 0; i < 6; i++) H.box(dial, 0.58, 0.035, 0.04, 0x1a1c20, 0, 0, 0.08, { rz: i * Math.PI / 6 });
    H.cyl(dial, 0.12, 0.12, 0.2, 0x1a1c20, 0, 0, 0.12, { rx: Math.PI / 2, seg: 16 });
    const handle = new THREE.Group(); handle.position.set(0.42, 0, 0.7); safe.add(handle);
    H.torus(handle, 0.24, 0.055, 0x8a9099, 0, 0, 0, { metalness: 0.85, roughness: 0.3, tseg: 26 });
    H.box(handle, 0.52, 0.08, 0.08, 0x8a9099, 0, 0, 0, { metalness: 0.85, roughness: 0.3 });
    H.box(handle, 0.08, 0.52, 0.08, 0x8a9099, 0, 0, 0, { metalness: 0.85, roughness: 0.3 });
    H.stack(g, 1.35, 0.18, 0.2, 5, 0x3f8a5a, 0.18);
    H.stack(g, 1.15, 0.18, -0.15, 3, 0x2f6a44, 0.18);
    H.box(g, 0.8, 0.06, 0.36, 0x1a1410, 1.3, 0.24, 0.42, { ry: 0.2 });
    H.anim((t) => { dial.rotation.z = -t * 0.75; handle.rotation.z = Math.sin(t * 0.7) * 0.3; });
  },

  colorchaos(H, g) {
    H.box(g, 2.7, 0.18, 0.9, 0x101e30, 0, 0.09, 0, { roughness: 0.8 });
    H.box(g, 2.5, 0.16, 0.72, 0x243a52, 0, 0.82, 0, { roughness: 0.6, metalness: 0.3 });
    const cols = [0x4ad8ff, 0xff5a9a, 0xffd24a, 0x5ae08a, 0xc48cff];
    const glass = H.mat(0xbfe8ff, { transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.2 });
    const liquids = [];
    for (let i = 0; i < 5; i++) {
      const x = -1.0 + i * 0.5;
      H.cyl(g, 0.17, 0.17, 1.15, glass, x, 1.47, 0, { seg: 18 });
      H.torus(g, 0.17, 0.025, 0xbfe8ff, x, 2.05, 0, { rx: Math.PI / 2, transparent: true, opacity: 0.4, roughness: 0.2 });
      const segs = 2 + (i % 2);
      for (let k = 0; k < segs; k++) {
        const lq = H.cyl(g, 0.14, 0.14, 0.3, cols[(i + k) % cols.length], x, 0.98 + k * 0.3, 0, { seg: 16, emissive: cols[(i + k) % cols.length], emissiveIntensity: 0.35, roughness: 0.3, transparent: true, opacity: 0.9 });
        liquids.push(lq);
      }
      H.cyl(g, 0.2, 0.2, 0.05, 0x9aa4b2, x, 2.08, 0, { metalness: 0.7, roughness: 0.4, seg: 16 });
      H.torus(g, 0.2, 0.03, 0xc48cff, x, 0.86, 0, { rx: Math.PI / 2, emissive: 0xc48cff, emissiveIntensity: 0.4 });
    }
    // Tilted tube pouring into the middle one.
    const pour = new THREE.Group(); pour.position.set(0.48, 2.5, 0.12); pour.rotation.z = -1.05; g.add(pour);
    H.cyl(pour, 0.16, 0.16, 0.8, glass, 0, 0, 0, { seg: 16 });
    H.cyl(pour, 0.13, 0.13, 0.45, 0x5ae08a, 0, -0.16, 0, { seg: 14, emissive: 0x3ad078, emissiveIntensity: 0.45 });
    H.anim((t) => { liquids.forEach((l, i) => { l.position.y += Math.sin(t * 2 + i) * 0.0006; }); pour.rotation.z = -1.05 + Math.sin(t * 1.2) * 0.12; pour.position.y = 2.5 + Math.sin(t * 1.6) * 0.05; });
  },

  crossing(H, g) {
    H.box(g, 1.5, 0.3, 1.8, 0x1e4a2e, -2.05, 0.15, 0, { roughness: 0.95 });
    H.box(g, 1.5, 0.3, 1.8, 0x1e4a2e, 2.05, 0.15, 0, { roughness: 0.95 });
    const water = H.box(g, 2.7, 0.14, 1.8, 0x2a6a9a, 0, 0.09, 0, { transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.35, emissive: 0x123a5a, emissiveIntensity: 0.3 });
    for (let i = 0; i < 2; i++) H.box(g, 0.12, 0.65, 0.12, 0x2a4a3a, -1.28, 0.5, -0.7 + i * 1.4, { roughness: 0.8 });
    for (let i = 0; i < 5; i++) H.cyl(g, 0.2, 0.26, 0.22, 0x3a6a4a, -2.4 + i * 1.2, 0.36, -0.95, { seg: 8, roughness: 0.95 });
    const boat = new THREE.Group(); boat.position.set(0, 0.22, 0.1); g.add(boat);
    H.box(boat, 1.15, 0.22, 0.52, 0x6a4224, 0, 0.12, 0, { roughness: 0.8 });
    H.box(boat, 1.25, 0.1, 0.1, 0x3a2414, 0, 0.24, 0.24, { roughness: 0.8 });
    H.box(boat, 1.25, 0.1, 0.1, 0x3a2414, 0, 0.24, -0.24, { roughness: 0.8 });
    H.cyl(boat, 0.035, 0.045, 1.25, 0x8a6a3a, 0, 0.85, 0, { seg: 8, roughness: 0.7 });
    H.box(boat, 0.52, 0.62, 0.04, 0xe8dcc0, 0.3, 0.9, 0, { roughness: 0.8 });
    H.beam(boat, [-0.25, 0.95, 0.2], [-1.0, 0.35, 0.55], 0.03, 0x8a6a3a, { roughness: 0.7 });
    [0xff6b6b, 0x6fa8ff, 0xffd24a].forEach((c, i) => {
      H.sphere(boat, 0.12, c, -0.32 + i * 0.3, 0.42 + (i === 1 ? 0.1 : 0), i === 2 ? -0.16 : 0.14, { emissive: c, emissiveIntensity: 0.35, roughness: 0.5, seg: 12 });
      H.sphere(boat, 0.075, 0xe0b48a, -0.32 + i * 0.3, 0.58 + (i === 1 ? 0.1 : 0), i === 2 ? -0.16 : 0.14, { roughness: 0.7, seg: 10 });
    });
    H.anim((t) => {
      boat.position.x = Math.sin(t * 0.55) * 1.25;
      boat.position.y = 0.22 + Math.sin(t * 1.8) * 0.025;
      boat.rotation.z = Math.sin(t * 1.3) * 0.04;
      water.position.y = 0.09 + Math.sin(t * 1.2) * 0.012;
    });
  },

  laser(H, g) {
    H.box(g, 3.0, 0.16, 1.9, 0x161222, 0, 0.08, 0, { roughness: 0.8 });
    H.box(g, 2.8, 0.06, 1.7, 0x241c36, 0, 0.18, 0, { roughness: 0.6 });
    H.box(g, 0.5, 0.36, 0.4, 0x3a3448, -1.25, 0.4, 0.2, { metalness: 0.5, roughness: 0.45 });
    const lens = H.cyl(g, 0.12, 0.12, 0.08, 0xff3b4a, -0.99, 0.42, 0.2, { rz: Math.PI / 2, emissive: 0xff2a3a, emissiveIntensity: 2.4, seg: 14 });
    // Mirrors on posts
    const mirrors = [[-0.65, 0.55, -0.35, 0.6], [0.05, 0.55, -0.1, -0.7], [0.7, 0.55, 0.35, 0.5], [1.25, 0.55, -0.25, -0.4]];
    for (const [x, y, z, rz] of mirrors) {
      H.cyl(g, 0.04, 0.04, 0.5, 0x5a5f66, x, 0.42, z, { seg: 8, metalness: 0.8, roughness: 0.35 });
      H.box(g, 0.05, 0.42, 0.32, 0xbfe8ff, x, 0.72, z, { rz, ry: 0.4, metalness: 0.9, roughness: 0.15 });
    }
    const beamMat = H.mat(0xff4a5a, { emissive: 0xff1a3a, emissiveIntensity: 2.4, roughness: 0.3 });
    H.box(g, 1.05, 0.035, 0.035, beamMat, -0.55, 0.56, 0.04, {});
    H.box(g, 0.035, 0.035, 0.42, beamMat, -0.035, 0.56, -0.18, {});
    H.box(g, 0.68, 0.035, 0.035, beamMat, 0.34, 0.56, -0.06, { ry: -0.2 });
    H.box(g, 0.035, 0.035, 0.58, beamMat, 0.7, 0.56, 0.06, {});
    H.box(g, 0.6, 0.035, 0.035, beamMat, 0.98, 0.56, -0.06, { ry: 0.2 });
    const crystals = [];
    [[-1.25, 0.36, -0.55], [0.05, 0.36, 0.6], [1.15, 0.36, 0.62]].forEach(([x, y, z], i) => {
      H.cyl(g, 0.16, 0.22, 0.12, 0x2a2438, x, 0.24, z, { seg: 12, metalness: 0.5 });
      const c = H.octa(g, 0.24, 0x6fe8ff, x, 0.56, z, { emissive: 0x3ad0ff, emissiveIntensity: 1.5, roughness: 0.2, metalness: 0.3 });
      crystals.push(c);
    });
    H.anim((t) => {
      lens.material.emissiveIntensity = 2.0 + Math.abs(Math.sin(t * 6)) * 0.6;
      beamMat.emissiveIntensity = 2.1 + Math.sin(t * 8) * 0.4;
      crystals.forEach((c, i) => { c.rotation.y = t * 0.9 + i; c.position.y = 0.56 + Math.sin(t * 1.8 + i) * 0.04; });
    });
  },

  finalriddle(H, g) {
    H.box(g, 3.4, 0.16, 1.6, 0x181226, 0, 0.08, 0, { roughness: 0.85 });
    H.box(g, 3.0, 0.14, 0.5, 0x22183a, 0, 0.23, 0.6);
    H.box(g, 2.6, 0.14, 0.4, 0x2c2048, 0, 0.36, 0.35);
    H.box(g, 2.7, 2.7, 0.36, 0x1c1430, 0, 1.62, 0, { roughness: 0.8 });
    H.box(g, 2.2, 2.35, 0.2, 0x120c20, 0, 1.55, 0.2);
    for (const s of [-1, 1]) {
      H.box(g, 1.02, 2.25, 0.14, 0x2a1c44, s * 0.55, 1.55, 0.32, { roughness: 0.65 });
      H.box(g, 0.08, 2.4, 0.2, 0xd0a8ff, s * 1.0, 1.55, 0.36, { emissive: 0xc88aff, emissiveIntensity: 0.8, metalness: 0.4 });
      H.cyl(g, 0.14, 0.18, 2.5, 0x241a3c, s * 1.72, 1.3, 0, { seg: 14, roughness: 0.75 });
      H.sphere(g, 0.1, 0xd0a8ff, s * 1.72, 2.62, 0, { emissive: 0xb87aff, emissiveIntensity: 1.8, seg: 10 });
    }
    const rings = [];
    [[0xd0a8ff, 1.92], [0xffd27a, 1.42], [0x8ff0ff, 0.92]].forEach(([c, y], i) => {
      const ring = new THREE.Group(); ring.position.set(0, y, 0.42); g.add(ring);
      H.torus(ring, 0.28, 0.07, c, 0, 0, 0, { emissive: c, emissiveIntensity: 1.0, metalness: 0.5, roughness: 0.3, tseg: 28 });
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; H.box(ring, 0.09, 0.2, 0.08, c, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0, { rz: a, emissive: c, emissiveIntensity: 0.7, metalness: 0.5 }); }
      rings.push(ring);
    });
    const keyhole = H.glow(0xffe27a, 2.2);
    H.cyl(g, 0.09, 0.09, 0.1, keyhole, 0, 0.52, 0.42, { rx: Math.PI / 2, seg: 14 });
    H.box(g, 0.07, 0.16, 0.08, keyhole, 0, 0.45, 0.42);
    const skull = new THREE.Group(); skull.position.set(0, 2.68, 0.2); g.add(skull);
    H.sphere(skull, 0.24, 0xe8e2d8, 0, 0, 0, { roughness: 0.72 });
    H.box(skull, 0.24, 0.16, 0.18, 0xe8e2d8, 0, -0.2, 0.02, { roughness: 0.72 });
    for (const s of [-1, 1]) H.sphere(skull, 0.055, 0x080808, s * 0.085, 0.02, 0.19, { seg: 8 });
    H.anim((t) => {
      rings.forEach((r, i) => { r.rotation.z = (i % 2 ? -1 : 1) * t * 0.65; r.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.05); });
      skull.rotation.y = Math.sin(t * 1.4) * 0.3;
    });
  },
};
