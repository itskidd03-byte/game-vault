import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PIECE_NAMES, PIECE_SCALES, TILE_TOP, squareToWorld } from './config.js';
import { WEAPON_DEFS, buildWeaponModel } from './weapons.js';
import { initRigAnim } from './anim.js';

// Each rank keeps one face and hairstyle on both sides, so the same piece
// looks the same in Ivory and Crimson.
const CHARACTER_LOOKS = {
  p: { skin: 0xd9a47f, hair: 0x3a2a1e },
  r: { skin: 0x8a583a, hair: 0x151210 },
  n: { skin: 0xb87b58, hair: 0x5a3b24 },
  b: { skin: 0xe3b596, hair: 0xd8d2c6 },
  q: { skin: 0xc9916d, hair: 0x1b130f },
  k: { skin: 0xa16a48, hair: 0x8f8a82 },
};

// Board weapon scale keeps each gun in proportion with the soldier.
const BOARD_WEAPON_SCALE = { p: 1.0, r: 0.82, b: 0.74, n: 0.78, q: 0.72, k: 0.76 };

// ---------------------------------------------------------------------------
// Materials and geometries
// ---------------------------------------------------------------------------

const materialCache = new Map();

// Generous, invisible hit area used only during FPS hunts.
const hitboxMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });

function mat(color, opts = {}) {
  const { roughness = 0.78, metalness = 0.0, emissive = 0x000000, emissiveIntensity = 0, flatShading = false } = opts;
  const key = `${color}-${roughness}-${metalness}-${emissive}-${emissiveIntensity}-${flatShading}`;
  if (!materialCache.has(key)) {
    materialCache.set(
      key,
      new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity, flatShading }),
    );
  }
  return materialCache.get(key);
}

const geoCache = new Map();
function cachedGeo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}

const PALETTES = {
  w: {
    armor: 0xc7bca3,
    armorDark: 0x8f8675,
    uniform: 0x3c5068,
    uniformDark: 0x2a394c,
    trousers: 0x2b3745,
    boots: 0x1b1613,
    leather: 0x30251d,
    trim: 0xd0a249,
    metal: 0x4b5056,
    gunmetal: 0x282c31,
    gunWood: 0x7b5030,
    glove: 0x3a322a,
    helmet: 0xc3b8a1,
    accent: 0x8f2c2c,
    eye: 0xeee8dc,
    pupil: 0x18130f,
    mouth: 0x7b4338,
    hair: [0x3a2a1e, 0x221912, 0x5a3b24, 0x151210],
  },
  b: {
    armor: 0x6f2329,
    armorDark: 0x47151a,
    uniform: 0x332b2c,
    uniformDark: 0x211c1d,
    trousers: 0x221b1c,
    boots: 0x120f0e,
    leather: 0x191514,
    trim: 0xb78a45,
    metal: 0x34373b,
    gunmetal: 0x1d2024,
    gunWood: 0x57341f,
    glove: 0x241e1b,
    helmet: 0x431a1e,
    accent: 0xe0b357,
    eye: 0xe9e2d4,
    pupil: 0x120f0c,
    mouth: 0x5e332d,
    hair: [0x1b130f, 0x2c1d14, 0x100d0b, 0x3e2a1b],
  },
};

function sideMaterial(pal, role, k = 1) {
  switch (role) {
    case 'armor':
      return mat(pal.armor, { roughness: 0.62, metalness: 0.18 });
    case 'armorDark':
      return mat(pal.armorDark, { roughness: 0.66, metalness: 0.22 });
    case 'uniform':
      return mat(pal.uniform, { roughness: 0.92 });
    case 'uniformDark':
      return mat(pal.uniformDark, { roughness: 0.93 });
    case 'trousers':
      return mat(pal.trousers, { roughness: 0.94 });
    case 'boots':
      return mat(pal.boots, { roughness: 0.55, metalness: 0.05 });
    case 'leather':
      return mat(pal.leather, { roughness: 0.6 });
    case 'trim':
      return mat(pal.trim, { roughness: 0.32, metalness: 0.78 });
    case 'metal':
      return mat(pal.metal, { roughness: 0.4, metalness: 0.72 });
    case 'gunmetal':
      return mat(pal.gunmetal, { roughness: 0.38, metalness: 0.68 });
    case 'gunWood':
      return mat(pal.gunWood, { roughness: 0.66 });
    case 'glove':
      return mat(pal.glove, { roughness: 0.8 });
    case 'helmet':
      return mat(pal.helmet, { roughness: 0.5, metalness: 0.25 });
    case 'accent':
      return mat(pal.accent, { roughness: 0.42, metalness: 0.35 });
    default:
      return mat(pal.uniform);
  }
}

function addMesh(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = shadow;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

function addRounded(parent, w, h, d, radius, material, pos, rot = [0, 0, 0], scale = [1, 1, 1], shadow = true) {
  const geo = cachedGeo(`rb-${w}-${h}-${d}-${radius}`, () => new RoundedBoxGeometry(w, h, d, 3, radius));
  return addMesh(parent, geo, material, pos, rot, scale, shadow);
}

const UP = new THREE.Vector3(0, 1, 0);

function addLimb(parent, a, b, radius, material, radialSegments = 8) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geo = cachedGeo(`cap-${radius}-${radialSegments}`, () => new THREE.CapsuleGeometry(radius, 1, 4, radialSegments));
  const m = new THREE.Mesh(geo, material);
  m.position.copy(start).add(end).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  // Geometry was created with length 1 between caps, total height 1 + 2r.
  // Stretch the cylinder part so the full limb spans the distance.
  m.scale.set(1, Math.max(0.02, len - radius * 2), 1);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Head wear by piece type
// ---------------------------------------------------------------------------

function addHelmetDome(head, pal, opts = {}) {
  const { radius = 0.178, color = sideMaterial(pal, 'helmet'), tilt = -0.08, y = 0.055, z = -0.008, band = true } = opts;
  const domeGeo = cachedGeo(`dome-${radius}`, () => new THREE.SphereGeometry(radius, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const dome = addMesh(head, domeGeo, color, [0, y, z], [tilt, 0, 0], [1.02, 1.02, 1.08]);
  if (band) {
    const bandGeo = cachedGeo(`domeBand-${radius}`, () => new THREE.TorusGeometry(radius * 0.99, 0.017, 8, 24));
    const b = addMesh(head, bandGeo, sideMaterial(pal, 'armorDark'), [0, y + 0.004, z], [Math.PI / 2 + tilt, 0, 0], [1.02, 1.08, 1]);
    b.castShadow = false;
  }
  return dome;
}

function buildHead(pal, type, crownColor) {
  const head = new THREE.Group();
  head.position.set(0, 1.07, 0.005);
  const skin = mat(crownColor.skin, { roughness: 0.72 });
  const skinShade = mat(new THREE.Color(crownColor.skin).multiplyScalar(0.82).getHex(), { roughness: 0.76 });
  const eyeWhite = mat(pal.eye, { roughness: 0.35 });
  const pupil = mat(pal.pupil, { roughness: 0.3 });
  const hairMat = mat(crownColor.hair, { roughness: 0.92 });
  const lipMat = mat(pal.mouth, { roughness: 0.7 });

  // Skull and jaw
  const skullGeo = cachedGeo('skull', () => new THREE.SphereGeometry(0.15, 20, 16));
  addMesh(head, skullGeo, skin, [0, 0, 0], [0, 0, 0], [0.93, 1.08, 0.96]);
  addRounded(head, 0.17, 0.11, 0.13, 0.045, skin, [0, -0.085, 0.025]);
  // Neck
  addMesh(head, cachedGeo('neck', () => new THREE.CylinderGeometry(0.066, 0.074, 0.11, 10)), skinShade, [0, -0.175, -0.01]);

  // Ears
  for (const s of [-1, 1]) {
    addMesh(head, cachedGeo('ear', () => new THREE.SphereGeometry(0.035, 8, 8)), skin, [s * 0.139, -0.005, 0.0], [0, 0, s * 0.15], [0.55, 1.15, 0.8]);
  }
  // Nose
  addMesh(head, cachedGeo('nose', () => new THREE.CapsuleGeometry(0.024, 0.045, 4, 8)), skinShade, [0, -0.02, 0.15], [0.32, 0, 0], [1, 1, 1.1]);
  addMesh(head, cachedGeo('noseTip', () => new THREE.SphereGeometry(0.03, 8, 8)), skin, [0, -0.05, 0.166], [0, 0, 0], [1.1, 0.85, 0.9]);
  // Brow ridge
  addRounded(head, 0.2, 0.026, 0.045, 0.012, skinShade, [0, 0.065, 0.123]);
  // Eyes
  for (const s of [-1, 1]) {
    addMesh(head, cachedGeo('eyeWhite', () => new THREE.SphereGeometry(0.026, 10, 8)), eyeWhite, [s * 0.054, 0.032, 0.127], [0, 0, 0], [1.08, 0.72, 0.55]);
    addMesh(head, cachedGeo('pupil', () => new THREE.SphereGeometry(0.0125, 8, 8)), pupil, [s * 0.054, 0.031, 0.141], [0, 0, 0], [1, 1, 0.5]);
    // Eyebrows: angles give a stern expression.
    addRounded(head, 0.064, 0.016, 0.022, 0.006, hairMat, [s * 0.055, 0.08, 0.14], [0, 0, s * -0.18]);
    // Cheekbone hint
    addMesh(head, cachedGeo('cheek', () => new THREE.SphereGeometry(0.042, 8, 8)), skin, [s * 0.07, -0.025, 0.112], [0, 0, 0], [1, 0.7, 0.55]);
  }
  // Mouth
  addRounded(head, 0.062, 0.016, 0.026, 0.007, lipMat, [0, -0.092, 0.12]);

  if (type === 'k') {
    // Full beard + moustache for the king
    addRounded(head, 0.2, 0.11, 0.13, 0.04, hairMat, [0, -0.135, 0.05], [0.12, 0, 0]);
    addRounded(head, 0.085, 0.024, 0.03, 0.01, hairMat, [0, -0.073, 0.136]);
    addRounded(head, 0.19, 0.05, 0.1, 0.02, hairMat, [0, -0.065, 0.075], [0.1, 0, 0], [1, 1, 0.6]);
  }

  // Back / side hair (mostly hidden by helmets, visible at the nape)
  addMesh(head, cachedGeo('hairBack', () => new THREE.SphereGeometry(0.152, 16, 12)), hairMat, [0, 0.015, -0.025], [0, 0, 0], [0.96, 1.0, 0.92]);
  // Re-add face so hair sphere doesn't cover it
  addMesh(head, cachedGeo('faceMask', () => new THREE.SphereGeometry(0.146, 20, 16)), skin, [0, -0.015, 0.022], [0, 0, 0], [0.93, 1.03, 0.93]);

  // Rebuild facial features on top of the face mask (z is slightly forward)
  addMesh(head, cachedGeo('nose3', () => new THREE.CapsuleGeometry(0.019, 0.036, 4, 8)), skinShade, [0, -0.02, 0.158], [0.32, 0, 0], [1, 1, 1.08]);
  addMesh(head, cachedGeo('noseTip3', () => new THREE.SphereGeometry(0.024, 8, 8)), skin, [0, -0.046, 0.172], [0, 0, 0], [1.05, 0.82, 0.9]);
  for (const s of [-1, 1]) {
    addMesh(head, cachedGeo('eyeWhite3', () => new THREE.SphereGeometry(0.022, 10, 8)), eyeWhite, [s * 0.052, 0.03, 0.141], [0, 0, 0], [1.08, 0.66, 0.55]);
    addMesh(head, cachedGeo('pupil3', () => new THREE.SphereGeometry(0.0105, 8, 8)), pupil, [s * 0.052, 0.029, 0.152], [0, 0, 0], [1, 1, 0.5]);
    addRounded(head, 0.06, 0.015, 0.022, 0.006, hairMat, [s * 0.053, 0.073, 0.153], [0, 0, s * -0.14]);
  }
  addRounded(head, 0.058, 0.013, 0.026, 0.006, lipMat, [0, -0.092, 0.137]);
  if (type === 'k') {
    addRounded(head, 0.088, 0.024, 0.034, 0.01, hairMat, [0, -0.075, 0.153]);
    addRounded(head, 0.21, 0.12, 0.135, 0.045, hairMat, [0, -0.14, 0.055], [0.12, 0, 0]);
    addRounded(head, 0.2, 0.05, 0.11, 0.02, hairMat, [0, -0.066, 0.09], [0.1, 0, 0], [1, 1, 0.62]);
  }

  const armorMat = sideMaterial(pal, 'armor');
  const armorDark = sideMaterial(pal, 'armorDark');
  const trim = sideMaterial(pal, 'trim');
  const accent = sideMaterial(pal, 'accent');

  switch (type) {
    case 'p': {
      addHelmetDome(head, pal, { radius: 0.18, y: 0.06 });
      // Chin strap
      for (const s of [-1, 1]) {
        addLimb(head, [s * 0.13, 0.015, 0.02], [s * 0.085, -0.135, 0.05], 0.012, sideMaterial(pal, 'leather'), 5);
      }
      break;
    }
    case 'r': {
      // Heavy gunner helmet with a face cage.
      addHelmetDome(head, pal, { radius: 0.195, y: 0.07, band: false });
      addRounded(head, 0.3, 0.035, 0.22, 0.015, armorDark, [0, 0.06, 0.02], [-0.08, 0, 0]);
      // Face guard bars
      for (const x of [-0.085, 0, 0.085]) {
        addRounded(head, 0.026, 0.16, 0.03, 0.01, armorDark, [x, -0.045, 0.158], [0.06, 0, 0]);
      }
      addRounded(head, 0.25, 0.028, 0.034, 0.01, armorDark, [0, 0.022, 0.162]);
      addRounded(head, 0.23, 0.028, 0.034, 0.01, armorDark, [0, -0.105, 0.156]);
      break;
    }
    case 'n': {
      // Visored sallet with a sweeping horsehair crest.
      addHelmetDome(head, pal, { radius: 0.185, y: 0.06, color: armorMat, band: false });
      addRounded(head, 0.27, 0.1, 0.085, 0.03, armorDark, [0, 0.01, 0.125], [-0.06, 0, 0]);
      addRounded(head, 0.21, 0.018, 0.03, 0.008, trim, [0, 0.035, 0.163]);
      addRounded(head, 0.25, 0.045, 0.24, 0.016, armorDark, [0, 0.065, -0.015], [-0.12, 0, 0]);
      // Crest: a row of overlapping horsehair tufts.
      const crestGeo = cachedGeo('crestTuft', () => new THREE.SphereGeometry(0.075, 10, 8));
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const angle = -0.25 + t * 2.15;
        const y = 0.18 + Math.sin(t * Math.PI * 0.82) * 0.105 - t * 0.03;
        const z = 0.1 - t * 0.34;
        addMesh(head, crestGeo, accent, [0, y, z], [angle, 0, 0], [0.55, 1.0 - t * 0.25, 1.2 + t * 0.25]);
      }
      // Horsehair tail falling down the back
      for (let i = 0; i < 4; i++) {
        addLimb(head, [0, 0.17 - i * 0.045, -0.18 - i * 0.03], [0, 0.02 - i * 0.06, -0.25 - i * 0.02], 0.035, accent, 6);
      }
      break;
    }
    case 'b': {
      // Bishop's mitre
      addHelmetDome(head, pal, { radius: 0.17, y: 0.045, color: mat(0x27201c, { roughness: 0.9 }), band: false });
      const mitre = addMesh(
        head,
        cachedGeo('mitre', () => new THREE.CylinderGeometry(0.025, 0.155, 0.34, 12)),
        armorMat,
        [0, 0.3, -0.005],
        [0.02, 0, 0],
        [0.95, 1, 1.05],
      );
      mitre.castShadow = true;
      addMesh(head, cachedGeo('mitreBand', () => new THREE.TorusGeometry(0.148, 0.022, 8, 22)), trim, [0, 0.145, -0.002], [Math.PI / 2, 0, 0], [0.95, 1.05, 1]);
      // Gold cross
      addRounded(head, 0.03, 0.11, 0.03, 0.008, trim, [0, 0.34, 0.118], [0.08, 0, 0]);
      addRounded(head, 0.09, 0.03, 0.03, 0.008, trim, [0, 0.355, 0.13], [0.08, 0, 0]);
      addMesh(head, cachedGeo('mitreGem', () => new THREE.SphereGeometry(0.028, 8, 8)), accent, [0, 0.205, 0.15], [0, 0, 0], [1, 1, 0.5]);
      break;
    }
    case 'q': {
      // Long hair and a jewelled tiara.
      for (const s of [-1, 1]) {
        addLimb(head, [s * 0.125, 0.065, -0.03], [s * 0.16, -0.09, -0.04], 0.055, hairMat, 8);
        addLimb(head, [s * 0.16, -0.09, -0.04], [s * 0.195, -0.32, -0.07], 0.05, hairMat, 8);
        addLimb(head, [s * 0.155, -0.12, 0.045], [s * 0.185, -0.3, 0.06], 0.036, hairMat, 8);
      }
      addLimb(head, [0, 0.08, -0.1], [0, -0.28, -0.14], 0.09, hairMat, 10);
      // Royal crown: tall gold band, eight spiked points with balls and gems.
      addMesh(head, cachedGeo('queenCrownBand', () => new THREE.CylinderGeometry(0.142, 0.155, 0.11, 22, 1, true)), trim, [0, 0.185, -0.005], [0, 0, 0], [1, 1, 1.04]);
      addMesh(head, cachedGeo('queenCrownRim', () => new THREE.TorusGeometry(0.148, 0.02, 8, 24)), trim, [0, 0.132, -0.005], [Math.PI / 2, 0, 0], [1, 1.04, 1]);
      const qPointGeo = cachedGeo('queenCrownPoint', () => new THREE.ConeGeometry(0.03, 0.15, 4));
      const qBallGeo = cachedGeo('queenCrownBall', () => new THREE.SphereGeometry(0.026, 8, 8));
      const qGemGeo = cachedGeo('queenCrownGem', () => new THREE.SphereGeometry(0.02, 8, 8));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = 0.132;
        const x = Math.sin(a) * r;
        const z = Math.cos(a) * r - 0.005;
        addMesh(head, qPointGeo, trim, [x, 0.305, z], [0, a + Math.PI / 4, 0]);
        addMesh(head, qBallGeo, trim, [x, 0.385, z], [0, 0, 0]);
        if (i % 2 === 0) {
          const gemCol = i % 4 === 0 ? 0xb02a35 : 0x2f77b0;
          addMesh(head, qGemGeo, mat(gemCol, { roughness: 0.2, metalness: 0.3, emissive: gemCol === 0xb02a35 ? 0x5e1116 : 0x123b5a, emissiveIntensity: 0.3 }), [Math.sin(a) * 0.152, 0.185, Math.cos(a) * 0.157 - 0.005], [0, 0, 0], [1, 1, 0.55]);
        }
      }
      break;
    }
    case 'k': {
      // Royal crown and a crimson/black cape.
      addHelmetDome(head, pal, { radius: 0.168, y: 0.05, color: mat(0x3a3530, { roughness: 0.85, metalness: 0.1 }), band: false });
      addMesh(head, cachedGeo('crownBand', () => new THREE.CylinderGeometry(0.135, 0.148, 0.085, 20, 1, true)), trim, [0, 0.165, -0.005], [0, 0, 0], [1, 1, 1.04]);
      addMesh(head, cachedGeo('crownBandInner', () => new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20)), armorDark, [0, 0.13, -0.005], [0, 0, 0], [1, 1, 1.04]);
      const pointGeo = cachedGeo('crownPoint', () => new THREE.ConeGeometry(0.036, 0.115, 4));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2;
        const r = 0.122;
        addMesh(head, pointGeo, trim, [Math.sin(a) * r, 0.24, Math.cos(a) * r - 0.005], [0, a + Math.PI / 4, 0]);
        addMesh(head, cachedGeo('crownGem', () => new THREE.SphereGeometry(0.022, 8, 8)), mat(i % 2 ? 0x9d2c34 : 0x2e6f9e, { roughness: 0.2, metalness: 0.25, emissive: i % 2 ? 0x5e1116 : 0x123b5a, emissiveIntensity: 0.35 }), [Math.sin(a) * 0.142, 0.17, Math.cos(a) * 0.148 - 0.005], [0, 0, 0], [1, 1, 0.55]);
      }
      break;
    }
    default:
      break;
  }

  return head;
}

// ---------------------------------------------------------------------------
// Horse mount for the knight
// ---------------------------------------------------------------------------

function buildHorse(model, pal, color) {
  const horse = new THREE.Group();
  model.add(horse);
  const coatColor = color === 'w' ? 0x7a4a2b : 0x5c3f2d;
  const coat = mat(coatColor, { roughness: 0.86 });
  const coatDark = mat(new THREE.Color(coatColor).multiplyScalar(0.72).getHex(), { roughness: 0.88 });
  const hair = mat(0x1b130f, { roughness: 0.92 });
  const hoof = mat(0x15110e, { roughness: 0.5, metalness: 0.1 });
  const armor = sideMaterial(pal, 'armor');
  const trim = sideMaterial(pal, 'trim');
  const accent = sideMaterial(pal, 'accent');
  const leather = sideMaterial(pal, 'leather');

  // Barrel, chest and rump
  addRounded(horse, 0.34, 0.34, 0.66, 0.13, coat, [0, 0.52, 0.01]);
  addMesh(horse, cachedGeo('horseChest', () => new THREE.SphereGeometry(0.19, 14, 10)), coat, [0, 0.52, 0.3], [0, 0, 0], [0.9, 0.95, 0.8]);
  addMesh(horse, cachedGeo('horseRump', () => new THREE.SphereGeometry(0.19, 14, 10)), coat, [0, 0.53, -0.29], [0, 0, 0], [0.92, 0.95, 0.8]);
  // Armored chest plate in the side color
  addRounded(horse, 0.28, 0.24, 0.055, 0.02, armor, [0, 0.52, 0.36], [0.12, 0, 0]);
  addRounded(horse, 0.2, 0.035, 0.02, 0.008, trim, [0, 0.61, 0.375], [0.12, 0, 0]);
  addMesh(horse, cachedGeo('horseBridleGem', () => new THREE.SphereGeometry(0.026, 8, 8)), accent, [0, 0.64, 0.36], [0, 0, 0], [1, 1, 0.6]);
  // Saddle cloth and saddle
  addRounded(horse, 0.375, 0.045, 0.44, 0.018, accent, [0, 0.69, 0.0]);
  addRounded(horse, 0.395, 0.025, 0.07, 0.01, trim, [0, 0.668, 0.19]);
  addRounded(horse, 0.395, 0.025, 0.07, 0.01, trim, [0, 0.668, -0.19]);
  addRounded(horse, 0.24, 0.09, 0.3, 0.035, leather, [0, 0.735, 0.0]);
  addRounded(horse, 0.06, 0.12, 0.26, 0.02, leather, [0, 0.79, -0.1], [0.25, 0, 0]);
  // Neck and head
  addLimb(horse, [0, 0.62, 0.26], [0, 1.0, 0.45], 0.105, coat, 10);
  const hHead = new THREE.Group();
  hHead.position.set(0, 1.02, 0.47);
  hHead.rotation.x = 0.55;
  horse.add(hHead);
  addRounded(hHead, 0.17, 0.2, 0.3, 0.065, coat, [0, 0.0, 0.08]);
  addRounded(hHead, 0.125, 0.13, 0.17, 0.045, coatDark, [0, -0.045, 0.22]);
  addRounded(hHead, 0.14, 0.035, 0.05, 0.012, trim, [0, -0.01, 0.235], [0.1, 0, 0]);
  for (const s of [-1, 1]) {
    addMesh(hHead, cachedGeo('horseEar', () => new THREE.ConeGeometry(0.036, 0.11, 6)), coatDark, [s * 0.065, 0.14, -0.02], [0.1, 0, s * -0.15]);
    addMesh(hHead, cachedGeo('horseEye', () => new THREE.SphereGeometry(0.022, 8, 8)), hair, [s * 0.085, 0.045, 0.09], [0, 0, 0], [0.6, 1, 1]);
    addRounded(hHead, 0.02, 0.16, 0.02, 0.006, trim, [s * 0.088, 0.0, 0.1]);
  }
  // Mane along the neck
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    addMesh(horse, cachedGeo('horseMane', () => new THREE.SphereGeometry(0.065, 8, 8)), hair, [0, 0.7 + t * 0.36, 0.2 + t * 0.22], [0.5, 0, 0], [0.5, 1.15, 1.25]);
  }
  // Tail
  addLimb(horse, [0, 0.6, -0.34], [0, 0.24, -0.46], 0.05, hair, 8);
  addMesh(horse, cachedGeo('horseTailTuft', () => new THREE.SphereGeometry(0.07, 8, 8)), hair, [0, 0.19, -0.47], [0, 0, 0], [0.8, 1.5, 0.8]);
  // Four legs with hooves; pivot at the shoulder/hip so they can swing.
  const legs = [];
  const legDefs = [
    { x: -0.115, z: 0.24, phase: 0 },
    { x: 0.115, z: 0.24, phase: Math.PI },
    { x: -0.12, z: -0.23, phase: Math.PI },
    { x: 0.12, z: -0.23, phase: 0 },
  ];
  for (const d of legDefs) {
    const leg = new THREE.Group();
    leg.position.set(d.x, 0.46, d.z);
    leg.userData.phase = d.phase;
    horse.add(leg);
    addLimb(leg, [0, 0, 0], [0, -0.2, 0.015], 0.05, coat, 8);
    addMesh(leg, cachedGeo('horseKnee', () => new THREE.SphereGeometry(0.05, 8, 8)), coatDark, [0, -0.21, 0.02], [0, 0, 0], [1, 1, 1.05]);
    addLimb(leg, [0, -0.21, 0.02], [0, -0.405, 0.0], 0.036, coatDark, 8);
    addRounded(leg, 0.095, 0.07, 0.12, 0.02, hoof, [0, -0.425, 0.015]);
    legs.push(leg);
  }
  return { group: horse, legs };
}

// ---------------------------------------------------------------------------
// Full human-piece factory
// ---------------------------------------------------------------------------

export function createPiece(type, color, square, seed = 0) {
  const pal = PALETTES[color];
  const armor = sideMaterial(pal, 'armor');
  const armorDark = sideMaterial(pal, 'armorDark');
  const uniform = sideMaterial(pal, 'uniform');
  const uniformDark = sideMaterial(pal, 'uniformDark');
  const trousers = sideMaterial(pal, 'trousers');
  const boots = sideMaterial(pal, 'boots');
  const leather = sideMaterial(pal, 'leather');
  const trim = sideMaterial(pal, 'trim');
  const glove = sideMaterial(pal, 'glove');
  const accent = sideMaterial(pal, 'accent');

  const crownColor = CHARACTER_LOOKS[type] || CHARACTER_LOOKS.p;

  const root = new THREE.Group();
  root.name = `piece-${color}-${type}-${square}`;
  const model = new THREE.Group();
  root.add(model);

  const bulky = type === 'r';
  const mounted = type === 'n';
  const regal = type === 'k' || type === 'q';
  const torsoW = bulky ? 0.44 : regal ? 0.34 : 0.36;
  const shoulderX = bulky ? 0.305 : 0.255;

  // ---- Rig: waist pivot with legs and knees, upper body, head, arms ----
  const upper = new THREE.Group();
  upper.position.set(0, 0.54, 0);
  model.add(upper);
  const upperInner = new THREE.Group();
  upperInner.position.set(0, -0.54, 0);
  upper.add(upperInner);
  const rig = { legs: {}, upper, upperInner, waistBase: mounted ? 0.7 : 0.54, mounted, horseLegs: [] };
  if (mounted) {
    rig.horseLegs = buildHorse(model, pal, color).legs;
  }

  // Hips
  addRounded(upperInner, torsoW, 0.16, 0.235, 0.06, trousers, [0, 0.52, 0]);
  // Legs: the hip joint swings the thigh and the knee joint bends the shin and boot.
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * (mounted ? 0.2 : 0.102), mounted ? 0.03 : 0, 0);
    if (mounted) leg.rotation.z = s * 0.5;
    upper.add(leg);
    addLimb(leg, [0, 0, 0], [s * 0.016, -0.23, 0.012], bulky ? 0.092 : 0.073, trousers);
    const knee = new THREE.Group();
    knee.position.set(s * 0.016, -0.23, 0.012);
    if (mounted) knee.rotation.x = 1.15;
    leg.add(knee);
    addLimb(knee, [0, 0, 0], [s * 0.004, -0.195, -0.012], bulky ? 0.08 : 0.064, uniformDark);
    addRounded(knee, 0.155, 0.135, 0.27, 0.05, boots, [s * 0.004, -0.24, 0.03]);
    addRounded(knee, 0.148, 0.055, 0.12, 0.025, leather, [s * 0.004, -0.175, -0.017]);
    addRounded(knee, 0.16, 0.035, 0.285, 0.016, bootSole(pal), [s * 0.004, -0.292, 0.033]);
    if (s < 0) {
      rig.legL = leg;
      rig.kneeL = knee;
    } else {
      rig.legR = leg;
      rig.kneeR = knee;
    }
  }

  // ---- Robe for bishop ----
  if (type === 'b') {
    const robeGeo = cachedGeo('robe', () => new THREE.CylinderGeometry(0.2, 0.295, 0.54, 18, 1, true));
    const robeMat = new THREE.MeshStandardMaterial({
      color: color === 'w' ? 0x2f4158 : 0x2a1719,
      roughness: 0.95,
      side: THREE.DoubleSide,
    });
    const robe = addMesh(upperInner, robeGeo, robeMat, [0, 0.3, 0], [0, 0, 0], [1, 1, 0.72]);
    robe.receiveShadow = true;
    addMesh(upperInner, cachedGeo('robeHem', () => new THREE.TorusGeometry(0.292, 0.015, 6, 24)), trim, [0, 0.032, 0], [Math.PI / 2, 0, 0], [1, 0.72, 1]);
    // Stole down the front
    addRounded(upperInner, 0.085, 0.5, 0.025, 0.01, trim, [0.075, 0.31, 0.185], [0.09, 0, 0]);
    addRounded(upperInner, 0.085, 0.5, 0.025, 0.01, trim, [-0.075, 0.31, 0.185], [0.09, 0, 0]);
  }

  // ---- Bishop's tall cross staff ----
  if (type === 'b') {
    const staffWood = mat(0x4a2f1b, { roughness: 0.8 });
    const staffX = -0.34;
    const staffZ = 0.11;
    addMesh(upperInner, cachedGeo('staffShaft', () => new THREE.CylinderGeometry(0.024, 0.028, 1.5, 10)), staffWood, [staffX, 0.78, staffZ]);
    addMesh(upperInner, cachedGeo('staffRing', () => new THREE.CylinderGeometry(0.036, 0.036, 0.045, 10)), trim, [staffX, 0.68, staffZ]);
    addMesh(upperInner, cachedGeo('staffRing2', () => new THREE.CylinderGeometry(0.036, 0.036, 0.045, 10)), trim, [staffX, 1.06, staffZ]);
    addMesh(upperInner, cachedGeo('staffOrb', () => new THREE.SphereGeometry(0.062, 12, 10)), trim, [staffX, 1.54, staffZ]);
    addRounded(upperInner, 0.06, 0.34, 0.06, 0.012, trim, [staffX, 1.72, staffZ]);
    addRounded(upperInner, 0.26, 0.06, 0.06, 0.012, trim, [staffX, 1.77, staffZ]);
    addMesh(upperInner, cachedGeo('staffFoot', () => new THREE.SphereGeometry(0.04, 8, 8)), trim, [staffX, 0.045, staffZ]);
  }

  // ---- Knight's tabard ----
  if (type === 'n') {
    addRounded(upperInner, 0.2, 0.44, 0.03, 0.012, accent, [0, 0.5, 0.132], [0.06, 0, 0]);
    addRounded(upperInner, 0.052, 0.44, 0.036, 0.01, trim, [0, 0.5, 0.138], [0.06, 0, 0]);
  }

  // ---- Queen's royal gown ----
  if (type === 'q') {
    const gownMat = new THREE.MeshStandardMaterial({
      color: color === 'w' ? 0x35506e : 0x5e1c24,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const gownGeo = cachedGeo('queenGown', () => new THREE.CylinderGeometry(0.2, 0.4, 0.56, 22, 1, true));
    addMesh(upperInner, gownGeo, gownMat, [0, 0.3, 0], [0, 0, 0], [1, 1, 0.82]);
    addMesh(upperInner, cachedGeo('gownHem', () => new THREE.TorusGeometry(0.398, 0.022, 8, 28)), trim, [0, 0.024, 0], [Math.PI / 2, 0, 0], [1, 0.82, 1]);
    addMesh(upperInner, cachedGeo('gownWaist', () => new THREE.TorusGeometry(0.205, 0.02, 8, 22)), trim, [0, 0.575, 0], [Math.PI / 2, 0, 0], [1, 0.82, 1]);
    // Small jewelled brooch at the waist
    addMesh(upperInner, cachedGeo('gownBrooch', () => new THREE.SphereGeometry(0.032, 10, 8)), accent, [0, 0.595, 0.172], [0, 0, 0], [1, 1, 0.6]);
  }

  // ---- King's cape ----
  if (type === 'k') {
    const capeMat = new THREE.MeshStandardMaterial({
      color: color === 'w' ? 0x7c2028 : 0x1b1a1e,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    // Curved cape from shoulders to the floor.
    const capeGeo = cachedGeo('cape', () => {
      const g = new THREE.PlaneGeometry(0.66, 1.02, 10, 12);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const bend = Math.pow(Math.abs(x) / 0.33, 2) * 0.14;
        const flare = (0.5 - y / 1.02) * 0.22;
        pos.setZ(i, -bend - flare * 0.45);
        pos.setX(i, x * (1 + (0.5 - y / 1.02) * 0.28));
      }
      g.computeVertexNormals();
      return g;
    });
    addMesh(upperInner, capeGeo, capeMat, [0, 0.63, -0.135], [0.1, 0, 0]);
    addRounded(upperInner, 0.56, 0.075, 0.11, 0.03, mat(color === 'w' ? 0xd9d0bb : 0x3c3330, { roughness: 0.85 }), [0, 1.0, -0.11], [0.08, 0, 0]);
    addRounded(upperInner, 0.59, 0.035, 0.07, 0.014, trim, [0, 0.135, -0.19], [0.02, 0, 0]);
  }

  // ---- Torso ----
  const torsoGeo = cachedGeo('torsoBase', () => new THREE.CylinderGeometry(0.205, 0.175, 0.37, 16));
  addMesh(upperInner, torsoGeo, uniform, [0, 0.755, 0], [0, 0, 0], [bulky ? 1.04 : 0.92, 1, bulky ? 0.74 : 0.68]);
  // Chest armor / plate carrier
  addRounded(upperInner, torsoW, 0.3, 0.245, 0.065, armor, [0, 0.78, 0.008], [0.025, 0, 0]);
  addRounded(upperInner, torsoW - 0.055, 0.14, 0.035, 0.018, armorDark, [0, 0.8, 0.132], [0.02, 0, 0]);
  // Rank badge / medal
  if (type !== 'p') {
    addMesh(upperInner, cachedGeo('medal', () => new THREE.CylinderGeometry(0.034, 0.034, 0.018, 12)), trim, [0.095, 0.83, 0.154], [Math.PI / 2, 0, 0]);
    addMesh(upperInner, cachedGeo('medalGem', () => new THREE.SphereGeometry(0.018, 8, 8)), accent, [0.095, 0.83, 0.166], [0, 0, 0], [1, 1, 0.5]);
  }
  // Belt and pouches
  addRounded(upperInner, torsoW + 0.02, 0.06, 0.26, 0.02, leather, [0, 0.605, 0.005]);
  addRounded(upperInner, 0.07, 0.065, 0.025, 0.007, trim, [0, 0.605, 0.14]);
  for (const x of [-0.13, 0.13]) {
    addRounded(upperInner, 0.09, 0.1, 0.07, 0.02, leather, [x, 0.57, 0.125], [0.05, 0, 0], [1, 1, 0.8]);
  }
  if (bulky) {
    // Ammo bandolier
    for (let i = 0; i < 5; i++) {
      addMesh(upperInner, cachedGeo('ammoRound', () => new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6)), trim, [-0.12 + i * 0.06, 0.875 - i * 0.035, 0.148], [0.15, 0, 0.72]);
    }
  }
  // Collar
  addMesh(upperInner, cachedGeo('collar', () => new THREE.CylinderGeometry(0.105, 0.125, 0.065, 14, 1, true)), armorDark, [0, 0.935, 0], [0, 0, 0], [1, 1, 0.8]);
  // Pawn's field pack
  if (type === 'p') {
    addRounded(upperInner, 0.24, 0.27, 0.13, 0.045, leather, [0, 0.78, -0.18]);
    addRounded(upperInner, 0.2, 0.07, 0.05, 0.018, trim, [0, 0.86, -0.235]);
    addRounded(upperInner, 0.14, 0.1, 0.04, 0.015, uniformDark, [0, 0.74, -0.248]);
  }

  // Shoulder pads
  for (const s of [-1, 1]) {
    const padSize = bulky ? 0.155 : type === 'k' ? 0.105 : type === 'p' ? 0.076 : 0.092;
    addMesh(
      upperInner,
      cachedGeo(`pauldron-${padSize}`, () => new THREE.SphereGeometry(padSize, 14, 10)),
      type === 'p' ? uniform : armor,
      [s * (shoulderX - 0.005), 0.895, 0.005],
      [0, 0, s * -0.2],
      [1.08, 0.66, 1.0],
    );
    if (bulky) {
      addRounded(upperInner, 0.07, 0.045, 0.2, 0.018, armorDark, [s * (shoulderX + 0.035), 0.895, 0], [0, 0, s * -0.18]);
    }
  }

  // ---- Head ----
  const head = buildHead(pal, type, crownColor);
  upperInner.add(head);

  // ---- Signature weapon and arms, pivoted at the shoulder line ----
  const arms = new THREE.Group();
  arms.position.set(0, 0.875, 0);
  upperInner.add(arms);
  const armsInner = new THREE.Group();
  armsInner.position.set(0, -0.875, 0);
  arms.add(armsInner);
  const wdef = WEAPON_DEFS[type] || WEAPON_DEFS.p;
  const wScale = BOARD_WEAPON_SCALE[type] || 0.78;
  const weapon = buildWeaponModel(type, pal);
  weapon.position.set(wdef.boardPose.pos[0], wdef.boardPose.pos[1], wdef.boardPose.pos[2]);
  weapon.rotation.set(wdef.boardPose.rot[0], wdef.boardPose.rot[1], wdef.boardPose.rot[2]);
  weapon.scale.setScalar(wScale);
  armsInner.add(weapon);
  arms.updateMatrixWorld(true);
  const weaponSpace = new THREE.Matrix4().compose(
    weapon.position,
    new THREE.Quaternion().setFromEuler(weapon.rotation),
    new THREE.Vector3(wScale, wScale, wScale),
  );
  const gripHand = wdef.anchors.grip.clone().applyMatrix4(weaponSpace);
  const supportHand = wdef.anchors.support.clone().applyMatrix4(weaponSpace);

  const rShoulder = [shoulderX - 0.015, 0.875, 0.0];
  const rHand = [gripHand.x + 0.02, gripHand.y + 0.01, gripHand.z];
  const rElbow = [
    (rShoulder[0] + rHand[0]) * 0.5 + 0.07,
    (rShoulder[1] + rHand[1]) * 0.5 - 0.07,
    (rShoulder[2] + rHand[2]) * 0.5 - 0.05,
  ];
  addLimb(armsInner, rShoulder, rElbow, bulky ? 0.088 : 0.064, uniform);
  addLimb(armsInner, rElbow, rHand, bulky ? 0.075 : 0.055, uniformDark);
  addMesh(armsInner, cachedGeo('hand', () => new THREE.SphereGeometry(0.062, 10, 8)), glove, rHand, [0, 0, 0], [1, 1, 1]);

  const lShoulder = [-shoulderX + 0.015, 0.875, 0.0];
  const lHand = type === 'b' ? [-0.34, 0.885, 0.11] : [supportHand.x, supportHand.y + 0.004, supportHand.z];
  const lElbow = [
    (lShoulder[0] + lHand[0]) * 0.5 - 0.07,
    (lShoulder[1] + lHand[1]) * 0.5 - 0.07,
    (lShoulder[2] + lHand[2]) * 0.5 - 0.05,
  ];
  addLimb(armsInner, lShoulder, lElbow, bulky ? 0.088 : 0.064, uniform);
  addLimb(armsInner, lElbow, lHand, bulky ? 0.075 : 0.055, uniformDark);
  addMesh(armsInner, cachedGeo('hand', () => new THREE.SphereGeometry(0.062, 10, 8)), glove, lHand, [0, 0, 0], [1.04, 0.9, 1.15]);

  // Elbow pads for armored troops
  if (bulky || type === 'k') {
    for (const p of [rElbow, lElbow]) {
      addMesh(armsInner, cachedGeo('elbowPad', () => new THREE.SphereGeometry(0.07, 10, 8)), armorDark, [p[0], p[1] + 0.005, p[2] + 0.025], [0, 0, 0], [1, 0.9, 0.75]);
    }
  }

  // Sash for queen and king
  if (type === 'q' || type === 'k') {
    addRounded(upperInner, 0.075, 0.46, 0.03, 0.012, trim, [0.015, 0.76, 0.139], [0.02, 0, 0.62]);
  }

  rig.model = model;
  rig.arms = arms;
  rig.armsInner = armsInner;
  rig.head = head;
  rig.weapon = weapon;

  // ---- Invisible generous hitbox used only during FPS hunts ----
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitbox.material = hitboxMaterial;
  hitbox.name = 'fpsHitbox';
  hitbox.userData.onlyFps = true;
  if (mounted) {
    hitbox.position.set(0, 0.8, 0.12);
    hitbox.scale.set(1.0, 1.5, 1.5);
  } else {
    hitbox.position.set(0, 0.78, 0.08);
    hitbox.scale.set(0.88, 1.35, 0.82);
  }
  model.add(hitbox);

  // ---- Placement & orientation ----
  const scale = PIECE_SCALES[type];
  model.scale.setScalar(scale);
  const { x, z } = squareToWorld(square);
  root.position.set(x, TILE_TOP, z);
  root.rotation.y = color === 'w' ? Math.PI : 0;

  root.userData = {
    isPiece: true,
    pieceType: type,
    pieceColor: color,
    square,
    model,
    rig,
    scale,
    seed,
    baseRotY: root.rotation.y,
    name: `${color === 'w' ? 'Ivory' : 'Crimson'} ${PIECE_NAMES[type]}`,
    baseY: TILE_TOP,
  };
  initRigAnim(root);

  return root;
}

function bootSole(pal) {
  return mat(0x0f0d0c, { roughness: 0.9 });
}

// Small idle animation seed helper for spawn order.
export function pieceSeed(square) {
  let n = 0;
  for (const ch of square) n += ch.charCodeAt(0);
  return n;
}
