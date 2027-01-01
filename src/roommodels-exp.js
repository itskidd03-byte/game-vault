// 3D models for the 14 Underground Wing rooms.
import * as THREE from 'three';

const wood = 0x4a2c17, woodDark = 0x2b180d, gold = 0xd9a54c, steel = 0x8a9099, dark = 0x17140f;

function wheel(H, g, { r = 1.25, pockets = 12, colors = [0xffd24a, 0x1c1c22, 0xb3262c], pegColor = 0xd9a54c, spokes = 8 } = {}) {
  const w = new THREE.Group();
  w.position.set(0, 1.28, 0);
  H.torus(w, r, 0.09, 0x5a5f66, 0, 0, 0, { metalness: 0.82, roughness: 0.32, tseg: 40 });
  H.torus(w, r * 0.82, 0.05, gold, 0, 0, 0, { metalness: 0.85, roughness: 0.3, tseg: 40 });
  const hub = H.cyl(w, 0.22, 0.26, 0.16, steel, 0, 0, 0, { rx: Math.PI / 2, seg: 18, metalness: 0.85, roughness: 0.3 });
  H.cyl(w, 0.3, 0.3, 0.08, gold, 0, 0, 0.08, { rx: Math.PI / 2, seg: 20, metalness: 0.85, roughness: 0.3 });
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    H.box(w, r * 0.8, 0.055, 0.055, steel, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, 0, { rz: a, metalness: 0.82, roughness: 0.34 });
    H.sphere(w, 0.065, pegColor, Math.cos(a + Math.PI / pockets) * r * 0.9, Math.sin(a + Math.PI / pockets) * r * 0.9, 0.1, { metalness: 0.75, roughness: 0.3 });
  }
  for (let i = 0; i < pockets; i++) {
    const a = (i / pockets) * Math.PI * 2;
    H.box(w, 0.13, 0.13, 0.07, colors[i % colors.length], Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 0.08, { rz: a, emissive: colors[i % colors.length], emissiveIntensity: 0.25, roughness: 0.45 });
    if (pockets === 12 && i === 3) H.sphere(w, 0.085, 0xff3b3b, Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 0.16, { emissive: 0xff2a2a, emissiveIntensity: 1.8, roughness: 0.3 });
  }
  g.add(w);
  return { wheel: w, hub };
}

function wheelStand(H, g, color = 0x2a2220, y = 0.7) {
  H.box(g, 0.5, 0.14, 1.5, color, 0, 0.07, 0.1, { roughness: 0.7 });
  H.box(g, 0.16, y + 0.5, 0.18, color, 0, (y + 0.5) / 2, -0.35, { rx: 0.25, roughness: 0.7 });
  H.box(g, 0.16, y + 0.5, 0.18, color, 0, (y + 0.5) / 2, 0.35, { rx: -0.25, roughness: 0.7 });
}

export const EXP_MODELS = {
  deathdice(H, g) {
    H.table(g, { r: 1.15, top: 0.72, color: 0x3a2412, rim: woodDark, oval: 1.2 });
    const d1 = H.die(g, -0.36, 1.18, 0.08, 0.62);
    const d2 = H.die(g, 0.38, 1.05, 0.22, 0.62, '#f3dfc4', '#3a1a0c');
    H.cyl(g, 0.09, 0.12, 0.34, gold, -1.05, 0.89, -0.35, { metalness: 0.8, roughness: 0.35, seg: 14 });
    H.cone(g, 0.11, 0.16, gold, -1.05, 1.12, -0.35, { seg: 12, metalness: 0.8, roughness: 0.35, rx: Math.PI });
    H.cyl(g, 0.07, 0.08, 0.3, 0xf2ead8, -0.92, 0.87, 0.35, { seg: 12, roughness: 0.7 });
    const flame = H.cone(g, 0.055, 0.2, 0xffb24a, -0.92, 1.12, 0.35, { emissive: 0xff7a2a, emissiveIntensity: 2.4, seg: 10 });
    H.stack(g, 1.05, 0.72, 0.32, 5, 0xb3262c, 0.14);
    H.stack(g, 0.92, 0.72, 0.02, 3, 0x1c1c1e, 0.13);
    H.chip(g, -0.2, 0.72, 0.62, 0xe8e2d2, 0.14);
    H.anim((t) => {
      d1.position.y = 1.18 + Math.abs(Math.sin(t * 1.8)) * 0.28;
      d1.rotation.x = t * 1.1; d1.rotation.z = t * 0.7;
      d2.position.y = 1.05 + Math.abs(Math.sin(t * 1.6 + 1.3)) * 0.32;
      d2.rotation.x = -t * 0.9; d2.rotation.y = t * 1.2;
      flame.scale.y = 0.85 + Math.sin(t * 9) * 0.2;
    });
  },

  roulettewheel(H, g) {
    wheelStand(H, g, 0x2a2220);
    const { wheel: w, hub } = wheel(H, g, { pockets: 12, colors: [0xffd24a, 0x1c1c22, 0xb3262c] });
    w.rotation.x = -0.28; w.rotation.y = 0.24;
    H.revolver(g, -1.55, 0.86, 0.45, 1.1, 0.55);
    for (let i = 0; i < 4; i++) H.cyl(g, 0.045, 0.045, 0.18, gold, -0.75 + i * 0.13, 0.07, 0.95, { rx: Math.PI / 2, metalness: 0.9, roughness: 0.25, seg: 10 });
    H.stack(g, 1.55, 0.14, 0.5, 4, 0x1c1c1e, 0.15);
    H.anim((t) => { w.rotation.z = t * 0.65; hub.rotation.z = t * 1.2; });
  },

  doubleornothing(H, g) {
    H.cyl(g, 1.05, 1.2, 0.16, 0x1c1612, 0, 0.08, 0, { seg: 28, roughness: 0.7 });
    H.cyl(g, 0.78, 0.9, 0.3, 0x2a2118, 0, 0.3, 0, { seg: 24, roughness: 0.6 });
    H.torus(g, 0.78, 0.05, gold, 0, 0.46, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
    const c = H.coin(g, 0, 1.35, 0, 0.82, 0xffd24a);
    const c2 = H.coin(g, -1.45, 0.55, 0.25, 0.34, 0xffe07a);
    const c3 = H.coin(g, 1.45, 0.5, 0.3, 0.3, 0xffd24a, true);
    H.stack(g, 1.05, 0.1, 0.75, 7, 0xb3262c, 0.15);
    H.stack(g, -1.1, 0.1, 0.6, 5, 0x2f6b44, 0.15);
    H.anim((t) => {
      c.position.y = 1.35 + Math.sin(t * 1.8) * 0.07;
      c.rotation.y = t * 1.25;
      c2.rotation.y = -t * 0.9; c3.rotation.x = t * 0.7;
    });
  },

  fivecarddraw(H, g) {
    H.table(g, { r: 1.3, top: 0.82, color: 0x175238, rim: wood, oval: 1.25 });
    H.figure(g, { x: 0.25, z: -1.4, scale: 0.98, ry: 0.08, coat: 0x2a1a12, hat: 'fedora', accent: gold });
    const fan = [['A', 's'], ['K', 'h'], ['Q', 'd'], ['J', 'c'], ['10', 'h']];
    fan.forEach(([r, s], i) => {
      const card = H.card(g, r, s, (i - 2) * 0.29, 1.02 + i * 0.008, 0.16, (i - 2) * -0.19);
      card.rotation.x = -0.28;
    });
    H.card(g, '9', 's', -0.75, 0.862, 0.55, 0.2);
    H.card(g, '9', 'd', 0.78, 0.862, 0.52, -0.18);
    H.stack(g, -1.0, 0.84, 0.1, 5, 0xb3262c, 0.15);
    H.stack(g, 0.95, 0.84, 0.25, 4, 0xe8e2d2, 0.15);
    H.stack(g, 0.2, 0.84, -0.65, 3, 0x1c2e4a, 0.14);
    H.anim((t) => {
      g.children.forEach((o) => { if (o.isGroup && o.children[0]?.geometry?.parameters?.depth === 0.014) o.position.y = (1.02) + Math.sin(t * 1.4 + o.position.x * 3) * 0.035; });
    });
  },

  wheelofmisfortune(H, g) {
    wheelStand(H, g, 0x241c20, 0.9);
    const { wheel: w, hub } = wheel(H, g, { r: 1.32, pockets: 12, colors: [0xff4fa3, 0x322436, 0xb3262c, 0x3b2c44], pegColor: 0xffc46c, spokes: 10 });
    w.position.y = 1.42; w.rotation.x = -0.2; w.rotation.y = 0.2;
    H.box(g, 2.2, 0.14, 0.6, 0x241a20, 0, 0.07, 0.55, { roughness: 0.7 });
    H.box(g, 0.45, 0.3, 0.35, 0x3a2a1a, -1.5, 0.25, 0.55, { roughness: 0.85 });
    H.box(g, 0.35, 0.2, 0.28, 0x4a3420, -1.45, 0.5, 0.55, { roughness: 0.85, ry: 0.3 });
    H.stack(g, 1.35, 0.14, 0.55, 5, 0xb3262c, 0.14);
    H.anim((t) => { w.rotation.z = t * 0.55; hub.rotation.z = t * 1.1; });
  },

  armwrestling(H, g) {
    H.box(g, 2.2, 0.18, 1.2, 0x3a2012, 0, 0.76, 0, { roughness: 0.75 });
    H.box(g, 2.35, 0.08, 1.3, wood, 0, 0.87, 0, { roughness: 0.7 });
    H.box(g, 0.5, 0.06, 0.6, 0xb3262c, -0.85, 0.92, 0.05, { roughness: 0.85 });
    H.box(g, 0.5, 0.06, 0.6, 0x1c2e4a, 0.85, 0.92, 0.05, { roughness: 0.85 });
    H.figure(g, { x: -1.65, z: -0.35, scale: 1.05, ry: Math.PI / 2, coat: 0x5a1a18, pants: 0x241a16, hat: 'cap', skin: 0xc7906a });
    H.figure(g, { x: 1.65, z: -0.35, scale: 1.1, ry: -Math.PI / 2, coat: 0x3a3a44, pants: 0x1a1a20, hat: 'hood', skin: 0xb9805c });
    const arms = new THREE.Group(); arms.position.set(0, 0.95, 0.05); g.add(arms);
    H.beam(arms, [-1.25, 0.15, 0], [-0.18, 0.38, 0.02], 0.14, 0xc7906a, { roughness: 0.72, seg: 12 });
    H.beam(arms, [-0.25, 0.38, 0.02], [0.02, 0.52, 0.02], 0.12, 0xc7906a, { roughness: 0.72, seg: 12 });
    H.beam(arms, [1.25, 0.15, 0], [0.18, 0.3, 0.02], 0.15, 0xb9805c, { roughness: 0.72, seg: 12 });
    H.beam(arms, [0.25, 0.3, 0.02], [0.02, 0.5, 0.02], 0.13, 0xb9805c, { roughness: 0.72, seg: 12 });
    H.sphere(arms, 0.19, 0xcf9a72, 0.02, 0.53, 0.03, { roughness: 0.72 });
    H.sphere(arms, 0.17, 0xb9805c, -0.04, 0.47, 0.05, { roughness: 0.72 });
    H.torus(g, 0.35, 0.045, 0x8a7a5a, 0, 1.55, -0.2, { rx: 0.4, metalness: 0.4, roughness: 0.5 });
    H.anim((t) => { arms.rotation.z = Math.sin(t * 2.1) * 0.09; arms.position.y = 0.95 + Math.sin(t * 3.2) * 0.012; });
  },

  liarsdice(H, g) {
    H.table(g, { r: 1.25, top: 0.8, color: 0x145038, rim: wood, oval: 1.2 });
    const cupA = new THREE.Group(); cupA.position.set(-0.62, 1.0, -0.1); cupA.rotation.set(0.2, 0.2, 1.25); g.add(cupA);
    H.cyl(cupA, 0.4, 0.3, 0.55, 0x4a2418, 0, 0, 0, { seg: 20, roughness: 0.85 });
    H.torus(cupA, 0.4, 0.035, gold, 0, 0.27, 0, { rx: Math.PI / 2, metalness: 0.78, roughness: 0.35 });
    H.cyl(cupA, 0.3, 0.3, 0.04, 0x2a140e, 0, -0.27, 0, { seg: 20 });
    const cupB = new THREE.Group(); cupB.position.set(0.66, 0.98, 0.05); cupB.rotation.set(-0.1, -0.3, -1.2); g.add(cupB);
    H.cyl(cupB, 0.38, 0.28, 0.52, 0x2e1a2a, 0, 0, 0, { seg: 20, roughness: 0.85 });
    H.torus(cupB, 0.38, 0.035, gold, 0, 0.25, 0, { rx: Math.PI / 2, metalness: 0.78, roughness: 0.35 });
    H.cyl(cupB, 0.28, 0.28, 0.04, 0x180c16, 0, -0.25, 0, { seg: 20 });
    const dice = [];
    [[-0.05, 0.9, 0.32, 0.24], [0.2, 0.89, 0.4, 0.24], [0.48, 0.93, 0.44, 0.2], [-0.28, 0.9, 0.5, 0.22], [0.08, 0.92, -0.35, 0.22]].forEach(([x, y, z, s], i) => dice.push(H.die(g, x, y + s / 2, z, s, i % 2 ? '#f0e4c8' : '#f3ebd8')));
    H.stack(g, 1.05, 0.82, 0.3, 4, 0xb3262c, 0.14);
    H.stack(g, -1.0, 0.82, 0.42, 3, 0x1c2e4a, 0.14);
    H.anim((t) => {
      cupA.rotation.z = 1.25 + Math.sin(t * 1.5) * 0.05;
      cupB.rotation.z = -1.2 + Math.sin(t * 1.4 + 1) * 0.05;
      dice[0].rotation.y = t * 0.4; dice[1].rotation.x = t * 0.35;
    });
  },

  executionchess(H, g) {
    H.cyl(g, 1.15, 1.35, 0.14, 0x1a0e0e, 0, 0.07, 0, { seg: 28 });
    H.box(g, 2.3, 0.12, 2.3, 0x2a1414, 0, 0.64, 0, { roughness: 0.7 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.05), new THREE.MeshStandardMaterial({ map: H.canvasTex('ec-board', 256, 256, (c, w, h) => {
      const n = 8, s = w / n;
      for (let r = 0; r < n; r++) for (let f = 0; f < n; f++) { c.fillStyle = (r + f) % 2 ? '#5a2a2a' : '#160c0c'; c.fillRect(f * s, r * s, s, s); }
    }), roughness: 0.6 }));
    board.rotation.x = -Math.PI / 2; board.position.y = 0.71; g.add(board);
    [[-0.6, 0.5], [0.3, -0.5], [0.75, 0.25], [-0.25, 0.75], [0.6, -0.75]].forEach(([x, z], i) => H.chessPiece(g, ['p', 'r', 'n', 'q', 'k'][i], i % 2 ? 0x5a1116 : 0xe9dfc8, x, 0.71, z, 1.2));
    const rifle = new THREE.Group(); rifle.position.set(1.2, 0.9, 0.3); rifle.rotation.y = -0.4; g.add(rifle);
    H.box(rifle, 1.25, 0.09, 0.09, steel, 0, 0, 0, { metalness: 0.88, roughness: 0.28 });
    H.box(rifle, 0.45, 0.14, 0.14, woodDark, -0.6, -0.04, 0, { roughness: 0.7 });
    H.box(rifle, 0.22, 0.2, 0.12, 0x2a1414, -0.42, -0.16, 0);
    H.anim((t) => { rifle.position.y = 0.9 + Math.sin(t * 1.4) * 0.035; });
  },

  lastmanstanding(H, g, theme) {
    H.cyl(g, 1.85, 2.0, 0.22, 0x241c12, 0, 0.11, 0, { seg: 36, roughness: 0.8 });
    H.torus(g, 1.85, 0.07, gold, 0, 0.23, 0, { rx: Math.PI / 2, metalness: 0.8, roughness: 0.35, tseg: 40 });
    H.cyl(g, 0.42, 0.62, 0.6, 0x30241a, 0, 0.55, 0, { seg: 18 });
    H.cyl(g, 0.52, 0.52, 0.12, 0x3a2c1e, 0, 0.9, 0, { seg: 20 });
    // Trophy
    const trophy = new THREE.Group(); trophy.position.set(0, 1.06, 0); g.add(trophy);
    H.cyl(trophy, 0.24, 0.12, 0.3, gold, 0, 0.15, 0, { seg: 18, metalness: 0.88, roughness: 0.28 });
    H.cyl(trophy, 0.34, 0.16, 0.36, gold, 0, 0.47, 0, { seg: 20, metalness: 0.88, roughness: 0.28 });
    H.torus(trophy, 0.3, 0.035, gold, 0, 0.47, 0, { rx: Math.PI / 2, metalness: 0.88, roughness: 0.28 });
    for (const s of [-1, 1]) H.torus(trophy, 0.18, 0.04, gold, s * 0.4, 0.47, 0, { metalness: 0.88, roughness: 0.28, tseg: 24 });
    // Eight contestants in a ring; the gold one is you.
    const ring = new THREE.Group(); ring.position.set(0, 0.25, 0); g.add(ring);
    const costumes = [[0x3a2a24, 'cap'], [0x5a1a18, 'hood'], [0x1c2e4a, 'fedora'], [0x2f4a34, 'hair'], [0x4a2a12, 'cap'], [0x38243a, 'fedora'], [0x2a2a30, 'hood'], [0x6a4a16, 'crown']];
    costumes.forEach(([coat, hat], i) => {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 1.32, z = Math.sin(a) * 1.32;
      const f = H.figure(ring, { x, z, scale: 0.6, ry: -a + Math.PI / 2, coat: i === 7 ? 0x6a4a16 : coat, hat, accent: i === 7 ? 0xffe07a : gold, skin: i % 2 ? 0xc7906a : 0x8a5a3a });
      if (i === 7) { H.torus(ring, 0.42, 0.025, 0xffe07a, x, 0.04, z, { rx: Math.PI / 2, emissive: 0xffd24a, emissiveIntensity: 1.4, tseg: 32 }); }
      H.anim((t) => { f.position.y = Math.sin(t * 1.6 + i * 0.8) * 0.025; f.rotation.y = -a + Math.PI / 2 + Math.sin(t * 0.7 + i) * 0.12; });
    });
    H.anim((t) => { ring.rotation.y = Math.sin(t * 0.35) * 0.22; trophy.rotation.y = t * 0.5; trophy.position.y = 1.06 + Math.sin(t * 1.4) * 0.03; });
  },

  quickdraw(H, g, theme) {
    // Big dying sun behind the street.
    const sun = new THREE.Mesh(new THREE.CircleGeometry(1.25, 36), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0.75 }));
    sun.position.set(0, 1.9, -3.86); g.add(sun);
    H.box(g, 5.6, 0.12, 1.4, 0x3a2a1c, 0, 0.06, 0.15, { roughness: 0.95 });
    H.box(g, 0.26, 2.0, 0.26, 0x2a1c12, -2.5, 1.0, -0.65, { roughness: 0.85 });
    H.box(g, 0.26, 2.0, 0.26, 0x2a1c12, 2.5, 1.0, -0.65, { roughness: 0.85 });
    H.box(g, 5.4, 0.2, 0.3, 0x2a1c12, 0, 2.0, -0.65, { roughness: 0.85 });
    // Duel signal lamp
    H.beam(g, [0, 2.0, -0.65], [0, 1.55, 0.15], 0.025, 0x1a1410, {});
    H.cyl(g, 0.26, 0.3, 0.22, 0x241a14, 0, 1.5, 0.15, { seg: 16, roughness: 0.6 });
    const lamp = H.sphere(g, 0.19, 0xff3b2a, 0, 1.32, 0.15, { emissive: 0xff2a1a, emissiveIntensity: 2.2, roughness: 0.3 });
    H.figure(g, { x: -1.15, z: 0.1, ry: Math.PI / 2, scale: 1.05, coat: 0x5a3a1c, pants: 0x2a2018, hat: 'fedora', arms: 'pistol', accent: gold });
    H.figure(g, { x: 1.15, z: 0.1, ry: -Math.PI / 2, scale: 1.05, coat: 0x2a2420, pants: 0x161412, hat: 'cap', arms: 'pistol', accent: 0xb0b6bc, skin: 0x9a6a48 });
    const tumble = H.torus(g, 0.3, 0.09, 0x7a6a40, -2.1, 0.3, 0.45, { rx: 0.4, roughness: 0.95 });
    H.box(g, 0.24, 0.55, 0.24, 0x5a3a20, 2.15, 0.3, 0.4, { ry: 0.25, roughness: 0.95 });
    H.anim((t) => {
      const pulse = (Math.sin(t * 3.2) + 1) / 2;
      lamp.material.emissiveIntensity = 1.4 + pulse * 2.2;
      lamp.scale.setScalar(0.92 + pulse * 0.16);
      sun.material.opacity = 0.66 + Math.sin(t * 0.9) * 0.06;
      tumble.rotation.z = t * 1.4; tumble.position.x = -2.1 + Math.sin(t * 0.5) * 0.3;
    });
  },

  gauntlet(H, g) {
    // Runway
    H.box(g, 6.2, 0.18, 1.1, 0x2a2614, 0, 0.09, 0, { roughness: 0.85 });
    H.box(g, 0.5, 0.05, 1.12, 0xffd24a, -2.9, 0.2, 0, { emissive: 0xffd24a, emissiveIntensity: 0.8 });
    H.box(g, 0.5, 0.05, 1.12, 0x4fd7a0, 2.9, 0.2, 0, { emissive: 0x2fd780, emissiveIntensity: 0.9 });
    // Low beam
    H.box(g, 0.14, 0.9, 0.14, steel, -2.3, 0.65, -0.45, { metalness: 0.8, roughness: 0.35 });
    H.box(g, 0.14, 0.9, 0.14, steel, -2.3, 0.65, 0.45, { metalness: 0.8, roughness: 0.35 });
    H.box(g, 0.18, 0.18, 1.05, 0xffb24a, -2.3, 1.15, 0, { roughness: 0.5 });
    // Spike gap
    for (let i = 0; i < 5; i++) H.cone(g, 0.1, 0.4, 0x7a8088, -1.55 + (i % 2) * 0.14, 0.3, -0.3 + i * 0.15, { metalness: 0.8, roughness: 0.35, seg: 8 });
    // Spinning blade
    const blade = new THREE.Group(); blade.position.set(-0.45, 0.8, 0); g.add(blade);
    H.cyl(blade, 0.13, 0.13, 0.1, steel, 0, 0, 0, { rx: Math.PI / 2, metalness: 0.85, roughness: 0.3 });
    for (let i = 0; i < 4; i++) H.box(blade, 1.05, 0.16, 0.05, 0xc0c8d0, 0, 0, 0, { rz: i * Math.PI / 4, metalness: 0.9, roughness: 0.22 });
    H.cyl(blade, 0.05, 0.05, 1.3, 0x3a3f45, 0, -0.25, 0, { seg: 10, metalness: 0.8, roughness: 0.4 });
    // Fire pit
    const fire = [];
    for (let i = 0; i < 4; i++) {
      const f = H.cone(g, 0.16, 0.58 + (i % 2) * 0.2, 0xff7a2a, 0.55 + (i % 2) * 0.14, 0.45, -0.36 + i * 0.24, { emissive: 0xff4a1a, emissiveIntensity: 2.2, roughness: 0.4, seg: 8 });
      fire.push(f);
    }
    H.box(g, 0.5, 0.12, 1.0, 0x1a1210, 0.62, 0.18, 0, { roughness: 0.9 });
    // Swinging hammer
    const hammer = new THREE.Group(); hammer.position.set(1.75, 1.75, 0); g.add(hammer);
    H.beam(hammer, [0, 0, 0], [0, -0.95, 0], 0.045, 0x5a4030, { roughness: 0.7 });
    H.box(hammer, 0.58, 0.36, 0.36, 0x3a3f45, 0, -1.05, 0, { metalness: 0.8, roughness: 0.35 });
    H.box(g, 0.5, 1.8, 0.3, 0x3a3220, 1.75, 0.95, -0.55, { roughness: 0.8 });
    // Runner tokens
    const you = H.figure(g, { x: -1.1, z: 0.25, scale: 0.52, coat: 0xffb24a, hat: 'cap', accent: gold });
    const ai = H.figure(g, { x: 1.3, z: -0.25, scale: 0.52, coat: 0x3a2a2a, hat: 'hood', accent: 0xc0c0c0, skin: 0x8a5a3a });
    H.anim((t) => {
      blade.rotation.z = t * 3.2;
      hammer.rotation.z = Math.sin(t * 2.1) * 0.75;
      fire.forEach((f, i) => { f.scale.y = 0.85 + Math.sin(t * 8 + i * 1.7) * 0.22; f.scale.x = 0.9 + Math.sin(t * 6 + i) * 0.1; });
      you.position.y = Math.abs(Math.sin(t * 5)) * 0.05;
      ai.position.y = Math.abs(Math.sin(t * 4.2 + 1)) * 0.05;
      ai.position.x = 1.3 + Math.sin(t * 0.8) * 0.4;
    });
  },

  glasswalk(H, g) {
    H.box(g, 1.1, 0.22, 2.2, 0x2a3648, -2.75, 0.11, 0, { roughness: 0.85 });
    H.box(g, 1.1, 0.22, 2.2, 0x2a3648, 2.75, 0.11, 0, { roughness: 0.85 });
    H.box(g, 0.5, 0.14, 2.15, 0x5ad8ff, 2.75, 0.25, 0, { emissive: 0x2aa8e0, emissiveIntensity: 0.7, roughness: 0.4 });
    H.box(g, 0.5, 0.14, 2.15, 0x5ad8ff, -2.75, 0.25, 0, { emissive: 0x2aa8e0, emissiveIntensity: 0.7, roughness: 0.4 });
    const glassMat = H.mat(0x2a6a9a, { transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.35 });
    const glassDark = H.mat(0x16304a, { transparent: true, opacity: 0.34, roughness: 0.2, metalness: 0.3 });
    const safeMat = H.mat(0x35f090, { transparent: true, opacity: 0.72, roughness: 0.25, emissive: 0x1fd870, emissiveIntensity: 1.5 });
    const safe = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        const x = -1.9 + r * 0.95;
        const z = (c - 1) * 0.68;
        const isSafe = c === (r % 3 === 2 ? 1 : r % 3);
        const p = H.box(g, 0.82, 0.09, 0.62, isSafe ? safeMat : (r + c) % 2 ? glassMat : glassDark, x, 0.14, z);
        if (isSafe) safe.push(p);
        else if ((r * 3 + c) % 5 === 0) H.box(g, 0.55, 0.02, 0.04, 0xff6b5a, x + 0.1, 0.195, z + 0.1, { ry: 0.5, emissive: 0xff3a2a, emissiveIntensity: 0.6 });
      }
    }
    // Support cables and towers
    for (const s of [-1, 1]) {
      H.box(g, 0.16, 1.35, 0.16, steel, s * 2.45, 0.8, -0.78, { metalness: 0.75, roughness: 0.4 });
      H.box(g, 0.16, 1.35, 0.16, steel, s * 2.45, 0.8, 0.78, { metalness: 0.75, roughness: 0.4 });
      H.beam(g, [s * 2.45, 1.45, -0.78], [s * 1.0, 0.2, 1.15], 0.015, 0x8a9099, { metalness: 0.8 });
      H.beam(g, [s * 2.45, 1.45, 0.78], [s * 1.0, 0.2, -1.15], 0.015, 0x8a9099, { metalness: 0.8 });
    }
    // Player token at the start
    H.figure(g, { x: -2.75, z: 0.35, scale: 0.55, coat: 0x4a7aff, hat: 'cap', accent: 0x9ad0ff });
    for (let i = 0; i < 18; i++) {
      const gx = -2.4 + (i * 0.618 % 1) * 4.8, gz = -1.6 + ((i * 0.37) % 1) * 3.2;
      H.sphere(g, 0.035 + (i % 3) * 0.012, 0x9ae8ff, gx, 0.35 + (i % 4) * 0.18, gz, { emissive: 0x5ad8ff, emissiveIntensity: 1.3, transparent: true, opacity: 0.7, seg: 8 });
    }
    H.anim((t) => {
      safe.forEach((p, i) => { p.position.y = 0.14 + Math.sin(t * 2.2 + i * 0.7) * 0.025; });
      safeMat.emissiveIntensity = 1.2 + (Math.sin(t * 2.2) + 1) * 0.45;
    });
  },

  countdown(H, g) {
    // Big clock
    const clock = new THREE.Group(); clock.position.set(0, 1.55, -0.15); g.add(clock);
    H.cyl(clock, 0.92, 0.92, 0.16, 0x2a2014, 0, 0, -0.06, { rx: Math.PI / 2, seg: 36, roughness: 0.65 });
    H.torus(clock, 0.92, 0.08, gold, 0, 0, 0, { metalness: 0.85, roughness: 0.28, tseg: 40 });
    H.cyl(clock, 0.78, 0.78, 0.05, 0x120e0a, 0, 0, 0.04, { rx: Math.PI / 2, seg: 36, roughness: 0.5 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      H.box(clock, 0.055, 0.15, 0.04, i % 3 === 0 ? 0xffd24a : 0xb8a070, Math.sin(a) * 0.66, Math.cos(a) * 0.66, 0.08, { rz: -a, emissive: i % 3 === 0 ? 0xffd24a : 0, emissiveIntensity: 0.5 });
    }
    const hh = new THREE.Group(); hh.position.z = 0.1; clock.add(hh);
    H.box(hh, 0.075, 0.42, 0.04, 0xffe6ae, 0, 0.17, 0, { emissive: 0xffd27a, emissiveIntensity: 0.4 });
    const mh = new THREE.Group(); mh.position.z = 0.13; clock.add(mh);
    H.box(mh, 0.055, 0.62, 0.04, 0xffd24a, 0, 0.27, 0, { emissive: 0xffb24a, emissiveIntensity: 0.6 });
    H.sphere(clock, 0.07, 0xffd24a, 0, 0, 0.16, { metalness: 0.85, roughness: 0.3 });
    // Stand
    H.box(g, 0.55, 0.7, 0.4, 0x2a2118, 0, 0.35, -0.15, { roughness: 0.7 });
    // Safe on the left
    const safe = new THREE.Group(); safe.position.set(-1.65, 0.82, 0.25); safe.rotation.y = 0.35; g.add(safe);
    H.box(safe, 0.86, 0.92, 0.72, 0x2e343a, 0, 0, 0, { metalness: 0.55, roughness: 0.45 });
    H.box(safe, 0.76, 0.82, 0.07, 0x3a424a, 0, 0, 0.38, { metalness: 0.6, roughness: 0.4 });
    const dial = new THREE.Group(); dial.position.set(0, 0.04, 0.45); safe.add(dial);
    H.cyl(dial, 0.18, 0.18, 0.08, gold, 0, 0, 0, { rx: Math.PI / 2, seg: 22, metalness: 0.85, roughness: 0.3 });
    H.torus(dial, 0.18, 0.035, 0x1a1c20, 0, 0, 0.04, { metalness: 0.7, roughness: 0.35 });
    for (let i = 0; i < 4; i++) H.box(dial, 0.32, 0.025, 0.03, 0x1a1c20, 0, 0, 0.06, { rz: i * Math.PI / 4 });
    H.box(safe, 0.08, 0.08, 0.1, 0x8a9099, 0.36, 0, 0.42, { metalness: 0.8 });
    // Dynamite on the right
    const dyn = new THREE.Group(); dyn.position.set(1.65, 0.3, 0.25); dyn.rotation.z = -0.08; g.add(dyn);
    for (let i = 0; i < 3; i++) H.cyl(dyn, 0.075, 0.075, 0.62, 0xb3262c, (i - 1) * 0.16, 0.3, 0, { seg: 12, roughness: 0.6 });
    H.box(dyn, 0.5, 0.08, 0.19, 0x1a1410, 0, 0.3, 0);
    const fuse = H.beam(dyn, [0.2, 0.6, 0], [0.38, 0.82, 0.05], 0.018, 0x3a2a1a, {});
    const spark = H.sphere(dyn, 0.065, 0xffe27a, 0.39, 0.83, 0.05, { emissive: 0xffb02a, emissiveIntensity: 2.6, roughness: 0.3, seg: 10 });
    H.box(g, 3.4, 0.14, 0.8, 0x1c1610, 0, 0.07, 0.25, { roughness: 0.8 });
    H.anim((t) => {
      hh.rotation.z = -t * 0.12; mh.rotation.z = -t * 1.1; dial.rotation.z = -t * 0.8;
      spark.scale.setScalar(0.8 + Math.abs(Math.sin(t * 9)) * 0.55);
      fuse.rotation.z += 0;
    });
  },

  pit(H, g) {
    H.box(g, 3.4, 0.26, 2.5, 0x2a1812, 0, 0.13, 0, { roughness: 0.85 });
    H.box(g, 3.0, 0.08, 2.1, 0x7a2a1e, 0, 0.29, 0, { roughness: 0.95 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      H.box(g, 0.13, 1.15, 0.13, 0x5a5f66, sx * 1.52, 0.86, sz * 1.08, { metalness: 0.75, roughness: 0.4 });
      H.sphere(g, 0.07, gold, sx * 1.52, 1.46, sz * 1.08, { metalness: 0.8, roughness: 0.3 });
    }
    const ropes = [0xff5a3a, 0xf2ead8, 0x3a7aff];
    for (let r = 0; r < 3; r++) {
      const y = 0.58 + r * 0.28;
      H.beam(g, [-1.52, y, -1.08], [1.52, y, -1.08], 0.035, ropes[r], { roughness: 0.6 });
      H.beam(g, [-1.52, y, 1.08], [1.52, y, 1.08], 0.035, ropes[r], { roughness: 0.6 });
      H.beam(g, [-1.52, y, -1.08], [-1.52, y, 1.08], 0.035, ropes[r], { roughness: 0.6 });
      H.beam(g, [1.52, y, -1.08], [1.52, y, 1.08], 0.035, ropes[r], { roughness: 0.6 });
    }
    const you = H.figure(g, { x: -0.62, y: 0.32, z: 0.05, ry: Math.PI / 2, scale: 1.02, coat: 0x2a1a18, pants: 0x161212, hat: 'hair', arms: 'guard', gloves: 0xd93a32, accent: gold });
    const foe = H.figure(g, { x: 0.62, y: 0.32, z: 0.05, ry: -Math.PI / 2, scale: 1.12, coat: 0x3a2a2a, pants: 0x1a1616, hat: 'hood', arms: 'guard', gloves: 0x2a5ad9, skin: 0x9a6a48, accent: 0x8a9099 });
    // Crowd silhouettes behind the ring
    for (let i = 0; i < 16; i++) {
      const x = -2.6 + i * 0.35, z = -1.9 - (i % 3) * 0.22;
      H.sphere(g, 0.15 + (i % 2) * 0.03, i % 3 ? 0x241a1a : 0x2a2028, x, 0.98 + (i % 3) * 0.12, z, { seg: 10, rings: 8, roughness: 0.9 });
      H.box(g, 0.4, 0.45, 0.22, 0x1a1216, x, 0.65, z, { roughness: 0.95 });
    }
    H.anim((t) => {
      you.position.y = 0.32 + Math.abs(Math.sin(t * 3.2)) * 0.035;
      foe.position.y = 0.32 + Math.abs(Math.sin(t * 3.2 + 1.5)) * 0.035;
      you.rotation.y = Math.PI / 2 + Math.sin(t * 2.4) * 0.12;
      foe.rotation.y = -Math.PI / 2 - Math.sin(t * 2.4 + 0.6) * 0.12;
    });
  },
};
