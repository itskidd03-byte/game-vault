// Shared 3D construction kit for the room showcases: materials, textures and real model parts.
import * as THREE from 'three';

const CSS = (hex) => '#' + hex.toString(16).padStart(6, '0');

export function createKit(theme) {
  const anims = [];
  const cache = new Map();
  const texCache = new Map();
  const accentCss = CSS(theme.accent);

  function mat(color, o = {}) {
    if (color && color.isMaterial) return color;
    if (o.map) {
      return new THREE.MeshStandardMaterial({
        map: o.map, color: o.tint ?? 0xffffff, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.1,
        transparent: Boolean(o.transparent), opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide,
        emissive: o.emissive ?? 0, emissiveIntensity: o.emissiveIntensity ?? 1, depthWrite: o.depthWrite ?? true,
      });
    }
    const e = o.emissive ?? 0;
    const key = [color, o.roughness ?? 0.55, o.metalness ?? 0.25, e, o.emissiveIntensity ?? 1, o.transparent ? 1 : 0, o.opacity ?? 1, o.side ?? 0, o.flatShading ? 1 : 0].join('|');
    if (!cache.has(key)) {
      cache.set(key, new THREE.MeshStandardMaterial({
        color, roughness: o.roughness ?? 0.55, metalness: o.metalness ?? 0.25, emissive: e, emissiveIntensity: o.emissiveIntensity ?? 1,
        transparent: Boolean(o.transparent), opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide,
        flatShading: Boolean(o.flatShading), depthWrite: o.depthWrite ?? true,
      }));
    }
    return cache.get(key);
  }

  function add(parent, geo, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(geo, mat(color, o));
    m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function glow(color, intensity = 1.6) {
    return mat(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
  }

  function canvasTex(key, w, h, draw) {
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texCache.set(key, t);
    return t;
  }

  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function pipFace(value, bg = '#f3ebd8', fg = '#22140d') {
    return canvasTex(`pip|${value}|${bg}|${fg}`, 128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(48, 40, 10, 64, 64, 90);
      grd.addColorStop(0, '#fffaf0'); grd.addColorStop(1, bg);
      g.fillStyle = grd; rrect(g, 4, 4, w - 8, h - 8, 22); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 4; g.stroke();
      const p = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.28, .28], [.5, .5], [.72, .72]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] }[value];
      for (const [px, py] of p) {
        g.fillStyle = fg; g.beginPath(); g.arc(px * w, py * h, 11, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.arc(px * w - 3, py * h - 3, 3, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function dieMats(bg = '#f3ebd8', fg = '#22140d') {
    return [3, 4, 1, 6, 2, 5].map((v) => new THREE.MeshStandardMaterial({ map: pipFace(v, bg, fg), roughness: 0.45, metalness: 0.05 }));
  }

  function cardTex(rank, suit) {
    const red = suit === 'h' || suit === 'd';
    const glyph = { s: '♠', h: '♥', d: '♦', c: '♣' }[suit];
    return canvasTex(`card|${rank}${suit}`, 140, 196, (g, w, h) => {
      g.fillStyle = '#f6efdf'; rrect(g, 2, 2, w - 4, h - 4, 14); g.fill();
      g.strokeStyle = red ? '#a81d24' : '#1b1410'; g.lineWidth = 4; rrect(g, 8, 8, w - 16, h - 16, 10); g.stroke();
      g.fillStyle = red ? '#b01c22' : '#1b1310';
      g.font = '900 34px Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText(rank, 17, 14); g.fillText(glyph, 18, 46);
      g.save(); g.translate(w - 17, h - 14); g.rotate(Math.PI); g.fillText(rank, 0, 0); g.restore();
      g.font = '900 82px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(glyph, w / 2, h / 2 + 8);
    });
  }

  function signTex(text, sub, color, bg) {
    return canvasTex(`sign|${text}|${sub}|${color}|${bg}`, 1024, 240, (g, w, h) => {
      g.fillStyle = bg; rrect(g, 4, 4, w - 8, h - 8, 26); g.fill();
      g.strokeStyle = color; g.lineWidth = 5; g.globalAlpha = 0.7; rrect(g, 14, 14, w - 28, h - 28, 20); g.stroke();
      g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = color; g.shadowBlur = 26; g.fillStyle = color;
      g.font = '900 78px "Segoe UI", Arial, sans-serif';
      g.fillText(text, w / 2, sub ? 96 : 120);
      g.shadowBlur = 8; g.font = '700 30px "Segoe UI", Arial, sans-serif'; g.fillStyle = '#ffe9c8';
      if (sub) g.fillText(sub, w / 2, 178);
    });
  }

  function floorTex() {
    return canvasTex(`floor|${theme.floor}|${theme.kind}|${theme.accent}`, 512, 512, (g, w, h) => {
      const base = CSS(theme.floor);
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      let s = 1337;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      if (theme.kind === 'tiles') {
        const n = 8, c = w / n;
        for (let r = 0; r < n; r++) for (let j = 0; j < n; j++) {
          const light = (r + j) % 2 === 0;
          g.fillStyle = light ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.22)';
          g.fillRect(j * c, r * c, c, c);
        }
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3;
        for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, h); g.stroke(); g.beginPath(); g.moveTo(0, i * c); g.lineTo(w, i * c); g.stroke(); }
      } else if (theme.kind === 'wood') {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.14)';
          g.fillRect(0, i * 64, w, 64);
          g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, i * 64, w, 3);
          for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(rnd() * w, i * 64 + 8 + rnd() * 48, 40 + rnd() * 90, 2); }
        }
      } else if (theme.kind === 'felt' || theme.kind === 'velvet') {
        for (let i = 0; i < 6000; i++) {
          const light = rnd() > 0.5;
          g.fillStyle = light ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
          g.fillRect(rnd() * w, rnd() * h, 2, 2);
        }
      } else if (theme.kind === 'metal') {
        for (let i = 0; i < 16; i++) {
          g.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.12)';
          g.fillRect(0, i * 32, w, 32);
        }
        for (let i = 0; i < 128; i++) { g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.arc((i % 16) * 32 + 16, Math.floor(i / 16) * 64 + 16, 2.2, 0, Math.PI * 2); g.fill(); }
      } else if (theme.kind === 'grid' || theme.kind === 'blueprint') {
        g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 2;
        for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
        g.strokeStyle = accentCss; g.globalAlpha = 0.22; g.lineWidth = 4;
        for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
        g.globalAlpha = 1;
      } else if (theme.kind === 'glass') {
        g.strokeStyle = 'rgba(140,220,255,0.22)'; g.lineWidth = 3;
        for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
        const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, 'rgba(80,180,255,0.14)'); grd.addColorStop(.5, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(80,180,255,0.1)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
      } else {
        for (let i = 0; i < 3200; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)'; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3); }
      }
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
    });
  }

  const H = {
    theme, accentCss, anims, glow, canvasTex, signTex, floorTex,
    mat,
    anim(fn) { anims.push(fn); },
    box(g, w, h, d, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.BoxGeometry(w, h, d), color, x, y, z, o); },
    cyl(g, rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 18), color, x, y, z, o); },
    sphere(g, r, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.SphereGeometry(r, o.seg ?? 16, o.rings ?? 12), color, x, y, z, o); },
    torus(g, r, tube, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.TorusGeometry(r, tube, o.rseg ?? 10, o.tseg ?? 32), color, x, y, z, o); },
    cone(g, r, h, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.ConeGeometry(r, h, o.seg ?? 16), color, x, y, z, o); },
    capsule(g, r, len, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.CapsuleGeometry(r, len, 4, 10), color, x, y, z, o); },
    plane(g, w, h, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.PlaneGeometry(w, h), color, x, y, z, o); },
    octa(g, r, color, x = 0, y = 0, z = 0, o = {}) { return add(g, new THREE.OctahedronGeometry(r, 0), color, x, y, z, { flatShading: true, ...o }); },
    beam(g, a, b, radius, color, o = {}) {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
      const dir = new THREE.Vector3().subVectors(vb, va);
      const len = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, o.seg ?? 8), mat(color, o));
      m.position.copy(va).add(vb).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      g.add(m);
      return m;
    },
  };

  // ---------------- Real model parts ----------------
  H.die = (g, x, y, z, size = 0.5, bg = '#f3ebd8', fg = '#22140d') => {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), dieMats(bg, fg));
    grp.add(m);
    g.add(grp);
    return grp;
  };

  H.coin = (g, x, y, z, r = 0.5, color = 0xe2b455, simple = false) => {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    const o = { seg: 36, roughness: 0.28, metalness: 0.9 };
    H.cyl(c, r, r, r * 0.16, color, 0, 0, 0, { ...o, rx: Math.PI / 2 });
    H.cyl(c, r * 0.88, r * 0.88, r * 0.21, color, 0, 0, 0, { ...o, rx: Math.PI / 2, roughness: 0.36 });
    H.torus(c, r * 0.95, r * 0.055, color, 0, 0, 0, { metalness: 0.95, roughness: 0.2 });
    if (!simple) {
      for (const s of [-1, 1]) {
        H.box(c, r * 0.32, r * 0.32, r * 0.05, color, 0, 0, s * r * 0.105, { rz: Math.PI / 4, metalness: 0.92, roughness: 0.22 });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          H.sphere(c, r * 0.055, color, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, s * r * 0.1, { metalness: 0.9, roughness: 0.25, seg: 8, rings: 6 });
        }
      }
    }
    g.add(c);
    return c;
  };

  H.chip = (g, x, y, z, color = 0xb3262c, r = 0.15) => {
    H.cyl(g, r, r, 0.045, color, x, y + 0.023, z, { seg: 20, roughness: 0.62 });
    H.cyl(g, r * 0.62, r * 0.62, 0.05, 0xf2ead8, x, y + 0.024, z, { seg: 20, roughness: 0.7 });
    H.cyl(g, r * 0.31, r * 0.31, 0.056, color, x, y + 0.025, z, { seg: 16, roughness: 0.62 });
  };
  H.stack = (g, x, y, z, n = 5, color = 0xb3262c, r = 0.15) => {
    for (let i = 0; i < n; i++) H.chip(g, x, y + i * 0.05, z, color, r);
  };

  H.card = (g, rank, suit, x, y, z, ry = 0) => {
    const grp = new THREE.Group();
    grp.position.set(x, y, z); grp.rotation.y = ry;
    const side = mat(0xeee5d2, { roughness: 0.7 });
    const top = new THREE.MeshStandardMaterial({ map: cardTex(rank, suit), roughness: 0.62, metalness: 0.02 });
    const back = mat(0x6e1518, { roughness: 0.6 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.014, 0.48), [side, side, top, back, side, side]);
    grp.add(m);
    g.add(grp);
    return grp;
  };

  H.table = (g, { r = 1.2, top = 0.82, color = 0x1c5a40, rim = 0x4a2c17, oval = 1.25 } = {}) => {
    H.cyl(g, r, r * 0.94, 0.12, color, 0, top - 0.06, 0, { seg: 36, roughness: 0.85, sx: oval, sz: 1 });
    const t = H.torus(g, r, 0.085, rim, 0, top - 0.015, 0, { rx: Math.PI / 2, roughness: 0.6, rseg: 8, tseg: 40 });
    t.scale.set(oval, 1, 1);
    H.cyl(g, r * 0.3, r * 0.56, top - 0.12, rim, 0, (top - 0.12) / 2, 0, { seg: 14, roughness: 0.7 });
    H.cyl(g, r * 0.56, r * 0.62, 0.08, rim, 0, 0.04, 0, { seg: 18 });
    return top;
  };

  H.figure = (g, { x = 0, y = 0, z = 0, scale = 1, ry = 0, coat = 0x3a2a24, pants = 0x1e1a18, skin = 0xc7906a, hat = 'none', accent = 0xd9a54c, seated = false, gloves = null, arms = 'down' } = {}) => {
    const f = new THREE.Group();
    f.position.set(x, y, z); f.rotation.y = ry; f.scale.setScalar(scale);
    const dark = 0x15100d;
    if (seated) {
      for (const s of [-1, 1]) {
        H.box(f, 0.17, 0.16, 0.5, pants, s * 0.11, 0.8, 0.2, { roughness: 0.85 });
        H.box(f, 0.15, 0.5, 0.15, pants, s * 0.11, 0.56, 0.42, { roughness: 0.85 });
        H.box(f, 0.18, 0.1, 0.26, dark, s * 0.11, 0.42, 0.5);
      }
      const ty = 1.12;
      H.box(f, 0.52, 0.62, 0.32, coat, 0, ty, 0, { roughness: 0.85 });
      H.box(f, 0.34, 0.3, 0.05, 0x2a201a, 0, ty + 0.05, 0.17);
      for (const s of [-1, 1]) {
        H.capsule(f, 0.075, 0.34, coat, s * 0.33, ty + 0.06, 0.12, { rz: s * 0.55, rx: -0.5, roughness: 0.85 });
        H.sphere(f, 0.065, skin, s * 0.41, ty - 0.14, 0.3, { roughness: 0.72, seg: 10, rings: 8 });
      }
      H.cyl(f, 0.07, 0.08, 0.1, skin, 0, ty + 0.39, 0, { seg: 10 });
      H.sphere(f, 0.16, skin, 0, ty + 0.54, 0, { roughness: 0.72, sx: 0.94, sy: 1.06, sz: 0.96 });
      H.box(f, 0.1, 0.025, 0.05, 0x2a1a12, 0, ty + 0.46, 0.14);
      f.userData.headY = ty + 0.54;
    } else {
      for (const s of [-1, 1]) {
        H.capsule(f, 0.085, 0.44, pants, s * 0.12, 0.5, 0, { roughness: 0.85 });
        H.box(f, 0.18, 0.12, 0.28, dark, s * 0.12, 0.06, 0.05);
      }
      const ty = 1.04;
      H.box(f, 0.5, 0.6, 0.3, coat, 0, ty, 0, { roughness: 0.85 });
      H.box(f, 0.33, 0.3, 0.04, 0x2a201a, 0, ty + 0.05, 0.16);
      for (const s of [-1, 1]) {
        if (arms === 'pistol') {
          H.capsule(f, 0.07, 0.3, coat, s * 0.31, ty + 0.1, 0.13, { rx: -0.9, rz: s * 0.18, roughness: 0.85 });
          H.sphere(f, 0.065, skin, s * 0.33, ty - 0.04, 0.36, { roughness: 0.72 });
          H.box(f, 0.07, 0.13, 0.32, 0x8a9099, s * 0.33, ty + 0.0, 0.5, { metalness: 0.9, roughness: 0.28 });
          H.box(f, 0.07, 0.16, 0.09, 0x3a2414, s * 0.33, ty - 0.11, 0.42, { roughness: 0.7 });
        } else if (arms === 'guard') {
          H.capsule(f, 0.075, 0.28, coat, s * 0.32, ty + 0.04, 0.18, { rx: -0.9, rz: s * 0.3, roughness: 0.85 });
          H.sphere(f, 0.105, gloves ?? 0xd93a32, s * 0.28, ty + 0.13, 0.32, { roughness: 0.55 });
        } else {
          H.capsule(f, 0.075, 0.36, coat, s * 0.32, ty - 0.02, 0.03, { rz: s * 0.12, roughness: 0.85 });
          H.sphere(f, 0.065, skin, s * 0.35, ty - 0.3, 0.07, { roughness: 0.72 });
        }
      }
      H.cyl(f, 0.07, 0.08, 0.1, skin, 0, ty + 0.37, 0, { seg: 10 });
      H.sphere(f, 0.16, skin, 0, ty + 0.53, 0, { roughness: 0.72, sx: 0.94, sy: 1.06, sz: 0.96 });
      H.box(f, 0.1, 0.025, 0.05, 0x2a1a12, 0, ty + 0.45, 0.14);
      f.userData.headY = ty + 0.53;
    }
    const hy = f.userData.headY;
    for (const s of [-1, 1]) H.box(f, 0.04, 0.022, 0.025, dark, s * 0.055, hy + 0.03, 0.14);
    if (hat === 'cap') {
      H.cyl(f, 0.17, 0.18, 0.1, 0x252a30, 0, hy + 0.12, 0, { seg: 14 });
      H.box(f, 0.26, 0.03, 0.17, 0x15181c, 0, hy + 0.08, 0.16);
    } else if (hat === 'fedora') {
      H.cyl(f, 0.21, 0.22, 0.03, 0x18120f, 0, hy + 0.13, 0, { seg: 16 });
      H.cyl(f, 0.12, 0.15, 0.17, 0x221814, 0, hy + 0.22, 0, { seg: 14 });
      H.cyl(f, 0.15, 0.158, 0.04, accent, 0, hy + 0.16, 0, { seg: 14 });
    } else if (hat === 'hood') {
      const hd = H.sphere(f, 0.18, coat, 0, hy + 0.04, -0.03, { roughness: 0.85 });
      hd.scale.set(1.04, 1.08, 1.02);
    } else if (hat === 'crown') {
      H.cyl(f, 0.14, 0.16, 0.12, accent, 0, hy + 0.16, 0, { seg: 10, metalness: 0.85, roughness: 0.3 });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; H.cone(f, 0.035, 0.12, accent, Math.cos(a) * 0.12, hy + 0.27, Math.sin(a) * 0.12, { seg: 6, metalness: 0.85, roughness: 0.3 }); }
    } else if (hat === 'hair') {
      const hd = H.sphere(f, 0.17, 0x1d130f, 0, hy + 0.05, -0.03, { seg: 12, rings: 8 });
      hd.scale.set(1.02, 0.85, 1.04);
    }
    g.add(f);
    return f;
  };

  H.revolver = (g, x, y, z, scale = 1, ry = 0, steel = 0x8a9099, grip = 0x4a2c17) => {
    const r = new THREE.Group();
    r.position.set(x, y, z); r.rotation.y = ry; r.scale.setScalar(scale);
    const mo = { metalness: 0.9, roughness: 0.26 };
    H.box(r, 0.62, 0.095, 0.085, steel, 0.18, 0.15, 0, mo);
    H.cyl(r, 0.035, 0.035, 0.16, steel, 0.5, 0.18, 0, { ...mo, rz: Math.PI / 2, seg: 10 });
    H.box(r, 0.08, 0.07, 0.05, steel, 0.52, 0.24, 0, mo);
    H.cyl(r, 0.115, 0.115, 0.16, steel, -0.06, 0.14, 0, { ...mo, rx: Math.PI / 2, seg: 10 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      H.cyl(r, 0.024, 0.024, 0.17, 0x0a0a0c, -0.06 + Math.cos(a) * 0.068, 0.14 + Math.sin(a) * 0.068, 0, { rx: Math.PI / 2, seg: 8 });
    }
    H.box(r, 0.17, 0.32, 0.095, grip, -0.2, -0.06, 0, { rz: 0.32, roughness: 0.7 });
    H.torus(r, 0.085, 0.02, steel, -0.02, 0.02, 0, { ...mo });
    H.box(r, 0.04, 0.085, 0.04, steel, -0.02, 0.05, 0, mo);
    g.add(r);
    return r;
  };

  H.chessPiece = (g, type, color, x, y, z, s = 1) => {
    const p = new THREE.Group();
    p.position.set(x, y, z); p.scale.setScalar(s);
    const o = { roughness: 0.42, metalness: 0.22 };
    H.cyl(p, 0.07, 0.1, 0.055, color, 0, 0.027, 0, { ...o, seg: 14 });
    if (type === 'p') { H.cyl(p, 0.03, 0.055, 0.14, color, 0, 0.125, 0, { ...o, seg: 12 }); H.sphere(p, 0.06, color, 0, 0.24, 0, { ...o, seg: 12 }); }
    else if (type === 'r') { H.cyl(p, 0.075, 0.08, 0.22, color, 0, 0.165, 0, { ...o, seg: 12 }); H.cyl(p, 0.095, 0.095, 0.07, color, 0, 0.31, 0, { ...o, seg: 12 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; H.box(p, 0.05, 0.06, 0.05, color, Math.cos(a) * 0.07, 0.36, Math.sin(a) * 0.07, o); } }
    else if (type === 'n') { H.cyl(p, 0.055, 0.075, 0.15, color, 0, 0.13, 0, { ...o, seg: 12 }); H.box(p, 0.11, 0.2, 0.14, color, 0, 0.3, 0.03, { ...o, rz: -0.3 }); H.cone(p, 0.06, 0.14, color, 0.04, 0.42, 0.02, { ...o, seg: 6 }); }
    else if (type === 'b') { H.cyl(p, 0.04, 0.07, 0.22, color, 0, 0.165, 0, { ...o, seg: 12 }); H.cone(p, 0.075, 0.2, color, 0, 0.38, 0, { ...o, seg: 12 }); H.sphere(p, 0.035, color, 0, 0.505, 0, { ...o, seg: 10 }); }
    else if (type === 'q') { H.cyl(p, 0.05, 0.085, 0.28, color, 0, 0.195, 0, { ...o, seg: 14 }); H.cyl(p, 0.1, 0.06, 0.07, color, 0, 0.37, 0, { ...o, seg: 14 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; H.sphere(p, 0.03, color, Math.cos(a) * 0.085, 0.43, Math.sin(a) * 0.085, { ...o, seg: 8 }); } }
    else { H.cyl(p, 0.055, 0.09, 0.3, color, 0, 0.205, 0, { ...o, seg: 14 }); H.box(p, 0.045, 0.14, 0.045, color, 0, 0.43, 0, o); H.box(p, 0.13, 0.045, 0.045, color, 0, 0.45, 0, o); }
    g.add(p);
    return p;
  };

  H.gear = (g, r, teeth, color, thickness = 0.12, o = {}) => {
    const grp = new THREE.Group();
    H.cyl(grp, r, r, thickness, color, 0, 0, 0, { seg: 24, metalness: 0.7, roughness: 0.35, ...o });
    H.cyl(grp, r * 0.32, r * 0.32, thickness + 0.05, color, 0, 0, 0, { seg: 16, metalness: 0.75, roughness: 0.3, ...o });
    H.torus(grp, r * 0.72, r * 0.09, color, 0, 0, 0, { metalness: 0.75, roughness: 0.3, ...o });
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      H.box(grp, r * 0.28, thickness, r * 0.2, color, Math.cos(a) * r * 1.06, 0, Math.sin(a) * r * 1.06, { ry: -a, metalness: 0.7, roughness: 0.35, ...o });
    }
    grp.rotation.x = Math.PI / 2;
    g.add(grp);
    return grp;
  };

  H.tube = (g, points, radius, color, o = {}) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8, false), mat(color, o));
    g.add(m);
    return m;
  };

  return H;
}
