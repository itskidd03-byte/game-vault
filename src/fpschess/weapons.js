import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------------------
// Shared model helpers (weapon meshes are cached across all 32 pieces)
// ---------------------------------------------------------------------------
const geoCache = new Map();
const matCache = new Map();

function mat(color, { roughness = 0.6, metalness = 0.4, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  const key = `${color}-${roughness}-${metalness}-${emissive}-${emissiveIntensity}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity }));
  }
  return matCache.get(key);
}

function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}

function addMesh(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function rb(parent, w, h, d, radius, material, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
  const geometry = geo(`rb-${w}-${h}-${d}-${radius}`, () => new RoundedBoxGeometry(w, h, d, 3, radius));
  return addMesh(parent, geometry, material, pos, rot, scale);
}

// Cylinder along +Z. The first radius is the +Z end.
function tubeZ(parent, rPlus, rMinus, length, material, pos, radial = 14) {
  const geometry = geo(`cz-${rPlus}-${rMinus}-${length}-${radial}`, () => new THREE.CylinderGeometry(rPlus, rMinus, length, radial));
  return addMesh(parent, geometry, material, pos, [Math.PI / 2, 0, 0]);
}

// Ring around a tube that runs along Z.
function ringZ(parent, radius, thickness, material, pos, scale = [1, 1, 1], radial = 8, tubular = 20) {
  const geometry = geo(`tz-${radius}-${thickness}-${radial}-${tubular}`, () => new THREE.TorusGeometry(radius, thickness, radial, tubular));
  return addMesh(parent, geometry, material, pos, [0, 0, 0], scale);
}

function cylY(parent, rPlus, rMinus, length, material, pos, radial = 12) {
  const geometry = geo(`cy-${rPlus}-${rMinus}-${length}-${radial}`, () => new THREE.CylinderGeometry(rPlus, rMinus, length, radial));
  return addMesh(parent, geometry, material, pos);
}

function cylX(parent, rPlus, rMinus, length, material, pos, radial = 10) {
  const geometry = geo(`cx-${rPlus}-${rMinus}-${length}-${radial}`, () => new THREE.CylinderGeometry(rPlus, rMinus, length, radial));
  return addMesh(parent, geometry, material, pos, [0, 0, Math.PI / 2]);
}

function ball(parent, radius, material, pos, scale = [1, 1, 1], seg = 10) {
  const geometry = geo(`sp-${radius}-${seg}`, () => new THREE.SphereGeometry(radius, seg, Math.max(6, seg - 2)));
  return addMesh(parent, geometry, material, pos, [0, 0, 0], scale);
}

const UP = new THREE.Vector3(0, 1, 0);
function addLimb(parent, a, b, radius, material, radial = 8) {
  const start = new THREE.Vector3(a[0], a[1], a[2]);
  const end = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geometry = geo(`cap-${radius}-${radial}`, () => new THREE.CapsuleGeometry(radius, 1, 4, radial));
  const m = new THREE.Mesh(geometry, material);
  m.position.copy(start).add(end).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  m.scale.set(1, Math.max(0.02, len - radius * 2), 1);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Weapon stats and poses. Each chess rank has one signature weapon.
// ---------------------------------------------------------------------------
export const WEAPON_DEFS = {
  p: {
    key: 'p',
    name: 'Pistol',
    ammo: 4,
    timeLimit: 8.0,
    cooldown: 230,
    fov: 51,
    recoil: 0.62,
    aimScale: 1,
    lookSens: 1,
    hitRadius: 0.08,
    spreadShots: 1,
    sound: 'shot_pistol',
    flashScale: 0.5,
    flashLight: 5,
    shake: 0.006,
    impactCount: 20,
    impactForce: 1.0,
    finishDelay: 1400,
    killWord: 'DOWN',
    tagline: 'ONE HAND · QUICK DRAW',
    muzzleZ: 0.31,
    boardPose: { pos: [0.15, 0.7, 0.2], rot: [0.06, -0.38, 0.02] },
    anchors: { grip: new THREE.Vector3(0, -0.085, -0.015), support: new THREE.Vector3(-0.036, -0.1, 0.012) },
    fps: { scale: 1.25, pos: [0.27, -0.23, -0.5], rot: [0.02, 0.06, -0.015], mobilePos: [0.13, -0.2, -0.52], mobileRot: [0.03, 0.09, -0.015] },
  },
  r: {
    key: 'r',
    name: 'Bazooka',
    ammo: 1,
    timeLimit: 7.0,
    cooldown: 900,
    fov: 52,
    recoil: 1.6,
    aimScale: 1,
    lookSens: 1,
    hitRadius: 0.17,
    spreadShots: 1,
    sound: 'shot_bazooka',
    flashScale: 1.15,
    flashLight: 11,
    shake: 0.055,
    impactCount: 48,
    impactForce: 1.9,
    finishDelay: 1750,
    killWord: 'OBLITERATED',
    tagline: 'HEAVY ORDNANCE',
    explosion: true,
    muzzleZ: 0.9,
    boardPose: { pos: [0.13, 0.93, 0.03], rot: [-0.1, -0.24, 0.0] },
    anchors: { grip: new THREE.Vector3(0, -0.125, -0.12), support: new THREE.Vector3(0, -0.12, 0.28) },
    fps: { scale: 0.92, pos: [0.25, -0.33, -0.78], rot: [0.02, 0.085, -0.02], mobilePos: [0.12, -0.29, -0.85], mobileRot: [0.02, 0.08, -0.02] },
  },
  b: {
    key: 'b',
    name: 'Assault Rifle',
    ammo: 3,
    timeLimit: 8.0,
    cooldown: 160,
    fov: 50,
    recoil: 0.85,
    aimScale: 1,
    lookSens: 1,
    hitRadius: 0.085,
    spreadShots: 1,
    sound: 'shot_rifle',
    flashScale: 0.62,
    flashLight: 7,
    shake: 0.016,
    impactCount: 24,
    impactForce: 1.05,
    finishDelay: 1400,
    killWord: 'DOWN',
    tagline: 'SUPPRESSING FIRE',
    muzzleZ: 0.92,
    boardPose: { pos: [0.115, 0.69, 0.15], rot: [0.12, -0.6, 0.04] },
    anchors: { grip: new THREE.Vector3(0, -0.085, -0.05), support: new THREE.Vector3(0, 0.0, 0.34) },
    fps: { scale: 1.18, pos: [0.3, -0.29, -0.52], rot: [0.015, 0.055, -0.02], mobilePos: [0.145, -0.235, -0.62], mobileRot: [0.035, 0.085, -0.02] },
  },
  n: {
    key: 'n',
    name: 'SMG',
    ammo: 5,
    timeLimit: 8.0,
    cooldown: 95,
    fov: 52,
    recoil: 0.55,
    aimScale: 1,
    lookSens: 1,
    hitRadius: 0.105,
    spreadShots: 1,
    sound: 'shot_smg',
    flashScale: 0.48,
    flashLight: 5.5,
    shake: 0.01,
    impactCount: 20,
    impactForce: 0.95,
    finishDelay: 1350,
    killWord: 'DOWN',
    tagline: 'CLOSE QUARTERS',
    auto: true,
    muzzleZ: 0.62,
    boardPose: { pos: [0.13, 0.7, 0.17], rot: [0.1, -0.52, 0.04] },
    anchors: { grip: new THREE.Vector3(0, -0.095, -0.075), support: new THREE.Vector3(0, -0.07, 0.23) },
    fps: { scale: 1.2, pos: [0.29, -0.3, -0.66], rot: [0.02, 0.075, -0.02], mobilePos: [0.14, -0.26, -0.72], mobileRot: [0.03, 0.09, -0.02] },
  },
  q: {
    key: 'q',
    name: 'Sniper',
    ammo: 1,
    timeLimit: 7.0,
    cooldown: 900,
    fov: 30,
    recoil: 1.25,
    aimScale: 0.34,
    lookSens: 0.45,
    hitRadius: 0.055,
    spreadShots: 1,
    sound: 'shot_sniper',
    flashScale: 0.72,
    flashLight: 8,
    shake: 0.03,
    impactCount: 30,
    impactForce: 1.35,
    finishDelay: 1500,
    killWord: 'ELIMINATED',
    tagline: 'ONE SHOT · ONE KILL',
    scope: true,
    muzzleZ: 1.06,
    boardPose: { pos: [0.115, 0.69, 0.14], rot: [0.1, -0.58, 0.03] },
    anchors: { grip: new THREE.Vector3(0, -0.085, -0.08), support: new THREE.Vector3(0, -0.015, 0.34) },
    fps: { scale: 1.05, pos: [0.28, -0.27, -0.46], rot: [0.015, 0.055, -0.02], mobilePos: [0.14, -0.22, -0.52], mobileRot: [0.03, 0.08, -0.02] },
  },
  k: {
    key: 'k',
    name: 'Shotgun',
    ammo: 2,
    timeLimit: 8.0,
    cooldown: 520,
    fov: 52,
    recoil: 1.5,
    aimScale: 1,
    lookSens: 1,
    hitRadius: 0.17,
    spreadShots: 5,
    sound: 'shot_shotgun',
    flashScale: 0.9,
    flashLight: 9,
    shake: 0.04,
    impactCount: 36,
    impactForce: 1.5,
    finishDelay: 1500,
    killWord: 'BLASTED',
    tagline: 'WIDE SPREAD',
    muzzleZ: 0.82,
    boardPose: { pos: [0.115, 0.69, 0.14], rot: [0.1, -0.56, 0.04] },
    anchors: { grip: new THREE.Vector3(0, -0.07, -0.2), support: new THREE.Vector3(0, -0.055, 0.35) },
    fps: { scale: 1.05, pos: [0.29, -0.3, -0.7], rot: [0.02, 0.07, -0.02], mobilePos: [0.14, -0.25, -0.74], mobileRot: [0.03, 0.085, -0.02] },
  },
};

// ---------------------------------------------------------------------------
// Individual weapon models. All point along +Z with the origin at the receiver.
// ---------------------------------------------------------------------------
function buildPistol(pal) {
  const g = new THREE.Group();
  const slide = mat(pal.gunmetal, { roughness: 0.32, metalness: 0.78 });
  const steel = mat(pal.metal, { roughness: 0.3, metalness: 0.85 });
  const frame = mat(0x23262b, { roughness: 0.5, metalness: 0.45 });
  const polymer = mat(0x181a1d, { roughness: 0.86, metalness: 0.05 });
  const gripPanel = mat(0x2a2c30, { roughness: 0.92, metalness: 0.0 });
  const dark = mat(0x0c0d0f, { roughness: 0.55, metalness: 0.4 });
  const sight = mat(0x0f1113, { roughness: 0.6, metalness: 0.3 });

  // Grip and backstrap
  rb(g, 0.062, 0.18, 0.092, 0.024, polymer, [0, -0.11, -0.012], [0.22, 0, 0]);
  rb(g, 0.068, 0.09, 0.1, 0.022, polymer, [0, -0.045, 0.002], [0.06, 0, 0]);
  for (const s of [-1, 1]) {
    rb(g, 0.01, 0.12, 0.064, 0.012, gripPanel, [s * 0.031, -0.11, -0.01], [0.22, 0, 0]);
    for (let i = 0; i < 4; i++) {
      rb(g, 0.006, 0.012, 0.06, 0.004, dark, [s * 0.035, -0.075 - i * 0.026, -0.002 - i * 0.006], [0.22, 0, 0]);
    }
  }
  // Frame and dust cover
  rb(g, 0.058, 0.052, 0.25, 0.014, frame, [0, -0.005, 0.085]);
  rb(g, 0.062, 0.022, 0.075, 0.008, frame, [0, 0.022, 0.2]);
  // Trigger guard
  rb(g, 0.016, 0.014, 0.092, 0.006, frame, [0, -0.064, 0.075]);
  rb(g, 0.016, 0.062, 0.014, 0.006, frame, [0, -0.038, 0.118]);
  rb(g, 0.016, 0.052, 0.014, 0.006, frame, [0, -0.042, 0.034]);
  rb(g, 0.012, 0.042, 0.013, 0.005, steel, [0, -0.033, 0.072], [-0.28, 0, 0]);
  // Slide
  rb(g, 0.06, 0.072, 0.305, 0.018, slide, [0, 0.048, 0.105]);
  rb(g, 0.064, 0.018, 0.07, 0.006, slide, [0, 0.052, 0.215]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      rb(g, 0.006, 0.05, 0.008, 0.002, sight, [s * 0.031, 0.048, 0.0 + i * 0.014]);
    }
  }
  // Ejection port and extractor
  rb(g, 0.008, 0.028, 0.07, 0.006, dark, [0.028, 0.052, 0.12]);
  rb(g, 0.007, 0.01, 0.05, 0.004, steel, [0.031, 0.068, 0.115]);
  // Barrel, guide rod, and bushing
  tubeZ(g, 0.017, 0.017, 0.065, steel, [0, 0.045, 0.275], 12);
  tubeZ(g, 0.008, 0.008, 0.045, frame, [0, 0.013, 0.215], 8);
  ringZ(g, 0.027, 0.006, frame, [0, 0.045, 0.245]);
  // Sights
  rb(g, 0.012, 0.021, 0.024, 0.004, sight, [0, 0.096, 0.228]);
  rb(g, 0.04, 0.02, 0.028, 0.005, sight, [0, 0.096, -0.02]);
  for (const s of [-1, 1]) rb(g, 0.009, 0.022, 0.02, 0.003, sight, [s * 0.016, 0.096, -0.022]);
  // Hammer, slide stop, takedown pin
  rb(g, 0.018, 0.036, 0.022, 0.006, steel, [0, 0.072, -0.052], [-0.35, 0, 0]);
  for (const s of [-1, 1]) {
    cylX(g, 0.007, 0.007, 0.008, steel, [s * 0.031, 0.005, 0.03]);
    cylX(g, 0.009, 0.009, 0.008, steel, [s * 0.031, -0.005, 0.125]);
  }
  // Lanyard loop
  ringZ(g, 0.015, 0.004, steel, [0, -0.2, -0.045], [1, 1, 1], 6, 12);
  return g;
}

function buildBazooka(pal) {
  const g = new THREE.Group();
  const olive = mat(0x4c5439, { roughness: 0.62, metalness: 0.28 });
  const oliveDark = mat(0x2e3325, { roughness: 0.7, metalness: 0.22 });
  const metal = mat(pal.metal, { roughness: 0.36, metalness: 0.8 });
  const steel = mat(0x3a3f44, { roughness: 0.4, metalness: 0.78 });
  const wood = mat(pal.gunWood, { roughness: 0.62, metalness: 0.04 });
  const accent = mat(pal.accent, { roughness: 0.42, metalness: 0.45 });
  const rubber = mat(0x17181a, { roughness: 0.94, metalness: 0.0 });
  const poly = mat(0x272925, { roughness: 0.86, metalness: 0.05 });
  const white = mat(0xc9bfa0, { roughness: 0.8, metalness: 0.0 });

  // Main tube
  tubeZ(g, 0.068, 0.068, 0.92, olive, [0, 0, 0], 22);
  // Rear exhaust flare
  tubeZ(g, 0.074, 0.1, 0.18, oliveDark, [0, 0, -0.54], 22);
  ringZ(g, 0.074, 0.014, metal, [0, 0, 0.46]);
  ringZ(g, 0.078, 0.014, metal, [0, 0, -0.46]);
  // Wooden heat sleeve and metal bands
  tubeZ(g, 0.079, 0.079, 0.28, wood, [0, 0, -0.1], 22);
  ringZ(g, 0.081, 0.011, metal, [0, 0, 0.04]);
  ringZ(g, 0.081, 0.011, metal, [0, 0, -0.24]);
  ringZ(g, 0.072, 0.012, oliveDark, [0, 0, 0.22]);
  ringZ(g, 0.072, 0.012, oliveDark, [0, 0, 0.36]);
  // Stencil band
  tubeZ(g, 0.0705, 0.0705, 0.055, white, [0, 0, 0.29], 22);
  rb(g, 0.012, 0.035, 0.035, 0.004, oliveDark, [0, 0.0, 0.29], [0, 0, 0], [0.4, 1, 1]);
  // Sights
  rb(g, 0.03, 0.026, 0.3, 0.008, oliveDark, [0, 0.083, -0.05]);
  rb(g, 0.022, 0.085, 0.032, 0.006, metal, [0, 0.128, 0.03]);
  rb(g, 0.036, 0.018, 0.036, 0.005, metal, [0, 0.172, 0.03]);
  for (const s of [-1, 1]) rb(g, 0.008, 0.04, 0.03, 0.004, steel, [s * 0.016, 0.19, 0.03]);
  // Front post
  rb(g, 0.018, 0.07, 0.026, 0.006, metal, [0, 0.115, 0.4]);
  // Shoulder rest
  rb(g, 0.14, 0.04, 0.25, 0.018, rubber, [0, 0.09, -0.25]);
  rb(g, 0.09, 0.06, 0.035, 0.012, metal, [0, 0.06, -0.38]);
  // Rear pistol grip and trigger group
  rb(g, 0.052, 0.16, 0.072, 0.018, poly, [0, -0.13, -0.12], [0.16, 0, 0]);
  for (const s of [-1, 1]) rb(g, 0.008, 0.1, 0.052, 0.008, rubber, [s * 0.027, -0.13, -0.11], [0.16, 0, 0]);
  rb(g, 0.016, 0.016, 0.1, 0.006, metal, [0, -0.1, -0.045]);
  rb(g, 0.016, 0.07, 0.016, 0.006, metal, [0, -0.062, -0.002]);
  rb(g, 0.012, 0.045, 0.014, 0.005, steel, [0, -0.077, -0.065], [0.24, 0, 0]);
  // Front grip
  rb(g, 0.05, 0.145, 0.07, 0.018, poly, [0, -0.128, 0.28], [-0.08, 0, 0]);
  for (const s of [-1, 1]) rb(g, 0.008, 0.085, 0.05, 0.008, rubber, [s * 0.026, -0.13, 0.285], [-0.08, 0, 0]);
  // Sling loops and data plate
  for (const z of [-0.34, 0.2]) {
    ringZ(g, 0.024, 0.007, metal, [0, -0.078, z], [0, Math.PI / 2, 0], 6, 12);
  }
  rb(g, 0.008, 0.055, 0.16, 0.006, steel, [0.072, 0.0, -0.1]);
  for (const z of [-0.14, -0.06]) ball(g, 0.008, steel, [0.077, 0.0, z], [0.5, 1, 1], 8);
  // Loaded rocket: motor, warhead, tip, fins
  tubeZ(g, 0.052, 0.056, 0.24, mat(0x58603f, { roughness: 0.55, metalness: 0.3 }), [0, 0, 0.56], 18);
  tubeZ(g, 0.058, 0.058, 0.035, accent, [0, 0, 0.675], 18);
  tubeZ(g, 0.058, 0.058, 0.012, oliveDark, [0, 0, 0.7], 18);
  const cone = addMesh(g, geo('bazookaCone', () => new THREE.ConeGeometry(0.088, 0.22, 20)), mat(0x4f583a, { roughness: 0.58, metalness: 0.28 }), [0, 0, 0.8], [Math.PI / 2, 0, 0]);
  cone.castShadow = true;
  ball(g, 0.024, accent, [0, 0, 0.91], [1, 1, 1.1], 12);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    rb(g, 0.012, 0.09, 0.1, 0.005, oliveDark, [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.5], [0, 0, a]);
  }
  return g;
}

function buildAssaultRifle(pal) {
  const g = new THREE.Group();
  const gm = mat(pal.gunmetal, { roughness: 0.34, metalness: 0.74 });
  const gmDark = mat(0x16181b, { roughness: 0.48, metalness: 0.58 });
  const poly = mat(0x1d1f22, { roughness: 0.86, metalness: 0.05 });
  const steel = mat(pal.metal, { roughness: 0.3, metalness: 0.84 });
  const rubber = mat(0x111214, { roughness: 0.94 });
  const red = mat(0xff3b30, { roughness: 0.4, metalness: 0.1, emissive: 0xff2a1f, emissiveIntensity: 0.8 });

  // Stock assembly
  tubeZ(g, 0.022, 0.022, 0.24, steel, [0, 0.03, -0.28], 10);
  rb(g, 0.072, 0.125, 0.25, 0.03, poly, [0, 0.0, -0.3]);
  rb(g, 0.078, 0.145, 0.036, 0.018, rubber, [0, -0.004, -0.438]);
  rb(g, 0.062, 0.035, 0.19, 0.018, poly, [0, 0.078, -0.31]);
  rb(g, 0.05, 0.04, 0.06, 0.014, gmDark, [0, 0.02, -0.42]);
  // Upper and lower receiver
  rb(g, 0.068, 0.115, 0.33, 0.022, gm, [0, 0.012, 0.02]);
  rb(g, 0.06, 0.06, 0.23, 0.018, poly, [0, -0.04, 0.02]);
  rb(g, 0.074, 0.03, 0.1, 0.012, gmDark, [0, -0.025, 0.135]);
  // Ejection port, forward assist, bolt
  rb(g, 0.01, 0.032, 0.08, 0.006, gmDark, [0.034, 0.035, 0.085]);
  rb(g, 0.012, 0.016, 0.03, 0.005, steel, [0.038, 0.035, 0.115]);
  cylX(g, 0.018, 0.018, 0.025, steel, [0.04, 0.04, -0.02]);
  // Charging handle
  rb(g, 0.085, 0.018, 0.03, 0.006, gmDark, [0, 0.072, -0.1]);
  // Handguard with rails and vents
  rb(g, 0.064, 0.088, 0.34, 0.022, gmDark, [0, 0.016, 0.345]);
  rb(g, 0.04, 0.024, 0.68, 0.008, gmDark, [0, 0.097, 0.16]);
  for (let i = 0; i < 12; i++) {
    rb(g, 0.045, 0.012, 0.022, 0.004, gm, [0, 0.113, -0.16 + i * 0.056]);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      rb(g, 0.01, 0.022, 0.06, 0.006, gmDark, [s * 0.033, 0.018, 0.22 + i * 0.072]);
    }
    rb(g, 0.014, 0.02, 0.31, 0.006, gm, [s * 0.036, 0.05, 0.345]);
  }
  // Barrel, gas block, flash hider
  tubeZ(g, 0.016, 0.016, 0.4, steel, [0, 0.02, 0.62], 12);
  rb(g, 0.042, 0.06, 0.075, 0.012, steel, [0, 0.045, 0.51]);
  tubeZ(g, 0.027, 0.03, 0.11, gmDark, [0, 0.02, 0.86], 12);
  for (let i = 0; i < 3; i++) ringZ(g, 0.031, 0.006, gm, [0, 0.02, 0.825 + i * 0.032], [1, 1, 1], 6, 14);
  // Sights
  rb(g, 0.022, 0.078, 0.028, 0.006, gmDark, [0, 0.118, 0.43]);
  rb(g, 0.012, 0.036, 0.02, 0.004, gmDark, [0, 0.168, 0.43]);
  rb(g, 0.05, 0.026, 0.07, 0.008, gmDark, [0, 0.112, -0.04]);
  // Red dot optic
  rb(g, 0.036, 0.03, 0.1, 0.008, gmDark, [0, 0.13, 0.05]);
  rb(g, 0.058, 0.014, 0.08, 0.005, poly, [0, 0.15, 0.05]);
  rb(g, 0.058, 0.014, 0.08, 0.005, poly, [0, 0.2, 0.05]);
  for (const s of [-1, 1]) rb(g, 0.012, 0.062, 0.08, 0.005, poly, [s * 0.026, 0.175, 0.05]);
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x5aa8d8, transparent: true, opacity: 0.28, roughness: 0.15, metalness: 0.2, emissive: 0x2a7db5, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  addMesh(g, geo('rdLens', () => new THREE.PlaneGeometry(0.044, 0.042)), lensMat, [0, 0.175, 0.092]);
  ball(g, 0.006, red, [0, 0.175, 0.096], [1, 1, 0.6], 8);
  rb(g, 0.02, 0.018, 0.03, 0.005, gmDark, [0.038, 0.155, 0.05]);
  // Pistol grip, trigger guard, trigger
  rb(g, 0.052, 0.15, 0.072, 0.018, poly, [0, -0.1, -0.055], [0.28, 0, 0]);
  for (const s of [-1, 1]) rb(g, 0.008, 0.09, 0.05, 0.008, rubber, [s * 0.027, -0.1, -0.052], [0.28, 0, 0]);
  rb(g, 0.016, 0.014, 0.09, 0.006, gmDark, [0, -0.1, 0.015]);
  rb(g, 0.016, 0.062, 0.014, 0.006, gmDark, [0, -0.07, 0.06]);
  rb(g, 0.012, 0.042, 0.014, 0.005, steel, [0, -0.066, 0.01], [0.25, 0, 0]);
  // Curved magazine
  rb(g, 0.054, 0.18, 0.09, 0.02, gmDark, [0, -0.135, 0.1], [-0.1, 0, 0]);
  rb(g, 0.052, 0.12, 0.082, 0.018, gmDark, [0, -0.255, 0.125], [-0.3, 0, 0]);
  rb(g, 0.06, 0.018, 0.095, 0.008, poly, [0, -0.32, 0.143], [-0.3, 0, 0]);
  // Sling loops
  ringZ(g, 0.022, 0.006, steel, [0, -0.02, 0.49], [0, Math.PI / 2, 0], 6, 12);
  ringZ(g, 0.022, 0.006, steel, [0, -0.01, -0.41], [0, Math.PI / 2, 0], 6, 12);
  return g;
}

function buildSMG(pal) {
  const g = new THREE.Group();
  const gm = mat(pal.gunmetal, { roughness: 0.36, metalness: 0.72 });
  const gmDark = mat(0x15171a, { roughness: 0.5, metalness: 0.55 });
  const poly = mat(0x1b1d20, { roughness: 0.88, metalness: 0.04 });
  const steel = mat(pal.metal, { roughness: 0.32, metalness: 0.82 });
  const rubber = mat(0x101113, { roughness: 0.94 });
  const redDot = mat(0xff3b30, { roughness: 0.4, metalness: 0.1, emissive: 0xff2a1f, emissiveIntensity: 0.85 });

  // Receiver
  rb(g, 0.07, 0.13, 0.36, 0.024, gm, [0, 0.012, 0.0]);
  rb(g, 0.062, 0.05, 0.2, 0.016, poly, [0, -0.055, 0.0]);
  rb(g, 0.076, 0.028, 0.24, 0.01, gmDark, [0, 0.078, 0.0]);
  rb(g, 0.01, 0.03, 0.075, 0.006, gmDark, [0.036, 0.035, 0.06]);
  rb(g, 0.012, 0.016, 0.03, 0.005, steel, [0.04, 0.035, 0.09]);
  // Barrel, vented shroud and suppressor
  tubeZ(g, 0.021, 0.021, 0.22, steel, [0, 0.02, 0.28], 12);
  rb(g, 0.06, 0.06, 0.2, 0.018, gmDark, [0, 0.02, 0.25]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) rb(g, 0.01, 0.016, 0.036, 0.005, gm, [s * 0.024, 0.02, 0.19 + i * 0.06]);
  }
  tubeZ(g, 0.044, 0.044, 0.26, mat(0x1c1f22, { roughness: 0.66, metalness: 0.35 }), [0, 0.02, 0.49], 16);
  ringZ(g, 0.045, 0.008, steel, [0, 0.02, 0.37]);
  ringZ(g, 0.045, 0.008, steel, [0, 0.02, 0.61]);
  // Retractable wire stock
  for (const s of [-1, 1]) tubeZ(g, 0.01, 0.01, 0.26, steel, [s * 0.028, 0.03, -0.3], 8);
  rb(g, 0.085, 0.125, 0.026, 0.012, rubber, [0, 0.0, -0.44]);
  rb(g, 0.085, 0.05, 0.1, 0.016, gmDark, [0, 0.085, -0.4], [0.2, 0, 0]);
  // Pistol grip and trigger group
  rb(g, 0.05, 0.15, 0.066, 0.018, poly, [0, -0.1, -0.075], [0.26, 0, 0]);
  for (const s of [-1, 1]) rb(g, 0.008, 0.09, 0.048, 0.008, rubber, [s * 0.026, -0.1, -0.07], [0.26, 0, 0]);
  rb(g, 0.016, 0.014, 0.085, 0.006, gmDark, [0, -0.09, -0.005]);
  rb(g, 0.016, 0.058, 0.014, 0.006, gmDark, [0, -0.062, 0.04]);
  rb(g, 0.012, 0.04, 0.013, 0.005, steel, [0, -0.06, -0.01], [0.25, 0, 0]);
  // Curved magazine
  rb(g, 0.05, 0.16, 0.08, 0.018, gmDark, [0, -0.13, 0.06], [-0.12, 0, 0]);
  rb(g, 0.048, 0.13, 0.072, 0.016, gmDark, [0, -0.25, 0.1], [-0.34, 0, 0]);
  rb(g, 0.054, 0.016, 0.084, 0.007, poly, [0, -0.315, 0.125], [-0.34, 0, 0]);
  // Vertical foregrip
  rb(g, 0.044, 0.11, 0.05, 0.016, poly, [0, -0.075, 0.23], [-0.1, 0, 0]);
  // Reflex sight
  rb(g, 0.036, 0.03, 0.08, 0.008, gmDark, [0, 0.13, 0.03]);
  for (const s of [-1, 1]) rb(g, 0.012, 0.055, 0.07, 0.005, gmDark, [s * 0.024, 0.165, 0.03]);
  rb(g, 0.058, 0.012, 0.07, 0.005, gmDark, [0, 0.193, 0.03]);
  const lens = new THREE.MeshStandardMaterial({ color: 0x6fb6dc, transparent: true, opacity: 0.25, roughness: 0.12, metalness: 0.2, emissive: 0x2a7db5, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  addMesh(g, geo('smgLens', () => new THREE.PlaneGeometry(0.04, 0.05)), lens, [0, 0.166, 0.066]);
  ball(g, 0.006, redDot, [0, 0.164, 0.07], [1, 1, 0.6], 8);
  // Charging handle and sling loop
  rb(g, 0.03, 0.022, 0.03, 0.006, steel, [0.046, 0.09, -0.1]);
  ringZ(g, 0.02, 0.006, steel, [0, -0.01, 0.14], [0, Math.PI / 2, 0], 6, 12);
  return g;
}

function buildSniper(pal) {
  const g = new THREE.Group();
  const gm = mat(pal.gunmetal, { roughness: 0.34, metalness: 0.75 });
  const gmDark = mat(0x15181b, { roughness: 0.48, metalness: 0.6 });
  const steel = mat(pal.metal, { roughness: 0.28, metalness: 0.86 });
  const stockMat = mat(0x4c5238, { roughness: 0.72, metalness: 0.08 });
  const poly = mat(0x1c1e21, { roughness: 0.88, metalness: 0.04 });
  const rubber = mat(0x101113, { roughness: 0.94 });
  const optics = mat(0x14161a, { roughness: 0.42, metalness: 0.55 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x4fa0d6, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.25, emissive: 0x1d5c8c, emissiveIntensity: 0.55, side: THREE.DoubleSide });
  const lensDark = new THREE.MeshStandardMaterial({ color: 0x0e2436, roughness: 0.1, metalness: 0.5, emissive: 0x0a2233, emissiveIntensity: 0.4 });

  // Stock with cheek rest and recoil pad
  rb(g, 0.074, 0.14, 0.4, 0.03, stockMat, [0, -0.02, -0.32]);
  rb(g, 0.08, 0.16, 0.04, 0.018, rubber, [0, -0.025, -0.535]);
  rb(g, 0.066, 0.05, 0.2, 0.018, stockMat, [0, 0.06, -0.34]);
  rb(g, 0.03, 0.035, 0.24, 0.01, gmDark, [0, 0.022, -0.27]);
  rb(g, 0.05, 0.11, 0.05, 0.015, gmDark, [0, -0.09, -0.47]);
  // Receiver
  rb(g, 0.07, 0.115, 0.4, 0.022, gm, [0, 0.012, 0.05]);
  rb(g, 0.078, 0.03, 0.16, 0.012, gmDark, [0, 0.075, 0.05]);
  rb(g, 0.01, 0.032, 0.085, 0.006, gmDark, [0.036, 0.03, 0.1]);
  rb(g, 0.012, 0.014, 0.035, 0.005, steel, [0.04, 0.03, 0.13]);
  // Pistol grip and trigger group
  rb(g, 0.05, 0.15, 0.066, 0.018, poly, [0, -0.1, -0.075], [0.26, 0, 0]);
  for (const s of [-1, 1]) rb(g, 0.008, 0.09, 0.048, 0.008, rubber, [s * 0.026, -0.1, -0.07], [0.26, 0, 0]);
  rb(g, 0.016, 0.014, 0.09, 0.006, gmDark, [0, -0.088, -0.01]);
  rb(g, 0.016, 0.06, 0.014, 0.006, gmDark, [0, -0.06, 0.035]);
  rb(g, 0.012, 0.04, 0.013, 0.005, steel, [0, -0.058, -0.015], [0.25, 0, 0]);
  // Detachable box magazine
  rb(g, 0.056, 0.15, 0.1, 0.018, gmDark, [0, -0.12, 0.09], [-0.06, 0, 0]);
  rb(g, 0.06, 0.018, 0.105, 0.008, poly, [0, -0.196, 0.096], [-0.06, 0, 0]);
  // Heavy free-floating barrel
  tubeZ(g, 0.02, 0.02, 0.78, steel, [0, 0.02, 0.64], 14);
  tubeZ(g, 0.026, 0.026, 0.07, gmDark, [0, 0.02, 0.3], 14);
  // Muzzle brake
  tubeZ(g, 0.038, 0.03, 0.16, gmDark, [0, 0.02, 0.97], 14);
  for (let i = 0; i < 3; i++) rb(g, 0.09, 0.022, 0.02, 0.006, gm, [0, 0.02, 0.92 + i * 0.045]);
  // Bolt handle
  cylX(g, 0.014, 0.014, 0.075, steel, [0.07, 0.02, 0.02]);
  ball(g, 0.026, mat(0x1a1c1e, { roughness: 0.5, metalness: 0.5 }), [0.11, 0.0, 0.02], [1, 1, 1], 10);
  // Scope mounts
  for (const z of [-0.06, 0.16]) {
    rb(g, 0.036, 0.075, 0.04, 0.01, gmDark, [0, 0.125, z]);
    ringZ(g, 0.052, 0.012, gmDark, [0, 0.17, z], [1, 1, 1], 8, 18);
  }
  // Scope tube, objective bell, eyepiece
  tubeZ(g, 0.05, 0.05, 0.36, optics, [0, 0.17, 0.06], 18);
  tubeZ(g, 0.07, 0.05, 0.11, optics, [0, 0.17, 0.29], 18);
  tubeZ(g, 0.058, 0.046, 0.1, optics, [0, 0.17, -0.16], 18);
  ringZ(g, 0.07, 0.008, gmDark, [0, 0.17, 0.345]);
  ringZ(g, 0.058, 0.008, gmDark, [0, 0.17, -0.21]);
  addMesh(g, geo('sniperObjLens', () => new THREE.CircleGeometry(0.06, 18)), lensMat, [0, 0.17, 0.3465]);
  addMesh(g, geo('sniperEyeLens', () => new THREE.CircleGeometry(0.05, 18)), lensDark, [0, 0.17, -0.211], [0, Math.PI, 0]);
  // Adjustment turrets
  cylY(g, 0.028, 0.028, 0.035, gmDark, [0, 0.228, 0.07], 12);
  cylX(g, 0.028, 0.028, 0.035, gmDark, [0.062, 0.17, 0.07], 12);
  rb(g, 0.02, 0.02, 0.024, 0.004, gm, [0.085, 0.17, 0.07]);
  // Folded bipod
  for (const s of [-1, 1]) {
    addLimb(g, [s * 0.02, -0.01, 0.8], [s * 0.05, -0.075, 0.66], 0.011, gmDark, 6);
    ball(g, 0.018, rubber, [s * 0.052, -0.08, 0.655], [0.8, 0.8, 1.4], 8);
  }
  ringZ(g, 0.02, 0.006, steel, [0, -0.025, 0.44], [0, Math.PI / 2, 0], 6, 12);
  return g;
}

function buildShotgun(pal) {
  const g = new THREE.Group();
  const gm = mat(pal.gunmetal, { roughness: 0.36, metalness: 0.72 });
  const gmDark = mat(0x15171a, { roughness: 0.5, metalness: 0.58 });
  const steel = mat(pal.metal, { roughness: 0.3, metalness: 0.84 });
  const wood = mat(0x6b4226, { roughness: 0.58, metalness: 0.03 });
  const woodDark = mat(0x4c2d19, { roughness: 0.62, metalness: 0.03 });
  const rubber = mat(0x101113, { roughness: 0.94 });
  const shellRed = mat(0xb32a24, { roughness: 0.5, metalness: 0.1 });
  const brass = mat(0xc79a45, { roughness: 0.32, metalness: 0.82 });
  const sight = mat(0x0e1012, { roughness: 0.55, metalness: 0.35 });

  // Wooden stock with rubber butt pad
  rb(g, 0.072, 0.14, 0.42, 0.03, wood, [0, -0.01, -0.33], [0.06, 0, 0]);
  rb(g, 0.066, 0.06, 0.24, 0.02, wood, [0, 0.07, -0.36], [0.04, 0, 0]);
  rb(g, 0.078, 0.165, 0.036, 0.016, rubber, [0, -0.03, -0.55], [0.06, 0, 0]);
  rb(g, 0.04, 0.1, 0.05, 0.014, gmDark, [0, -0.085, -0.5]);
  // Receiver
  rb(g, 0.072, 0.115, 0.32, 0.022, gm, [0, 0.015, 0.02]);
  rb(g, 0.078, 0.026, 0.2, 0.01, gmDark, [0, 0.078, 0.02]);
  rb(g, 0.01, 0.034, 0.09, 0.006, gmDark, [0.037, 0.03, 0.06]);
  rb(g, 0.05, 0.02, 0.11, 0.008, gmDark, [0, -0.045, 0.0]);
  // Trigger guard and trigger
  rb(g, 0.016, 0.014, 0.095, 0.006, gmDark, [0, -0.095, -0.06]);
  rb(g, 0.016, 0.06, 0.014, 0.006, gmDark, [0, -0.068, -0.012]);
  rb(g, 0.012, 0.04, 0.013, 0.005, steel, [0, -0.066, -0.06], [0.25, 0, 0]);
  // Wooden pistol grip
  rb(g, 0.07, 0.085, 0.16, 0.026, woodDark, [0, -0.055, -0.2], [0.34, 0, 0]);
  // Barrel with heat shield and rib
  tubeZ(g, 0.024, 0.024, 0.66, steel, [0, 0.058, 0.47], 16);
  tubeZ(g, 0.03, 0.03, 0.05, gmDark, [0, 0.058, 0.16], 14);
  for (let i = 0; i < 9; i++) rb(g, 0.058, 0.014, 0.022, 0.005, gmDark, [0, 0.1, 0.33 + i * 0.042]);
  rb(g, 0.016, 0.01, 0.56, 0.004, gmDark, [0, 0.112, 0.5]);
  // Magazine tube, cap and barrel clamp
  tubeZ(g, 0.022, 0.022, 0.5, gmDark, [0, 0.01, 0.42], 14);
  tubeZ(g, 0.027, 0.027, 0.05, steel, [0, 0.01, 0.69], 14);
  ringZ(g, 0.03, 0.01, gm, [0, 0.01, 0.67]);
  rb(g, 0.062, 0.07, 0.03, 0.01, gmDark, [0, 0.034, 0.62]);
  // Wooden pump forend with ribs and action bars
  rb(g, 0.08, 0.075, 0.26, 0.024, wood, [0, -0.035, 0.36]);
  for (let i = 0; i < 6; i++) rb(g, 0.084, 0.062, 0.012, 0.004, woodDark, [0, -0.035, 0.26 + i * 0.042]);
  for (const s of [-1, 1]) rb(g, 0.01, 0.02, 0.26, 0.005, steel, [s * 0.028, 0.005, 0.26]);
  // Ghost-ring rear sight and front bead
  rb(g, 0.05, 0.024, 0.035, 0.008, gmDark, [0, 0.125, -0.06]);
  ringZ(g, 0.026, 0.006, sight, [0, 0.155, -0.06]);
  for (const s of [-1, 1]) rb(g, 0.008, 0.03, 0.022, 0.004, gmDark, [s * 0.022, 0.14, -0.06]);
  ball(g, 0.012, brass, [0, 0.128, 0.79], [1, 1, 1], 8);
  // Side saddle with spare shells
  rb(g, 0.014, 0.085, 0.24, 0.006, gmDark, [-0.046, -0.02, -0.02]);
  for (let i = 0; i < 5; i++) {
    cylY(g, 0.014, 0.014, 0.06, shellRed, [-0.062, -0.015, -0.115 + i * 0.046], 8);
    cylY(g, 0.015, 0.015, 0.016, brass, [-0.062, 0.022, -0.115 + i * 0.046], 8);
  }
  // Sling loops
  ringZ(g, 0.02, 0.006, steel, [0, -0.015, 0.2], [0, Math.PI / 2, 0], 6, 12);
  ringZ(g, 0.02, 0.006, steel, [0, -0.02, -0.46], [0, Math.PI / 2, 0], 6, 12);
  return g;
}

const BUILDERS = {
  p: buildPistol,
  r: buildBazooka,
  b: buildAssaultRifle,
  n: buildSMG,
  q: buildSniper,
  k: buildShotgun,
};

export function buildWeaponModel(type, pal) {
  const build = BUILDERS[type] || buildPistol;
  return build(pal);
}

// ---------------------------------------------------------------------------
// First-person viewmodels (one per rank, attached to the camera)
// ---------------------------------------------------------------------------
const VM_PAL = {
  gunmetal: 0x2c3036,
  metal: 0x7b8087,
  gunWood: 0x6d4529,
  accent: 0xc98a3c,
};
const VM_MUZZLE_Y = { p: 0.045, r: 0.0, b: 0.02, n: 0.02, q: 0.02, k: 0.058 };

let flashTexture = null;
function getFlashTexture() {
  if (flashTexture) return flashTexture;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const fx = c.getContext('2d');
  const grad = fx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,235,1)');
  grad.addColorStop(0.22, 'rgba(255,205,90,0.95)');
  grad.addColorStop(0.5, 'rgba(255,120,30,0.55)');
  grad.addColorStop(1, 'rgba(255,80,0,0)');
  fx.fillStyle = grad;
  fx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 64 : 24;
    fx.lineTo(64 + Math.cos(angle) * r, 64 + Math.sin(angle) * r);
  }
  fx.closePath();
  fx.fill();
  flashTexture = new THREE.CanvasTexture(c);
  return flashTexture;
}

export function createViewmodels() {
  const map = new Map();
  const gloveMat = mat(0x302b25, { roughness: 0.86, metalness: 0.02 });
  const sleeveMat = mat(0x3a4a3e, { roughness: 0.94, metalness: 0.0 });
  const gloveGeo = geo('vmGlove', () => new THREE.SphereGeometry(0.055, 12, 10));
  const gloveGeo2 = geo('vmGlove2', () => new THREE.SphereGeometry(0.05, 12, 10));

  for (const def of Object.values(WEAPON_DEFS)) {
    const type = def.key;
    const group = new THREE.Group();
    group.name = `viewmodel-${type}`;

    const s = def.fps.scale;
    const inner = new THREE.Group();
    inner.rotation.y = Math.PI;
    inner.scale.setScalar(s);
    inner.add(buildWeaponModel(type, VM_PAL));
    group.add(inner);

    const toWrapper = (v) => new THREE.Vector3(-v.x * s, v.y * s, -v.z * s);
    const grip = toWrapper(def.anchors.grip);
    const support = toWrapper(def.anchors.support);
    const rHandPos = [grip.x + 0.012, grip.y + 0.012, grip.z + 0.01];
    const lHandPos = [support.x - 0.005, support.y + 0.005, support.z + 0.005];

    addMesh(group, gloveGeo, gloveMat, rHandPos, [0.2, 0, 0], [1.0, 0.9, 1.15]);
    addLimb(group, rHandPos, [rHandPos[0] + 0.14, rHandPos[1] - 0.14, rHandPos[2] + 0.3], 0.05, sleeveMat, 8);
    addMesh(group, gloveGeo2, gloveMat, lHandPos, [0, 0, 0], [1.1, 0.8, 1.25]);
    addLimb(group, lHandPos, [lHandPos[0] - 0.17, lHandPos[1] - 0.16, lHandPos[2] + 0.26], 0.05, sleeveMat, 8);

    const muzzle = new THREE.Vector3(0, (VM_MUZZLE_Y[type] || 0) * s, -(def.muzzleZ * s + 0.03));
    const flash = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getFlashTexture(),
        color: 0xffffff,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    );
    flash.position.copy(muzzle);
    flash.scale.setScalar(def.flashScale);
    flash.visible = false;
    group.add(flash);

    const muzzleLight = new THREE.PointLight(0xffc27a, 0, 7, 2);
    muzzleLight.position.copy(muzzle);
    group.add(muzzleLight);

    map.set(type, {
      type,
      def,
      group,
      flash,
      muzzleLight,
      basePos: new THREE.Vector3(...def.fps.pos),
      baseRot: new THREE.Euler(...def.fps.rot),
      mobilePos: new THREE.Vector3(...def.fps.mobilePos),
      mobileRot: new THREE.Euler(...def.fps.mobileRot),
    });
  }
  return map;
}

// __WEAPONS_END__
