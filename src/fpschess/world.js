import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FILES, RANKS, TILE_TOP, squareToWorld } from './config.js';

// ---------------------------------------------------------------------------
// Procedural textures
// ---------------------------------------------------------------------------

function randGen(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeWoodTexture({ base, dark, light, seed = 7, size = 512, lines = 95, knots = 5, grainAlpha = 0.2 }) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rnd = randGen(seed);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Broad tonal bands
  for (let i = 0; i < 9; i++) {
    const y = rnd() * size;
    const h = size * (0.04 + rnd() * 0.12);
    const g = ctx.createLinearGradient(0, y - h, 0, y + h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, i % 2 ? `${hexA(dark, 0.1 + rnd() * 0.12)}` : `${hexA(light, 0.08 + rnd() * 0.1)}`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - h, size, h * 2);
  }

  // Fine grain lines
  for (let i = 0; i < lines; i++) {
    const y0 = rnd() * size;
    const amp = 2 + rnd() * 10;
    const freq = 0.006 + rnd() * 0.018;
    const phase = rnd() * Math.PI * 2;
    ctx.beginPath();
    for (let x = -10; x <= size + 10; x += 8) {
      const y = y0 + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase) * amp * 0.3;
      if (x === -10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 3 === 0 ? hexA(light, grainAlpha * (0.4 + rnd())) : hexA(dark, grainAlpha * (0.45 + rnd() * 0.8));
    ctx.lineWidth = 0.5 + rnd() * 2.2;
    ctx.stroke();
  }

  // Knots
  for (let k = 0; k < knots; k++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const rx = 8 + rnd() * 22;
    const ry = 3 + rnd() * 7;
    for (let ring = 6; ring > 0; ring--) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx * (ring / 6) * 2.2, ry * (ring / 6) * 2.0, 0.15, 0, Math.PI * 2);
      ctx.strokeStyle = hexA(dark, 0.14 + (6 - ring) * 0.035);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.35, ry * 0.5, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = hexA(dark, 0.32);
    ctx.fill();
  }

  // Micro speckle
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 2 ? hexA(light, 0.03 + rnd() * 0.05) : hexA(dark, 0.03 + rnd() * 0.06);
    ctx.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, 1 + rnd() * 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function hexA(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

function makeLabelTexture(char) {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 96, 96);
  ctx.font = '700 62px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e8c27c';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 4;
  ctx.fillText(char, 48, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeDotTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,240,210,0.9)');
  g.addColorStop(0.6, 'rgba(255,220,170,0.35)');
  g.addColorStop(1, 'rgba(255,200,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStencilTexture(text, color = '#d9c79d') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 160);
  ctx.font = '900 100px "Arial Narrow", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 88);
  // Distress the stencil with speckles
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 250; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.2 + Math.random() * 0.6})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 160, 1 + Math.random() * 6, 1 + Math.random() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------------------
// Battlefield themes
// ---------------------------------------------------------------------------

export const THEMES = {
  warroom: {
    label: 'WAR ROOM',
    background: 0x07080b,
    fog: 0x07080b,
    fogDensity: 0.024,
    exposure: 1.06,
    hemiSky: 0x9cb4d8,
    hemiGround: 0x2c1b10,
    hemiIntensity: 0.72,
    keyColor: 0xffe1b8,
    keyIntensity: 2.9,
    rimColor: 0x74a8ff,
    rimIntensity: 150,
    warmColor: 0xffa85c,
    warmIntensity: 90,
    fillColor: 0xb9c7de,
    fillIntensity: 26,
    candleIntensity: 21,
    candleColor: 0xffa24f,
    tableTint: 0xb7a18e,
    lightTileTint: 0xffffff,
    darkTileTint: 0xffffff,
  },
  night: {
    label: 'NIGHT OPS',
    background: 0x03060f,
    fog: 0x03060f,
    fogDensity: 0.034,
    exposure: 0.98,
    hemiSky: 0x3f5c98,
    hemiGround: 0x0a0d18,
    hemiIntensity: 0.62,
    keyColor: 0x9fc3ff,
    keyIntensity: 2.0,
    rimColor: 0x4fd2ff,
    rimIntensity: 190,
    warmColor: 0xff8a4a,
    warmIntensity: 55,
    fillColor: 0x7f9bd6,
    fillIntensity: 20,
    candleIntensity: 30,
    candleColor: 0xff9b45,
    tableTint: 0x8fa3c4,
    lightTileTint: 0xbfd1ec,
    darkTileTint: 0xa9bcd8,
  },
  desert: {
    label: 'DESERT STORM',
    background: 0x14100a,
    fog: 0x1c140c,
    fogDensity: 0.02,
    exposure: 1.16,
    hemiSky: 0xf2d6a2,
    hemiGround: 0x5a3a1c,
    hemiIntensity: 0.92,
    keyColor: 0xfff0c8,
    keyIntensity: 3.4,
    rimColor: 0xffb066,
    rimIntensity: 110,
    warmColor: 0xffbe6e,
    warmIntensity: 120,
    fillColor: 0xf0d8ae,
    fillIntensity: 32,
    candleIntensity: 16,
    candleColor: 0xffb060,
    tableTint: 0xe2b98c,
    lightTileTint: 0xffe6bd,
    darkTileTint: 0xd6a97a,
  },
};

// ---------------------------------------------------------------------------
// World
// ---------------------------------------------------------------------------

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    this.pixelRatioCap = this.coarse ? 1.25 : 1.6;
    this.qualityScale = 1;
    this.perf = { acc: 0, frames: 0, level: 0, warmup: 0 };
    this.themeName = 'warroom';
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.coarse,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.pixelRatioCap));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07080b);
    this.scene.fog = new THREE.FogExp2(0x07080b, 0.024);

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.04, 90);
    this.scene.add(this.camera);

    this.tiles = new Map();
    this.pieces = new Set();
    this.candles = [];
    this.highlightGroup = new THREE.Group();
    this.scene.add(this.highlightGroup);

    this.overviewTarget = new THREE.Vector3(0, 0.25, 0.2);

    this.buildLights();
    this.buildTable();
    this.buildBoard();
    this.buildEnvironment();
    this.buildDust();
    this.buildHighlightMaterials();
    this.setTheme('warroom');
    this.resize();
  }

  // -------------------------------------------------------------------------
  // Lighting
  // -------------------------------------------------------------------------
  buildLights() {
    const hemi = new THREE.HemisphereLight(0x9cb4d8, 0x2c1b10, 0.72);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    // Warm key light with shadows
    const key = new THREE.DirectionalLight(0xffe1b8, 2.9);
    key.position.set(-5.5, 11, 6.5);
    key.target.position.set(0, 0, 0);
    key.castShadow = true;
    const shadowSize = this.coarse ? 1024 : 2048;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 35;
    key.shadow.camera.left = -7;
    key.shadow.camera.right = 7;
    key.shadow.camera.top = 7.5;
    key.shadow.camera.bottom = -7.5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    key.shadow.radius = 3;
    this.scene.add(key);
    this.scene.add(key.target);
    this.keyLight = key;

    // Cool rim from the far side
    const rim = new THREE.SpotLight(0x74a8ff, 150, 40, 0.55, 0.85, 1.3);
    rim.position.set(7.5, 9, -8);
    rim.target.position.set(0, 0, 0);
    this.scene.add(rim);
    this.scene.add(rim.target);
    this.rimLight = rim;

    // Warm pool from the front-left, like a battlefield lantern
    const warm = new THREE.SpotLight(0xffa85c, 90, 32, 0.62, 0.95, 1.3);
    warm.position.set(-8, 6.5, 7);
    warm.target.position.set(0, 0, 0);
    this.scene.add(warm);
    this.scene.add(warm.target);
    this.warmLight = warm;

    // Soft fill so faces stay readable
    const fill = new THREE.PointLight(0xb9c7de, 26, 24, 2);
    fill.position.set(2.5, 5.5, 5);
    this.scene.add(fill);
    this.fillLight = fill;
  }

  // -------------------------------------------------------------------------
  // Table
  // -------------------------------------------------------------------------
  buildTable() {
    const tableTex = makeWoodTexture({
      base: '#2d1a10',
      dark: '#120a06',
      light: '#6a4327',
      seed: 41,
      size: 512,
      lines: 130,
      knots: 10,
      grainAlpha: 0.3,
    });
    tableTex.repeat.set(4, 4);
    const tableMat = new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.72, metalness: 0.04, color: 0xb7a18e });
    this.tableMat = tableMat;
    const table = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.33;
    table.receiveShadow = true;
    this.scene.add(table);
  }

  // -------------------------------------------------------------------------
  // Board
  // -------------------------------------------------------------------------
  buildBoard() {
    const lightTex = makeWoodTexture({ base: '#d9b77e', dark: '#9a733f', light: '#f4ddb0', seed: 11, lines: 80, knots: 3, grainAlpha: 0.24 });
    const darkTex = makeWoodTexture({ base: '#5c3a23', dark: '#2a170c', light: '#8d5c34', seed: 29, lines: 85, knots: 4, grainAlpha: 0.28 });
    lightTex.repeat.set(1.2, 1.2);
    darkTex.repeat.set(1.2, 1.2);

    const lightMat = new THREE.MeshStandardMaterial({ map: lightTex, roughness: 0.46, metalness: 0.06, color: 0xffffff });
    const darkMat = new THREE.MeshStandardMaterial({ map: darkTex, roughness: 0.5, metalness: 0.08, color: 0xffffff });
    this.lightMat = lightMat;
    this.darkMat = darkMat;

    const tileGeo = new THREE.BoxGeometry(0.985, 0.14, 0.985);
    for (const rank of RANKS) {
      for (const file of FILES) {
        const square = `${file}${rank}`;
        const fileIdx = FILES.indexOf(file);
        const isLight = (fileIdx + rank) % 2 === 0;
        const tile = new THREE.Mesh(tileGeo, isLight ? lightMat : darkMat);
        const { x, z } = squareToWorld(square);
        tile.position.set(x, 0.01, z);
        // Alternate grain direction across the board.
        tile.rotation.y = (fileIdx * 7 + rank * 3) % 2 === 0 ? 0 : Math.PI / 2;
        tile.receiveShadow = true;
        tile.castShadow = false;
        tile.userData.square = square;
        tile.userData.isTile = true;
        tile.name = `tile-${square}`;
        this.scene.add(tile);
        this.tiles.set(square, tile);
      }
    }

    // Dark wooden base under the tiles
    const baseTex = makeWoodTexture({ base: '#3a2316', dark: '#1a0e08', light: '#6b4428', seed: 5, lines: 110, knots: 6, grainAlpha: 0.28 });
    const baseMat = new THREE.MeshStandardMaterial({ map: baseTex, roughness: 0.6, metalness: 0.1, color: 0xbba48e });
    const base = new THREE.Mesh(new RoundedBoxGeometry(10.25, 0.32, 10.25, 4, 0.12), baseMat);
    base.position.y = -0.2;
    base.receiveShadow = true;
    base.castShadow = true;
    this.scene.add(base);

    // Frame rails
    const railMat = new THREE.MeshStandardMaterial({ map: baseTex, roughness: 0.52, metalness: 0.15, color: 0xcbb49c });
    const railW = 0.44;
    const railH = 0.2;
    const railY = -0.045;
    const rails = [
      { pos: [0, railY, 4.0 + railW / 2], size: [8 + railW * 2, railH, railW] },
      { pos: [0, railY, -4.0 - railW / 2], size: [8 + railW * 2, railH, railW] },
      { pos: [4.0 + railW / 2, railY, 0], size: [railW, railH, 8] },
      { pos: [-4.0 - railW / 2, railY, 0], size: [railW, railH, 8] },
    ];
    for (const r of rails) {
      const rail = new THREE.Mesh(new RoundedBoxGeometry(r.size[0], r.size[1], r.size[2], 3, 0.05), railMat);
      rail.position.set(r.pos[0], r.pos[1], r.pos[2]);
      rail.receiveShadow = true;
      rail.castShadow = true;
      this.scene.add(rail);
    }

    // Brass inlay strips around the playing field
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc59a4f, roughness: 0.32, metalness: 0.85 });
    const strips = [
      { pos: [0, 0.052, 4.015], size: [8.02, 0.016, 0.035] },
      { pos: [0, 0.052, -4.015], size: [8.02, 0.016, 0.035] },
      { pos: [4.015, 0.052, 0], size: [0.035, 0.016, 8.02] },
      { pos: [-4.015, 0.052, 0], size: [0.035, 0.016, 8.02] },
      // Outer brass corners
      { pos: [4.0 + railW / 2, 0.058, 4.0 + railW / 2], size: [0.3, 0.024, 0.3] },
      { pos: [-4.0 - railW / 2, 0.058, 4.0 + railW / 2], size: [0.3, 0.024, 0.3] },
      { pos: [4.0 + railW / 2, 0.058, -4.0 - railW / 2], size: [0.3, 0.024, 0.3] },
      { pos: [-4.0 - railW / 2, 0.058, -4.0 - railW / 2], size: [0.3, 0.024, 0.3] },
    ];
    for (const s of strips) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(...s.size), brassMat);
      strip.position.set(...s.pos);
      strip.castShadow = false;
      strip.receiveShadow = true;
      this.scene.add(strip);
    }

    // Engraved square labels
    const labelGeo = new THREE.PlaneGeometry(0.36, 0.36);
    const addLabel = (char, x, z, rotZ = 0) => {
      const m = new THREE.Mesh(
        labelGeo,
        new THREE.MeshBasicMaterial({ map: makeLabelTexture(char), transparent: true, depthWrite: false, toneMapped: false }),
      );
      m.position.set(x, 0.064, z);
      m.rotation.set(-Math.PI / 2, 0, rotZ);
      this.scene.add(m);
    };
    for (let i = 0; i < 8; i++) {
      // Files along the near and far rails
      addLabel(FILES[i], -3.5 + i, 4.2, 0);
      addLabel(FILES[i], -3.5 + i, -4.2, Math.PI);
      // Ranks along the left and right rails
      addLabel(String(i + 1), -4.2, 3.5 - i, -Math.PI / 2);
      addLabel(String(i + 1), 4.2, 3.5 - i, Math.PI / 2);
    }
  }

  // -------------------------------------------------------------------------
  // Props: candles, crates, shell casings
  // -------------------------------------------------------------------------
  buildEnvironment() {
    // Candles at the corners of the table
    const candleSpots = [
      [-5.35, 4.55],
      [5.35, 4.55],
      [-5.4, -4.45],
      [5.4, -4.45],
    ];
    candleSpots.forEach(([x, z], i) => {
      const candle = this.buildCandle(x, z, i);
      this.candles.push(candle);
    });

    // Ammo crates behind the board
    this.buildCrate(-6.6, 0, -3.1, 0.25, 'AMMO', 0x4b5038);
    this.buildCrate(6.5, 0, -3.3, -0.32, '7.62', 0x3f4432);
    this.buildCrate(6.55, 0.9, -3.2, 0.1, 'FIELD', 0x4c4632, 0.72);

    // Scattered brass casings
    const brass = new THREE.MeshStandardMaterial({ color: 0xd0a351, roughness: 0.3, metalness: 0.9 });
    const casingGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.17, 8);
    const casingRand = randGen(77);
    for (let i = 0; i < 14; i++) {
      const side = casingRand() > 0.5 ? 1 : -1;
      const x = side * (4.9 + casingRand() * 1.7);
      const z = 4.7 + casingRand() * 1.6 - (casingRand() > 0.4 ? 9.5 : 0) * (side > 0 ? 1 : 1.4);
      const casing = new THREE.Mesh(casingGeo, brass);
      casing.rotation.set(Math.PI / 2 + (casingRand() - 0.5) * 0.5, casingRand() * Math.PI, casingRand() * 1.2);
      casing.position.set(x, -0.29, Math.max(-6, Math.min(6, z)));
      casing.castShadow = true;
      this.scene.add(casing);
    }

    // Faint overhead volumetric beam planes (additive, cheap)
    const beamTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(255,214,160,0.0)');
      g.addColorStop(0.2, 'rgba(255,214,160,0.11)');
      g.addColorStop(0.7, 'rgba(255,214,160,0.035)');
      g.addColorStop(1, 'rgba(255,214,160,0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(38, 0);
      ctx.lineTo(90, 0);
      ctx.lineTo(128, 256);
      ctx.lineTo(0, 256);
      ctx.closePath();
      ctx.fill();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })();
    const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.55 });
    const beamGeo = new THREE.PlaneGeometry(8, 13);
    for (const [x, z, ry] of [
      [-5.5, 2.0, -0.5],
      [5.0, -2.0, 0.5],
    ]) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(x, 4.4, z);
      beam.rotation.set(-0.62, ry, 0);
      this.scene.add(beam);
    }
  }

  buildCandle(x, z, index) {
    const g = new THREE.Group();
    g.position.set(x, -0.33, z);
    const brass = new THREE.MeshStandardMaterial({ color: 0xb68b45, roughness: 0.35, metalness: 0.85 });
    const wax = new THREE.MeshStandardMaterial({ color: 0xe8d9b8, roughness: 0.62, metalness: 0.0, emissive: 0x3a2410, emissiveIntensity: 0.25 });
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.07, 20), brass);
    holder.position.y = 0.035;
    holder.castShadow = true;
    g.add(holder);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.06, 20), brass);
    dish.position.y = 0.1;
    dish.castShadow = true;
    g.add(dish);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.36, 16), wax);
    stem.position.y = 0.3;
    stem.castShadow = true;
    g.add(stem);
    // Melted drips
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + index;
      const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.1 + (i % 2) * 0.08, 3, 6), wax);
      drip.position.set(Math.cos(a) * 0.068, 0.32 + (i % 2) * 0.04, Math.sin(a) * 0.068);
      g.add(drip);
    }
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.9 }));
    wick.position.y = 0.51;
    g.add(wick);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffcf7a, transparent: true, opacity: 0.95, toneMapped: false }),
    );
    flame.position.y = 0.59;
    flame.scale.set(0.8, 1.7, 0.8);
    g.add(flame);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture || (this.glowTexture = makeDotTexture()),
        color: 0xffb35e,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.position.y = 0.58;
    glow.scale.setScalar(0.95);
    g.add(glow);
    const light = new THREE.PointLight(0xffa24f, 21, 10.5, 2);
    light.position.y = 0.7;
    g.add(light);
    this.scene.add(g);
    return { group: g, light, flame, glow, base: 21, phase: index * 1.7 + 0.5, color: 0xffa24f };
  }

  buildCrate(x, y, z, rotY, text, color, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, -0.33 + (0.5 * scale + y), z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);
    const wood = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05 });
    const band = new THREE.MeshStandardMaterial({ color: 0x2b2b27, roughness: 0.5, metalness: 0.6 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.0, 1.05, 3, 0.06), wood);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    for (const bx of [-0.6, 0.6]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.04, 1.09), band);
      b.position.set(bx, 0, 0);
      b.castShadow = true;
      g.add(b);
    }
    const lid = new THREE.Mesh(new RoundedBoxGeometry(1.76, 0.12, 1.11, 2, 0.04), wood);
    lid.position.y = 0.52;
    lid.castShadow = true;
    g.add(lid);
    const stencil = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.375),
      new THREE.MeshBasicMaterial({ map: makeStencilTexture(text), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.82 }),
    );
    stencil.position.set(0, 0.02, 0.53);
    g.add(stencil);
    this.scene.add(g);
  }

  buildDust() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const seeds = [];
    const rnd = randGen(123);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rnd() - 0.5) * 18;
      positions[i * 3 + 1] = 0.4 + rnd() * 6.5;
      positions[i * 3 + 2] = (rnd() - 0.5) * 16;
      seeds.push({ phase: rnd() * Math.PI * 2, speed: 0.1 + rnd() * 0.25, baseX: positions[i * 3], baseZ: positions[i * 3 + 2] });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: makeDotTexture(),
      color: 0xffddb0,
      size: 0.075,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      toneMapped: false,
    });
    const points = new THREE.Points(geo, mat);
    this.dust = points;
    this.dustSeeds = seeds;
    this.scene.add(points);
  }

  // -------------------------------------------------------------------------
  // Highlights
  // -------------------------------------------------------------------------
  buildHighlightMaterials() {
    const basic = (color, opacity, extra = {}) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, ...extra });
    this.hlMats = {
      lastPlate: basic(0xf1b45a, 0.15),
      selectedPlate: basic(0xffd27a, 0.36, { blending: THREE.AdditiveBlending }),
      selectedEdge: new THREE.LineBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.95, toneMapped: false }),
      dot: basic(0x7dffd7, 0.95),
      captureRing: basic(0xff5a4a, 0.95, { side: THREE.DoubleSide }),
      captureDot: basic(0xff8a7a, 0.85),
      checkPlate: basic(0xff2a2a, 0.34, { blending: THREE.AdditiveBlending }),
      checkRing: basic(0xff4538, 0.95, { side: THREE.DoubleSide }),
    };
    this.hlPlateGeo = new THREE.PlaneGeometry(0.94, 0.94);
    this.hlPlateGeo.rotateX(-Math.PI / 2);
    this.hlDotGeo = new THREE.CircleGeometry(0.14, 24);
    this.hlDotGeo.rotateX(-Math.PI / 2);
    this.hlRingGeo = new THREE.RingGeometry(0.31, 0.425, 32);
    this.hlRingGeo.rotateX(-Math.PI / 2);
    this.hlCheckRingGeo = new THREE.RingGeometry(0.37, 0.465, 32);
    this.hlCheckRingGeo.rotateX(-Math.PI / 2);
    this.hlEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.93, 0.02, 0.93));
  }

  clearHighlights() {
    while (this.highlightGroup.children.length) {
      this.highlightGroup.remove(this.highlightGroup.children[0]);
    }
  }

  addPlate(square, material, y = TILE_TOP + 0.004, kind = 'plate') {
    const m = new THREE.Mesh(this.hlPlateGeo, material);
    const { x, z } = squareToWorld(square);
    m.position.set(x, y, z);
    m.userData.kind = kind;
    m.renderOrder = 2;
    this.highlightGroup.add(m);
    return m;
  }

  setHighlights({ selected = null, targets = [], lastMove = null, checkSquare = null, checkmateSquare = null } = {}) {
    this.clearHighlights();
    if (lastMove) {
      this.addPlate(lastMove.from, this.hlMats.lastPlate, TILE_TOP + 0.003, 'last');
      this.addPlate(lastMove.to, this.hlMats.lastPlate, TILE_TOP + 0.003, 'last');
    }
    if (checkSquare) {
      const plate = this.addPlate(checkSquare, this.hlMats.checkPlate, TILE_TOP + 0.005, 'check');
      const ring = new THREE.Mesh(this.hlCheckRingGeo, this.hlMats.checkRing);
      const { x, z } = squareToWorld(checkSquare);
      ring.position.set(x, TILE_TOP + 0.007, z);
      ring.userData.kind = 'checkRing';
      ring.renderOrder = 3;
      this.highlightGroup.add(ring);
      this.highlightGroup.userData.check = { plate, ring };
    }
    if (checkmateSquare) {
      this.addPlate(checkmateSquare, this.hlMats.checkPlate, TILE_TOP + 0.005, 'check');
      const ring = new THREE.Mesh(this.hlCheckRingGeo, this.hlMats.checkRing);
      const { x, z } = squareToWorld(checkmateSquare);
      ring.position.set(x, TILE_TOP + 0.007, z);
      ring.userData.kind = 'checkRing';
      ring.renderOrder = 3;
      this.highlightGroup.add(ring);
    }
    if (selected) {
      this.addPlate(selected, this.hlMats.selectedPlate, TILE_TOP + 0.006, 'selected');
      const edges = new THREE.LineSegments(this.hlEdgeGeo, this.hlMats.selectedEdge);
      const { x, z } = squareToWorld(selected);
      edges.position.set(x, TILE_TOP + 0.012, z);
      edges.renderOrder = 4;
      this.highlightGroup.add(edges);
    }
    for (const t of targets) {
      const { x, z } = squareToWorld(t.square);
      if (t.capture) {
        const ring = new THREE.Mesh(this.hlRingGeo, this.hlMats.captureRing);
        ring.position.set(x, TILE_TOP + 0.006, z);
        ring.userData.kind = 'capture';
        ring.renderOrder = 3;
        this.highlightGroup.add(ring);
      } else {
        const dot = new THREE.Mesh(this.hlDotGeo, this.hlMats.dot);
        dot.position.set(x, TILE_TOP + 0.007, z);
        dot.userData.kind = 'dot';
        dot.renderOrder = 3;
        this.highlightGroup.add(dot);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Pieces
  // -------------------------------------------------------------------------
  addPiece(piece) {
    this.scene.add(piece);
    this.pieces.add(piece);
  }

  removePiece(piece) {
    this.scene.remove(piece);
    this.pieces.delete(piece);
  }

  // -------------------------------------------------------------------------
  // Themes and performance
  // -------------------------------------------------------------------------
  setTheme(name) {
    const t = THEMES[name] || THEMES.warroom;
    this.themeName = THEMES[name] ? name : 'warroom';
    this.scene.background.setHex(t.background);
    this.scene.fog.color.setHex(t.fog);
    this.scene.fog.density = t.fogDensity;
    this.renderer.toneMappingExposure = t.exposure;
    this.hemiLight.color.setHex(t.hemiSky);
    this.hemiLight.groundColor.setHex(t.hemiGround);
    this.hemiLight.intensity = t.hemiIntensity;
    this.keyLight.color.setHex(t.keyColor);
    this.keyLight.intensity = t.keyIntensity;
    this.rimLight.color.setHex(t.rimColor);
    this.rimLight.intensity = t.rimIntensity;
    this.warmLight.color.setHex(t.warmColor);
    this.warmLight.intensity = t.warmIntensity;
    this.fillLight.color.setHex(t.fillColor);
    this.fillLight.intensity = t.fillIntensity;
    if (this.tableMat) this.tableMat.color.setHex(t.tableTint);
    if (this.lightMat) this.lightMat.color.setHex(t.lightTileTint);
    if (this.darkMat) this.darkMat.color.setHex(t.darkTileTint);
    for (const c of this.candles) {
      c.base = t.candleIntensity;
      c.light.color.setHex(t.candleColor);
    }
  }

  // Lowers resolution, then shadows, when the frame rate stays low.
  autoTune(dt) {
    if (!(dt > 0) || dt > 1.5) return;
    const p = this.perf;
    p.warmup += dt;
    if (p.warmup < 2.5) return;
    p.acc += dt;
    p.frames++;
    if (p.acc < 1.6) return;
    const fps = p.frames / p.acc;
    p.acc = 0;
    p.frames = 0;
    if (fps >= 24 || p.level >= 2) return;
    p.level++;
    if (p.level === 1) {
      this.qualityScale = 0.8;
      this.resize();
    } else {
      this.qualityScale = 0.66;
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
      this.keyLight.shadow.map = null;
      this.resize();
    }
  }

  // -------------------------------------------------------------------------
  // Overview camera
  // -------------------------------------------------------------------------
  getOverviewPose(aspect = this.camera.aspect, flip = false) {
    // Pull the camera back on narrow screens so all 8 files stay in view.
    const safeAspect = Math.max(aspect, 0.4);
    const k = Math.min(2.9, Math.max(1, 4.98 / (4.82 * safeAspect)));
    // Crimson players see the board from their own side.
    const dir = flip ? -1 : 1;
    const pos = new THREE.Vector3(0, 11.0 * k, 9.0 * k * dir);
    const target = this.overviewTarget.clone();
    target.z *= dir;
    return { pos, target };
  }

  // -------------------------------------------------------------------------
  // Resize and frame update
  // -------------------------------------------------------------------------
  resize() {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    const cap = this.pixelRatioCap * this.qualityScale;
    this.renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 0.8), cap));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(time, dt) {
    // Dust drift
    if (this.dust) {
      const pos = this.dust.geometry.attributes.position;
      for (let i = 0; i < this.dustSeeds.length; i++) {
        const s = this.dustSeeds[i];
        pos.array[i * 3] = s.baseX + Math.sin(time * s.speed + s.phase) * 0.55;
        pos.array[i * 3 + 1] += dt * s.speed * 0.18;
        if (pos.array[i * 3 + 1] > 7.2) pos.array[i * 3 + 1] = 0.3;
        pos.array[i * 3 + 2] = s.baseZ + Math.cos(time * s.speed * 0.8 + s.phase) * 0.45;
      }
      pos.needsUpdate = true;
    }

    // Candle flicker
    for (const c of this.candles) {
      const f = 0.82 + 0.13 * Math.sin(time * 8.7 + c.phase) + 0.07 * Math.sin(time * 19.3 + c.phase * 2.1);
      c.light.intensity = c.base * f;
      c.flame.scale.set(0.8 + 0.08 * Math.sin(time * 11 + c.phase), 1.7 * f, 0.8 + 0.08 * Math.cos(time * 9 + c.phase));
      c.flame.position.x = Math.sin(time * 7 + c.phase) * 0.012;
      c.glow.material.opacity = 0.42 + 0.16 * f;
    }

    // Highlight pulses
    const pulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    const pulse2 = 0.5 + 0.5 * Math.sin(time * 6.4 + 1.3);
    this.hlMats.dot.opacity = 0.72 + 0.25 * pulse;
    this.hlMats.captureRing.opacity = 0.68 + 0.3 * pulse2;
    this.hlMats.checkRing.opacity = 0.55 + 0.4 * pulse;
    this.hlMats.checkPlate.opacity = 0.2 + 0.16 * pulse2;
    this.hlMats.selectedEdge.opacity = 0.72 + 0.26 * pulse2;
    for (const child of this.highlightGroup.children) {
      if (child.userData.kind === 'capture') {
        const s = 1 + 0.045 * pulse2;
        child.scale.set(s, 1, s);
      } else if (child.userData.kind === 'checkRing') {
        const s = 1 + 0.06 * pulse;
        child.scale.set(s, 1, s);
      }
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
