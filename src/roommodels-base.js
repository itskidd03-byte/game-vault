// 3D models for the base vault rooms, VIP table and THE HOUSE.
import * as THREE from 'three';

const wood = 0x4a2c17, woodDark = 0x2b180d, gold = 0xd9a54c, steel = 0x8a9099, dark = 0x17140f;

function boardTexture(H) {
  return H.canvasTex('chess-board-3d', 256, 256, (g, w, h) => {
    const n = 8, c = w / n;
    for (let r = 0; r < n; r++) for (let f = 0; f < n; f++) {
      g.fillStyle = (r + f) % 2 ? '#d9c39a' : '#6d3c26';
      g.fillRect(f * c, r * c, c, c);
    }
    g.strokeStyle = 'rgba(20,10,4,0.8)'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  });
}

export const BASE_MODELS = {
  chess(H, g, theme) {
    H.cyl(g, 1.0, 1.3, 0.12, woodDark, 0, 0.06, 0, { seg: 28 });
    H.cyl(g, 0.45, 0.7, 0.68, wood, 0, 0.42, 0, { seg: 12, roughness: 0.7 });
    H.box(g, 2.45, 0.14, 2.45, woodDark, 0, 0.82, 0, { roughness: 0.72 });
    H.box(g, 2.58, 0.05, 2.58, gold, 0, 0.895, 0, { metalness: 0.75, roughness: 0.35 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshStandardMaterial({ map: boardTexture(H), roughness: 0.55, metalness: 0.05 }));
    board.rotation.x = -Math.PI / 2; board.position.y = 0.925; g.add(board);
    const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    for (let i = 0; i < 8; i++) {
      const x = -0.98 + i * 0.28;
      H.chessPiece(g, 'p', 0xe9dfc8, x, 0.925, 0.86, 0.9);
      H.chessPiece(g, back[i], 0xe9dfc8, x, 0.925, 1.08, 1.15);
      H.chessPiece(g, 'p', 0x7a1518, x, 0.925, -0.85, 0.9);
      H.chessPiece(g, back[i], 0x5a1116, x, 0.925, -1.06, 1.15);
    }
    H.chessPiece(g, 'q', 0xe9dfc8, 0.42, 0.925, 0.42, 1.35);
    H.chessPiece(g, 'n', 0x5a1116, -0.56, 0.925, 0.2, 1.45);
    H.stack(g, 1.48, 0.88, 0.9, 4, 0xb3262c, 0.13);
    H.stack(g, 1.55, 0.88, 0.55, 3, 0x1c1c1e, 0.13);
    const king = H.chessPiece(g, 'k', 0xd9a54c, 0, 1.5, 0, 0.9);
    H.anim((t) => { king.rotation.y = t * 0.8; king.position.y = 1.5 + Math.sin(t * 1.6) * 0.05; });
  },

  poker(H, g) {
    const top = H.table(g, { r: 1.32, top: 0.82, color: 0x1a563c, rim: 0x4a2c17, oval: 1.3 });
    const hand = [['A', 's'], ['K', 'h'], ['Q', 'd'], ['J', 'c'], ['10', 's']];
    hand.forEach(([r, s], i) => H.card(g, r, s, (i - 2) * 0.24, 1.08, 0.12, (i - 2) * -0.14));
    ['7', 'h', '8', 'd', '9', 'c'].forEach((v, i) => {
      if (i % 2 === 0) H.card(g, v, ['h', 'd', 'c'][i / 2], (i - 1) * 0.28, 0.855, 0.62, 0.05);
    });
    H.stack(g, -0.95, 0.84, 0.35, 6, 0xb3262c, 0.16);
    H.stack(g, -0.72, 0.84, 0.62, 3, 0x1c2e4a, 0.15);
    H.stack(g, 0.92, 0.84, 0.48, 5, 0x2f6b44, 0.16);
    H.stack(g, 1.2, 0.84, 0.15, 2, 0xe8e2d2, 0.14);
    H.revolver(g, 1.25, 0.955, -0.35, 1.15, -0.45);
    H.figure(g, { x: -0.2, y: 0, z: -1.45, scale: 0.95, ry: 0.1, coat: 0x2a1a14, hat: 'fedora', accent: gold });
    H.figure(g, { x: 1.45, y: 0, z: -1.35, scale: 0.9, ry: -0.4, coat: 0x3a1a1e, hat: 'cap', accent: 0xc0c6cc });
    const p1 = H.card(g, 'A', 's', 0, 1.22, 0.12, 0);
    H.anim((t) => { p1.position.y = 1.22 + Math.sin(t * 1.4) * 0.035; p1.rotation.z = Math.sin(t * 1.1) * 0.07; });
  },

  blackjack(H, g) {
    H.table(g, { r: 1.35, top: 0.82, color: 0x1b4d36, rim: 0x2a1810, oval: 1.35 });
    H.box(g, 0.75, 0.16, 0.48, 0x1f1a17, -0.7, 0.93, -0.55, { metalness: 0.4, roughness: 0.5 });
    H.box(g, 0.5, 0.22, 0.38, woodDark, 0.7, 0.96, -0.55);
    for (let i = 0; i < 4; i++) H.card(g, ['A', 'K', '9', '7'][i], ['s', 'h', 'd', 'c'][i], -0.25 + i * 0.25, 0.94, 0.15 + (i % 2) * 0.08, (i - 1.5) * 0.1);
    const hand = new THREE.Group(); hand.position.set(-1.15, 0.9, 0.28); hand.rotation.y = 0.35; g.add(hand);
    H.box(hand, 0.46, 0.09, 0.36, 0xc7906a, 0, 0, 0, { roughness: 0.75 });
    for (let i = 0; i < 5; i++) {
      const off = [-0.17, -0.085, 0, 0.085, 0.17][i];
      const len = [0.26, 0.34, 0.36, 0.33, 0.26][i];
      H.capsule(hand, 0.045, len, 0xc7906a, off, 0, 0.22 + len * 0.3, { rx: Math.PI / 2, roughness: 0.75 });
      H.box(hand, 0.075, 0.08, 0.1, 0xf3d7c2, off, 0.035, 0.2 + len * 0.78, { rz: Math.PI / 2 });
    }
    H.stack(g, 0.85, 0.84, 0.42, 5, 0xb3262c, 0.16);
    H.stack(g, 1.05, 0.84, 0.12, 4, 0xe8e2d2, 0.15);
    H.stack(g, 0.48, 0.84, 0.66, 3, 0x1c2e4a, 0.15);
    const card21 = H.card(g, 'A', 's', 0, 1.34, 0.1, 0.05);
    const card21b = H.card(g, 'K', 'h', 0.16, 1.34, 0.06, -0.08);
    H.anim((t) => { card21.position.y = 1.34 + Math.sin(t * 1.5) * 0.04; card21b.position.y = 1.34 + Math.sin(t * 1.5 + 0.5) * 0.04; });
  },

  sniper(H, g) {
    H.box(g, 2.4, 0.12, 1.0, woodDark, 0, 0.75, 0);
    H.box(g, 0.12, 0.72, 0.9, wood, -0.9, 0.36, 0);
    H.box(g, 0.12, 0.72, 0.9, wood, 0.9, 0.36, 0);
    H.box(g, 1.7, 0.1, 0.14, steel, 0.1, 0.96, 0, { metalness: 0.85, roughness: 0.3 });
    H.box(g, 0.6, 0.18, 0.2, wood, -0.72, 0.9, 0, { roughness: 0.7 });
    H.cyl(g, 0.07, 0.06, 1.15, 0x1a1c1e, 0.72, 0.96, 0, { rz: Math.PI / 2, metalness: 0.85, roughness: 0.28, seg: 12 });
    H.cyl(g, 0.11, 0.11, 0.46, 0x101214, -0.05, 1.08, 0, { rz: Math.PI / 2, metalness: 0.9, roughness: 0.25, seg: 12 });
    const target = H.canvasTex('target-3d', 256, 256, (c, w, h) => {
      c.fillStyle = '#12100e'; c.fillRect(0, 0, w, h);
      for (const [r, col] of [[108, '#e8e2d4'], [86, '#b3262c'], [64, '#e8e2d4'], [42, '#b3262c'], [20, '#f0cf8e']]) {
        c.fillStyle = col; c.beginPath(); c.arc(128, 128, r, 0, Math.PI * 2); c.fill();
      }
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: target, roughness: 0.8 }));
    board.position.set(0, 1.9, -1.9); g.add(board);
    H.box(g, 1.6, 1.8, 0.12, 0x23211e, 0, 1.75, -2.0, { roughness: 0.9 });
  },

  vipchampionship(H, g, theme) {
    // Chandelier
    const ch = new THREE.Group(); ch.position.set(0, 2.65, 0); g.add(ch);
    H.torus(ch, 0.55, 0.04, gold, 0, 0, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      H.cyl(ch, 0.025, 0.025, 0.22, 0xf2ead8, Math.cos(a) * 0.55, 0.15, Math.sin(a) * 0.55, { seg: 8 });
      H.sphere(ch, 0.05, 0xffe6a8, Math.cos(a) * 0.55, 0.29, Math.sin(a) * 0.55, { emissive: 0xffd27a, emissiveIntensity: 2.2, roughness: 0.3, seg: 8 });
    }
    H.beam(ch, [0, 0, 0], [0, 1.2, 0], 0.025, gold, { metalness: 0.8 });
    // Velvet table
    const top = 0.82;
    H.cyl(g, 1.35, 1.35, 0.14, 0x6a1638, 0, top - 0.07, 0, { seg: 36, roughness: 0.92 });
    H.torus(g, 1.37, 0.09, gold, 0, top - 0.02, 0, { rx: Math.PI / 2, metalness: 0.82, roughness: 0.32, tseg: 40 });
    H.cyl(g, 0.38, 0.6, top - 0.14, 0x2a0a16, 0, (top - 0.14) / 2, 0, { seg: 14 });
    // Madame Vey
    const vey = H.figure(g, { x: 0, y: 0, z: -1.15, scale: 1.05, coat: 0x3a0828, hat: 'crown', accent: gold, seated: false });
    vey.position.y = 0.05;
    // Fan
    const fan = new THREE.Group(); fan.position.set(0.62, 1.36, -0.25); g.add(fan);
    for (let i = 0; i < 7; i++) {
      const a = -0.85 + i * 0.28;
      const blade = H.box(fan, 0.07, 0.62, 0.025, i % 2 ? 0xffdfea : 0x8a1f4a, 0, 0.3, 0, { rz: a, roughness: 0.55 });
      blade.position.x = Math.sin(-a) * 0.03; blade.position.y = Math.cos(a) * 0.28;
    }
    H.cyl(fan, 0.05, 0.05, 0.05, gold, 0, 0, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
    // Table pieces
    const d1 = H.die(g, -0.78, top + 0.22, 0.35, 0.36);
    const d2 = H.die(g, -0.5, top + 0.2, 0.6, 0.36, '#f3dfe8', '#3a0a1e');
    const c1 = H.coin(g, 0.82, top + 0.42, 0.38, 0.32, 0xffd27a);
    H.stack(g, 1.05, top, 0.8, 4, 0xb3262c, 0.13);
    H.stack(g, -1.1, top, 0.7, 3, 0xe8e2d2, 0.13);
    H.anim((t) => {
      ch.position.y = 2.65 + Math.sin(t * 1.1) * 0.05;
      fan.rotation.z = Math.sin(t * 1.7) * 0.14;
      vey.position.y = 0.05 + Math.sin(t * 1.3) * 0.02;
      d1.rotation.y = t * 0.5; d2.rotation.y = -t * 0.45;
      c1.rotation.y = t * 0.9;
    });
  },

  house(H, g) {
    // Red carpet steps
    H.box(g, 4.0, 0.12, 1.4, 0x7a1218, 0, 0.06, 1.25, { roughness: 0.95 });
    H.box(g, 3.4, 0.14, 0.8, 0x5a0d12, 0, 0.19, 0.85, { roughness: 0.95 });
    H.box(g, 2.9, 0.16, 0.5, 0x40090d, 0, 0.33, 0.55, { roughness: 0.95 });
    // Door frame and twin doors
    H.box(g, 2.9, 2.6, 0.32, 0x1c1210, 0, 1.62, 0, { roughness: 0.8 });
    H.box(g, 2.5, 2.3, 0.2, 0x0e0a09, 0, 1.58, 0.12);
    const qTex = H.canvasTex('house-q', 128, 160, (c, w, h) => {
      c.fillStyle = '#1a0c0a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d9a54c'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#ffb24a'; c.font = '900 100px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#ff7a3a'; c.shadowBlur = 20; c.fillText('?', w / 2, h / 2 + 8);
    });
    for (const s of [-1, 1]) {
      H.box(g, 1.08, 2.12, 0.16, 0x2a1412, s * 0.57, 1.52, 0.26, { roughness: 0.7 });
      H.box(g, 0.86, 1.85, 0.05, 0x1a0d0c, s * 0.57, 1.52, 0.35);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
      q.position.set(s * 0.57, 1.7, 0.39); g.add(q);
      H.box(g, 0.06, 0.32, 0.1, gold, s * 0.11, 1.32, 0.4, { metalness: 0.85, roughness: 0.3 });
      H.box(g, 0.1, 1.9, 0.1, gold, s * 1.2, 1.52, 0.38, { metalness: 0.85, roughness: 0.3 });
      // Columns and lanterns
      H.cyl(g, 0.13, 0.16, 2.5, 0x241614, s * 1.85, 1.25, 0.1, { seg: 14, roughness: 0.7 });
      H.cyl(g, 0.22, 0.22, 0.12, gold, s * 1.85, 2.54, 0.1, { metalness: 0.8, roughness: 0.35 });
      H.box(g, 0.16, 0.3, 0.16, 0x2a1c18, s * 1.55, 2.15, 0.5);
      H.sphere(g, 0.1, 0xffb24a, s * 1.55, 2.02, 0.5, { emissive: 0xff7a2a, emissiveIntensity: 2.4, roughness: 0.3 });
    }
    const seam = H.box(g, 0.06, 2.1, 0.08, 0xff6a3a, 0, 1.52, 0.4, { emissive: 0xff3a1a, emissiveIntensity: 2.2 });
    const glow = H.plane(g, 2.2, 1.2, 0xff5a3a, 0, 0.06, 1.3, { rx: -Math.PI / 2, transparent: true, opacity: 0.28, emissive: 0xff3a1a, emissiveIntensity: 1.4, depthWrite: false });
    H.anim((t) => {
      seam.scale.x = 1 + Math.sin(t * 2.2) * 0.35;
      seam.material.emissiveIntensity = 1.6 + Math.abs(Math.sin(t * 1.8)) * 1.6;
      glow.material.opacity = 0.2 + Math.abs(Math.sin(t * 1.4)) * 0.14;
    });
  },
};
