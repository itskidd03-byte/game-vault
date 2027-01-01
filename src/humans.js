// Real rigged human characters (GLB, CC BY 4.0 by vinish.dev) for the hub, dealers,
// living crowd, table opponents and the player. Models are bundled in public/models/people.
// Each clone keeps the full human mesh, textures, skeleton and Idle / Walk / Run clips.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...opts });

const MODEL_FILES = {
  businessMan: 'business-man.glb',
  businessWoman: 'business-woman.glb',
  casualMan: 'casual-man.glb',
  casualWoman: 'casual-woman.glb',
  worker: 'construction-worker.glb',
  doctor: 'doctor.glb',
  runner: 'runner-woman.glb',
  soldier: 'soldier.glb',
};

const templates = {};
let preloadPromise = null;

// Load every human model once. main.js awaits this before the hub or any game room is built.
export function preloadHumans() {
  if (preloadPromise) return preloadPromise;
  const loader = new GLTFLoader();
  preloadPromise = Promise.all(Object.entries(MODEL_FILES).map(async ([key, file]) => {
    try {
      const url = new URL(`models/people/${file}`, document.baseURI).href;
      const gltf = await loader.loadAsync(url);
      templates[key] = { scene: gltf.scene, animations: gltf.animations || [] };
    } catch (err) {
      console.warn(`Human model ${file} failed to load`, err);
    }
  }));
  return preloadPromise;
}

export function humanModelsReady() {
  return Object.keys(templates).length > 0;
}

function pickTemplate(opts) {
  const wantsFemale = Boolean(opts.female);
  const role = String(opts.role || '').toLowerCase();
  const hat = opts.hat || 'none';
  if (opts.model && templates[opts.model]) return templates[opts.model];
  if (role.includes('cleaner')) return templates.worker;
  if (role.includes('medical')) return templates.doctor;
  if (role.includes('security')) return templates.soldier;
  if (hat === 'nurse') return templates.doctor;
  if (opts.apron && !wantsFemale) return templates.worker;
  if (role.includes('management') || role.includes('dealer') || role.includes('loan') || role.includes('vip') || role.includes('high roller')) {
    return (wantsFemale ? templates.businessWoman : templates.businessMan) || templates.casualMan;
  }
  if (wantsFemale || opts.dress) {
    const order = opts.dress ? ['businessWoman', 'casualWoman', 'runner'] : ['casualWoman', 'runner', 'businessWoman'];
    for (const k of order) if (templates[k]) return templates[k];
  }
  const order = hat === 'fedora' || opts.glasses ? ['businessMan', 'casualMan'] : ['casualMan', 'businessMan'];
  for (const k of order) if (templates[k]) return templates[k];
  return templates[Object.keys(templates)[0]] || null;
}

// Small geometry helpers for first-person arms, first-person legs, bandages and cosmetics.
const GEO = new Map();
function geo(key, make) {
  let g = GEO.get(key);
  if (!g) { g = make(); GEO.set(key, g); }
  return g;
}
function addMesh(parent, geometry, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function orb(parent, r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ws = 18, hs = 14) {
  return addMesh(parent, geo(`orb:${r}:${ws}:${hs}`, () => new THREE.SphereGeometry(r, ws, hs)), mat, x, y, z, 0, 0, 0, sx, sy, sz);
}
function capsule(parent, r, len, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, radial = 12, capSeg = 6) {
  return addMesh(parent, geo(`cap:${r}:${len}:${radial}:${capSeg}`, () => new THREE.CapsuleGeometry(r, len, capSeg, radial)), mat, x, y, z, rx, ry, rz, sx, sy, sz);
}
function cylinder(parent, rt, rb, h, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 16, open = false) {
  return addMesh(parent, geo(`cyl:${rt}:${rb}:${h}:${seg}:${open ? 1 : 0}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)), mat, x, y, z, rx, ry, rz);
}
function cone(parent, r, h, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 14) {
  return addMesh(parent, geo(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg)), mat, x, y, z, rx, ry, rz);
}
function ring(parent, R, tube, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, radial = 8, seg = 20) {
  return addMesh(parent, geo(`ring:${R}:${tube}:${radial}:${seg}`, () => new THREE.TorusGeometry(R, tube, radial, seg)), mat, x, y, z, rx, ry, rz, sx, sy, sz);
}

function tintMaterialList(list, color, strength) {
  if (!color || !list.length) return;
  const target = new THREE.Color(color);
  for (const m of list) {
    if (!m.color) continue;
    m.color.copy(m.userData.baseColor).lerp(target, strength);
    m.userData.baseHex = m.color.getHex();
    m.userData.baseColor.copy(m.color);
  }
}

function findBone(model, name) {
  let found = null;
  model.traverse((o) => {
    if (found) return;
    if (o.name === name || (o.isBone && o.name.toLowerCase() === name.toLowerCase())) found = o;
  });
  return found;
}

// A real human character. Returns the same animation handles the hub code already drives
// (head, torso, legs, arms, eyes, mouth, handL/R, mats, accessories), now backed by a
// skinned GLB with Idle / Walk / Run clips.
export function makeHuman(opts = {}) {
  const {
    skin = 0xc7906a, coat = 0x30241f, trousers = 0x1b1918, shirt = 0x2f2520,
    hair = 0x1a120e, accent = 0xd9a54c, accessories = false, female = false,
    scale = 1, firstPersonLegs = false,
  } = opts;
  const template = pickTemplate({ ...opts, female });
  if (!template) {
    console.warn('Human models are not loaded yet');
    const g = new THREE.Group();
    return {
      group: g, head: new THREE.Group(), torso: new THREE.Group(), legs: [new THREE.Group(), new THREE.Group()],
      eyes: [new THREE.Object3D(), new THREE.Object3D()], mouth: new THREE.Object3D(),
      arms: { l: { shoulder: new THREE.Group(), elbow: new THREE.Group(), hand: new THREE.Group() }, r: { shoulder: new THREE.Group(), elbow: new THREE.Group(), hand: new THREE.Group() } },
      handL: new THREE.Group(), handR: new THREE.Group(), mats: {}, accessories: {}, tick() {}, setFirstPerson() {}, isGLTF: true,
    };
  }
  const tpl = template;
  const g = new THREE.Group();
  const inner = skeletonClone(tpl.scene);
  inner.scale.setScalar(scale);
  g.add(inner);

  // Clone materials per character so clothes can be tinted and the blood tuxedo can recolour.
  const materialLists = { coat: [], pants: [], shirt: [], hair: [], skin: [], all: [] };
  inner.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.sharedAsset = true;
    const orig = o.material;
    const cloned = Array.isArray(orig) ? orig.map((m) => m.clone()) : orig.clone();
    o.material = cloned;
    const list = Array.isArray(cloned) ? cloned : [cloned];
    for (const m of list) {
      const baseColor = m.color ? m.color.clone() : new THREE.Color(1, 1, 1);
      m.userData.baseColor = baseColor;
      m.userData.baseHex = baseColor.getHex();
      materialLists.all.push(m);
      const n = (m.name || '').toLowerCase();
      if (/(suit_|tee_|knit_|jacket|blouse|sweater|hoodie|camo|olive|hivis|coat_|scrub|polo|dress)/.test(n)) materialLists.coat.push(m);
      if (/(denim|cargo|tights|leggings|pants|trouser|shorts)/.test(n)) materialLists.pants.push(m);
      if (/(shirt_|tie_|tee_|knit_|scrub)/.test(n)) materialLists.shirt.push(m);
      if (/hair/.test(n)) materialLists.hair.push(m);
      if (/skin|face/.test(n)) materialLists.skin.push(m);
    }
  });
  if (!materialLists.coat.length) materialLists.coat = materialLists.all.slice(0, 1);
  if (!materialLists.pants.length) materialLists.pants = materialLists.all.slice(0, 1);
  // Preserve the original outfit colour, then blend a restrained casino tint from the NPC palette.
  tintMaterialList(materialLists.coat, coat, 0.32);
  tintMaterialList(materialLists.pants, trousers, 0.28);
  tintMaterialList(materialLists.hair, hair, 0.35);
  const mats = {
    coat: materialLists.coat[0] || materialLists.all[0],
    pants: materialLists.pants[0] || materialLists.all[0],
    shirt: materialLists.shirt[0] || materialLists.coat[0] || materialLists.all[0],
    skin: materialLists.skin[0] || materialLists.all[0],
    hair: materialLists.hair[0] || null,
    accent: std(accent, { roughness: 0.3, metalness: 0.72 }),
    all: materialLists.all,
  };

  // Skeleton bones.
  const upperArmL = findBone(inner, 'UpperArm_L');
  const lowerArmL = findBone(inner, 'LowerArm_L');
  const handBoneL = findBone(inner, 'Hand_L');
  const upperArmR = findBone(inner, 'UpperArm_R');
  const lowerArmR = findBone(inner, 'LowerArm_R');
  const handBoneR = findBone(inner, 'Hand_R');
  const upperLegL = findBone(inner, 'UpperLeg_L');
  const upperLegR = findBone(inner, 'UpperLeg_R');
  const lowerLegL = findBone(inner, 'LowerLeg_L');
  const lowerLegR = findBone(inner, 'LowerLeg_R');
  const spineBone = findBone(inner, 'Spine') || findBone(inner, 'Chest');
  const chestBone = findBone(inner, 'Chest') || spineBone;
  const headBone = findBone(inner, 'Head');
  const armL = { shoulder: upperArmL || new THREE.Group(), elbow: lowerArmL || new THREE.Group(), hand: handBoneL || new THREE.Group(), side: -1 };
  const armR = { shoulder: upperArmR || new THREE.Group(), elbow: lowerArmR || new THREE.Group(), hand: handBoneR || new THREE.Group(), side: 1 };

  // Animation proxies keep the old hub code working: code nudges these handles, tick() blends them over the clips.
  const head = new THREE.Group();
  head.position.set(0, 1.77, 0);
  const torso = new THREE.Group();
  torso.position.set(0, 1.02, 0);
  const eyes = [new THREE.Object3D(), new THREE.Object3D()];
  const mouth = new THREE.Object3D();
  const legs = [upperLegL || new THREE.Group(), upperLegR || new THREE.Group()];

  // Clips.
  const mixer = new THREE.AnimationMixer(inner);
  const actions = {};
  for (const clip of tpl.animations) {
    const key = /walk/i.test(clip.name) ? 'Walk' : /run/i.test(clip.name) ? 'Run' : /idle/i.test(clip.name) ? 'Idle' : clip.name;
    if (!actions[key]) actions[key] = mixer.clipAction(clip);
  }
  const idleOffset = Math.random() * 2.2;
  let currentName = '';
  let currentAction = null;
  function play(name, fade = 0.2) {
    if (name === currentName) return;
    const next = actions[name] || actions.Idle;
    if (!next && !currentAction) {
      // Only Idle exists in unexpected files.
      if (actions[Object.keys(actions)[0]]) return play(Object.keys(actions)[0], fade);
      return;
    }
    if (next) {
      next.enabled = true;
      next.paused = false;
      next.setEffectiveWeight(1);
      next.setEffectiveTimeScale(1);
      next.reset();
      if (name === 'Idle') next.time = idleOffset % Math.max(0.1, next.getClip().duration);
      next.fadeIn(fade).play();
    }
    if (currentAction && currentAction !== next) currentAction.fadeOut(fade);
    currentAction = next || currentAction;
    currentName = name;
  }
  play('Idle', 0);
  mixer.update(0);

  // First-person legs: the full body hides in first person; only these trouser legs and shoes show.
  let fpLegs = null;
  if (firstPersonLegs) {
    fpLegs = new THREE.Group();
    fpLegs.visible = false;
    g.add(fpLegs);
    const pantsM = std(trousers, { roughness: 0.86 });
    const shoeM = std(0x15100d, { roughness: 0.42, metalness: 0.1 });
    for (const side of [-1, 1]) {
      capsule(fpLegs, 0.08, 0.275, pantsM, side * 0.1, 0.685, 0, 0, 0, 0, 1, 1, 0.94, 14, 6);
      orb(fpLegs, 0.067, pantsM, side * 0.1, 0.47, 0.006, 1, 0.95, 1.02, 14, 10);
      capsule(fpLegs, 0.058, 0.265, pantsM, side * 0.1, 0.265, 0, 0, 0, 0, 1, 1, 0.95, 14, 6);
      orb(fpLegs, 0.095, shoeM, side * 0.1, 0.05, 0.055, 0.82, 0.5, 1.7, 16, 10);
    }
  }
  function setFirstPerson(on) {
    inner.visible = !on;
    if (fpLegs) fpLegs.visible = Boolean(on);
  }

  // Always-built accessories (hidden until the save says otherwise).
  const acc = {};
  if (accessories) {
    const accentM = mats.accent;
    const bandM = std(0xe4dccb, { roughness: 0.9 });
    const bloodM = std(0x5e0c10, { roughness: 0.45 });
    if (headBone) {
      const crown = new THREE.Group();
      crown.position.set(0, 0.196, 0);
      headBone.add(crown);
      ring(crown, 0.072, 0.013, accentM, 0, 0.005, 0, Math.PI / 2, 0, 0, 1, 1, 1, 8, 22);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        cone(crown, 0.017, 0.06, accentM, Math.sin(a) * 0.067, 0.038, Math.cos(a) * 0.067, 0, 0, 0, 10);
        orb(crown, 0.012, std(0xc0202e, { roughness: 0.3 }), Math.sin(a) * 0.067, 0.043, Math.cos(a) * 0.075, 1, 1, 1, 8, 6);
      }
      crown.visible = false;
      acc.crown = crown;
      const bandHead = ring(headBone, 0.108, 0.018, bandM, 0, 0.08, 0.004, Math.PI / 2, 0, 0, 1.0, 1.0, 1.02, 8, 22);
      bandHead.visible = false;
      acc.headBand = bandHead;
      const b3 = orb(headBone, 0.027, bloodM, 0.045, 0.055, 0.084, 1, 1.0, 0.25, 12, 8);
      b3.visible = false;
      acc.bloodHead = b3;
    }
    if (lowerArmL) {
      const bandL = cylinder(lowerArmL, 0.064, 0.066, 0.085, bandM, 0, -0.13, 0, 0, 0, 0, 14);
      bandL.visible = false;
      acc.armBand = bandL;
      const cuffL = ring(lowerArmL, 0.046, 0.011, accentM, 0, -0.165, 0, Math.PI / 2, 0, 0, 1, 1, 0.95, 8, 18);
      cuffL.visible = false;
      acc.cuffL = cuffL;
    }
    if (lowerArmR) {
      const cuffR = ring(lowerArmR, 0.046, 0.011, accentM, 0, -0.165, 0, Math.PI / 2, 0, 0, 1, 1, 0.95, 8, 18);
      cuffR.visible = false;
      acc.cuffR = cuffR;
    }
    if (handBoneL) {
      const bandHand = orb(handBoneL, 0.05, bandM, 0, -0.045, 0.006, 1.08, 0.8, 0.9, 14, 10);
      bandHand.visible = false;
      acc.handBand = bandHand;
    }
    if (handBoneR) {
      const brass = orb(handBoneR, 0.09, accentM, 0, -0.065, 0.022, 0.52, 0.34, 0.5, 14, 8);
      brass.visible = false;
      handBoneR.userData.brassBand = brass;
      acc.brass = brass;
    }
    if (lowerLegR) {
      const bandLeg = cylinder(lowerLegR, 0.074, 0.078, 0.12, bandM, 0, -0.19, 0, 0, 0, 0, 14);
      bandLeg.visible = false;
      acc.legBand = bandLeg;
    }
    if (chestBone) {
      const b1 = orb(chestBone, 0.058, bloodM, -0.065, 0.085, 0.105, 1, 0.9, 0.3, 14, 8);
      const b2 = orb(spineBone, 0.04, bloodM, 0.07, 0.07, 0.1, 1, 1.15, 0.3, 12, 8);
      b1.visible = false;
      b2.visible = false;
      acc.blood = [b1, b2];
      if (acc.bloodHead) acc.blood.push(acc.bloodHead);
    } else {
      acc.blood = acc.bloodHead ? [acc.bloodHead] : [];
    }
  }

  // Blend external gesture requests over the running clip.
  function tick(dt, st = {}) {
    const safeDt = Math.min(0.08, Math.max(0, dt || 0));
    const moving = Boolean(st.moving);
    const run = Boolean(st.running);
    const speed = st.speed ?? (moving ? (run ? 3.2 : 1.35) : 0);
    let target = st.clip || 'Idle';
    if (!st.clip && moving) target = (run || speed > 2.35) ? 'Run' : 'Walk';
    play(target, 0.18);
    if (currentAction) {
      if (target === 'Walk') currentAction.setEffectiveTimeScale(Math.max(0.55, Math.min(1.7, speed / 1.35)));
      else if (target === 'Run') currentAction.setEffectiveTimeScale(Math.max(0.6, Math.min(1.6, speed / 3.2)));
      else currentAction.setEffectiveTimeScale(1);
    }
    mixer.update(safeDt);
    // Torso lean and vertical bob requested by the hub code.
    const bob = Math.max(-0.04, Math.min(0.05, (torso.position.y - 1.02) || 0));
    inner.position.y = bob;
    if (spineBone) spineBone.rotation.x += torso.rotation.x * 0.65;
    // Head look offsets (applied after the clip overwrites the bone each frame).
    if (headBone) {
      headBone.rotation.y += head.rotation.y;
      headBone.rotation.x += head.rotation.x;
    }
  }

  return {
    group: g, head, torso, legs, eyes, mouth,
    arms: { l: armL, r: armR },
    handL: handBoneL || armL.hand, handR: handBoneR || armR.hand,
    mats, accessories: acc, tick, setFirstPerson, isGLTF: true,
    bones: { upperArmL, lowerArmL, handBoneL, upperArmR, lowerArmR, handBoneR, upperLegL, upperLegR, lowerLegL, lowerLegR, spineBone, chestBone, headBone },
  };
}

const REMOVAL = [4, 3, 2, 1, 0];

export function applyCharacterState(npc, save = {}) {
  const a = npc.accessories || {};
  const eq = save.vip?.equipped || 'none';
  const lost = Math.max(0, Math.min(5, Number(save.fingersLost) || 0));
  const gone = new Set(REMOVAL.slice(0, lost));
  if (a.crown) a.crown.visible = eq === 'crown';
  const cuffsOn = eq === 'gold-cuffs';
  if (a.cuffL) a.cuffL.visible = cuffsOn;
  if (a.cuffR) a.cuffR.visible = cuffsOn;
  if (a.cuffs) a.cuffs.forEach((m) => { m.visible = cuffsOn; });
  if (npc.handL?.userData?.brassBand) npc.handL.userData.brassBand.visible = eq === 'brass-knuckles';
  if (npc.handR?.userData?.brassBand) npc.handR.userData.brassBand.visible = eq === 'brass-knuckles';
  for (const hand of [npc.handL, npc.handR]) {
    if (!hand?.userData?.fingers) continue;
    const isLeft = hand === npc.handL;
    hand.userData.fingers.forEach((f, i) => {
      const missing = isLeft && gone.has(REMOVAL[i] ?? -1);
      f.visible = !missing;
      const st = hand.userData.stumps?.[i];
      if (st) st.visible = missing;
    });
  }
  const inj = save.injuries || {};
  if (a.armBand) a.armBand.visible = (inj.arm || 0) > 0;
  if (a.handBand) a.handBand.visible = (inj.hand || 0) > 0 || lost > 0;
  if (a.legBand) a.legBand.visible = (inj.leg || 0) > 0;
  if (a.headBand) a.headBand.visible = (inj.head || 0) > 0;
  const hurt = (inj.hand || 0) + (inj.arm || 0) + (inj.leg || 0) + (inj.head || 0) + Math.max(0, (100 - (save.health ?? 100)) / 40);
  if (a.blood) a.blood.forEach((b, i) => { b.visible = hurt > i * 0.6; });
  // Blood-Red Tuxedo recolours the real suit material; otherwise restore the character's original outfit.
  const resetMat = (mat, tintHex) => {
    if (!mat?.color) return;
    mat.color.setHex(tintHex);
  };
  const base = (mat, fallback) => (mat?.userData?.baseHex ?? fallback);
  if (npc.mats?.coat) resetMat(npc.mats.coat, eq === 'blood-tux' ? 0x68101c : base(npc.mats.coat, 0xffffff));
  if (npc.mats?.pants) resetMat(npc.mats.pants, eq === 'blood-tux' ? 0x260d10 : base(npc.mats.pants, 0xffffff));
  if (npc.mats?.shirt) resetMat(npc.mats.shirt, eq === 'blood-tux' ? 0x3a1218 : base(npc.mats.shirt, 0xffffff));
}

// First-person arms mounted on the hub camera. Smooth sleeves, palms and capsule fingers.
export function buildViewArms(save = {}) {
  const g = new THREE.Group();
  const skinM = std(0xc4916d, { roughness: 0.56 });
  const skinWarmM = std(0x9c6a4c, { roughness: 0.62 });
  const sleeveM = std(0x2b2320, { roughness: 0.84 });
  const cuffM = std(0x16100e, { roughness: 0.6 });
  const bandM = std(0xe4dccb, { roughness: 0.9 });
  const accentM = std(0xd9a54c, { roughness: 0.28, metalness: 0.9 });
  const stumpM = std(0x7a0f12, { roughness: 0.55, emissive: 0x3a0303, emissiveIntensity: 0.5 });
  const arms = {};
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, -0.62, -1.1);
    arm.rotation.set(-0.05, side * 0.2, side * 0.1);
    g.add(arm);
    capsule(arm, 0.073, 0.35, sleeveM, 0, 0, 0.085, Math.PI / 2, 0, 0, 1, 0.94, 1, 18, 8);
    orb(arm, 0.082, sleeveM, 0, 0, 0.3, 1.0, 0.9, 0.9, 16, 12);
    ring(arm, 0.068, 0.019, cuffM, 0, 0, -0.175, 0, 0, 0, 1, 0.94, 1, 10, 22);
    const hand = new THREE.Group();
    hand.position.set(0, 0.015, -0.28);
    arm.add(hand);
    orb(hand, 0.046, skinM, 0, 0, 0.02, 1.0, 0.74, 0.88, 16, 10);
    orb(hand, 0.058, skinM, 0, 0, -0.035, 1.06, 0.62, 1.36, 20, 12);
    orb(hand, 0.03, skinM, side * -0.048, -0.006, -0.06, 0.9, 0.7, 1.4, 12, 8);
    const fingers = [];
    const stumps = [];
    const fx = [-0.055, -0.025, 0.005, 0.035, 0.06];
    const fl = [0.075, 0.105, 0.115, 0.105, 0.085];
    const thumbG = new THREE.Group();
    thumbG.position.set(side * -0.068, -0.004, -0.072);
    thumbG.rotation.y = side * 0.6;
    hand.add(thumbG);
    const thumb = capsule(thumbG, 0.016, 0.05, skinM, 0, 0, -0.035, Math.PI / 2, 0, 0, 1, 0.9, 1, 10, 5);
    fingers.push(thumb);
    for (let i = 1; i < 5; i++) {
      const r = 0.0125;
      const x = -fx[i] * side;
      const f = capsule(hand, r, fl[i] - r * 2, skinM, x, 0.002, -0.1 - fl[i] * 0.42, Math.PI / 2, 0, 0, 1, 0.9, 1, 10, 5);
      fingers.push(f);
    }
    for (let i = 1; i < 5; i++) orb(hand, 0.012, skinWarmM, -fx[i] * side, 0.016, -0.086, 1.0, 0.6, 0.8, 10, 6);
    const stump = orb(hand, 0.017, stumpM, side * -0.07, -0.004, -0.1, 1, 1, 0.7, 10, 8);
    stump.visible = false;
    stumps.push(stump);
    for (let i = 1; i < 5; i++) {
      const s = orb(hand, 0.015, stumpM, -fx[i] * side, 0.002, -0.105, 1, 1, 0.7, 10, 8);
      s.visible = false;
      stumps.push(s);
    }
    hand.userData.fingers = fingers;
    hand.userData.stumps = stumps;
    const bandage = orb(hand, 0.062, bandM, 0, 0.025, -0.07, 1.03, 0.36, 0.72, 16, 10);
    bandage.visible = false;
    const knuckles = orb(hand, 0.018, accentM, 0, 0.014, -0.116, 3.25, 0.8, 0.9, 14, 8);
    knuckles.visible = false;
    arms[side < 0 ? 'l' : 'r'] = { arm, hand, fingers, stumps, bandage, knuckles, baseY: -0.62, baseX: side * 0.36, side };
  }
  function refresh(s = save) {
    const lost = Math.max(0, Math.min(5, Number(s.fingersLost) || 0));
    const gone = new Set(REMOVAL.slice(0, lost));
    const inj = s.injuries || {};
    const eq = s.vip?.equipped || 'none';
    const left = arms.l;
    left.fingers.forEach((f, i) => {
      const missing = gone.has(REMOVAL[i] ?? -1);
      f.visible = !missing;
      left.stumps[i].visible = missing;
    });
    // Right hand keeps its fingers. One missing finger count is the left-hand table penalty.
    left.bandage.visible = (inj.hand || 0) > 0 || lost > 0;
    left.knuckles.visible = eq === 'brass-knuckles';
    sleeveM.color.setHex(eq === 'blood-tux' ? 0x68101c : 0x2b2320);
  }
  refresh(save || {});
  let reach = 0;
  function triggerReach() { reach = 1; }
  function update(dt, st = {}) {
    const t = st.t || 0;
    const bob = st.bob || 0;
    const moving = Boolean(st.moving);
    reach = Math.max(0, reach - dt * 1.6);
    const reachY = Math.sin(Math.min(1, reach) * Math.PI) * 0.18;
    const reachZ = Math.sin(Math.min(1, reach) * Math.PI) * 0.22;
    for (const side of ['l', 'r']) {
      const a = arms[side];
      const ph = side === 'l' ? 0 : Math.PI;
      a.arm.position.x = a.baseX + Math.sin(bob * 0.5 + ph) * (moving ? 0.018 : 0.004);
      a.arm.position.y = a.baseY + Math.abs(Math.sin(bob)) * (moving ? 0.022 : 0.005) - Math.sin(t * 1.4 + ph) * 0.004 + reachY;
      a.arm.position.z = -1.1 + (moving ? Math.sin(bob + ph) * 0.02 : 0) + reachZ;
      a.arm.rotation.x = -0.05 + (moving ? Math.sin(bob + ph) * 0.06 : 0) + reach * 0.4;
    }
  }
  return { group: g, refresh, update, triggerReach, arms };
}
