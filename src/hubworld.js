// Living casino objects: detailed low-poly humans, first-person arms, player body,
// actual 3D aftermath remnants, cleaners and the persistent history wall.
import * as THREE from 'three';
import { gamblerFor, getGambler } from './gamblers.js';
import { themeFor } from './roomthemes.js';
import { KIND_LABELS, historyEntries } from './world.js';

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

function addHand(parent, side, skinM, opts) {
  const hand = new THREE.Group();
  hand.position.set(0, -0.34, 0);
  parent.add(hand);
  boxMesh(hand, 0.115, 0.13, 0.075, skinM, 0, -0.015, 0.01);
  // Finger order in this array is [thumb, index, middle, ring, pinky].
  const fingers = [];
  const stumps = [];
  const specs = [
    { len: 0.075, x: side * -0.065, y: -0.055, z: 0.025, rz: side * 0.65 },
    { len: 0.095, x: -0.037, y: -0.085, z: 0.025, rz: 0 },
    { len: 0.105, x: -0.012, y: -0.09, z: 0.025, rz: 0 },
    { len: 0.095, x: 0.014, y: -0.085, z: 0.025, rz: 0 },
    { len: 0.078, x: 0.039, y: -0.07, z: 0.02, rz: 0 },
  ];
  const brass = opts?.brass ? std(0xd9a54c, { roughness: 0.28, metalness: 0.9 }) : null;
  for (const sp of specs) {
    const f = boxMesh(hand, 0.021, sp.len, 0.022, skinM, sp.x * -side, sp.y, sp.z, 0, 0, (sp.rz || 0) * -side);
    fingers.push(f);
    const stump = sphereMesh(hand, 0.014, std(0x7a0f12, { roughness: 0.55, emissive: 0x3a0303, emissiveIntensity: 0.5 }), sp.x * -side, sp.y + 0.028, sp.z, 1, 0.7, 1);
    stump.visible = false;
    stumps.push(stump);
  }
  if (brass) {
    const band = boxMesh(hand, 0.125, 0.032, 0.035, brass, 0, -0.015, 0.055);
    band.visible = false;
    hand.userData.brassBand = band;
  }
  hand.userData.fingers = fingers;
  hand.userData.stumps = stumps;
  return hand;
}

// Full low-poly human with face, hair, clothing, hands, fingers, shoes and optional accessories.
export function makeHuman(opts = {}) {
  const {
    skin = 0xc7906a, coat = 0x30241f, trousers = 0x1b1918, shirt = 0x2f2520,
    hair = 0x1a120e, accent = 0xd9a54c, hat = 'none', mask = false, glasses = false,
    dress = false, apron = false, scale = 1, accessories = false, female = false,
  } = opts;
  const g = new THREE.Group();
  const skinM = std(skin, { roughness: 0.72 });
  const coatM = std(coat, { roughness: 0.86 });
  const pantsM = std(trousers, { roughness: 0.9 });
  const shirtM = std(shirt, { roughness: 0.82 });
  const shoeM = std(0x14110f, { roughness: 0.55 });
  const darkM = std(0x120d0a);
  const hairM = std(hair, { roughness: 0.95 });
  const accentM = std(accent, { roughness: 0.32, metalness: 0.68 });
  const eyeWhiteM = std(0xf2ede2, { roughness: 0.4 });
  const pupilM = std(0x0c0a09, { roughness: 0.3 });
  const lipM = std(female ? 0x8a2a30 : 0x6f3a30, { roughness: 0.6 });

  // Legs. Each leg pivots at the hip so the walk cycle rotates the whole limb.
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0.9, 0);
    g.add(leg);
    boxMesh(leg, 0.155, 0.83, 0.18, pantsM, 0, -0.415, 0);
    boxMesh(leg, 0.175, 0.105, 0.3, shoeM, 0, -0.86, 0.055);
    // Folded trouser cuff and shoe shine.
    boxMesh(leg, 0.17, 0.045, 0.19, std(0x0f0d0c, { roughness: 0.6 }), 0, -0.81, 0);
    legs.push(leg);
  }
  // Hips / belt.
  boxMesh(g, 0.42, 0.16, 0.25, pantsM, 0, 0.95, 0);
  boxMesh(g, 0.44, 0.055, 0.27, std(0x17110d, { roughness: 0.45, metalness: 0.25 }), 0, 1.01, 0);
  boxMesh(g, 0.07, 0.055, 0.05, accentM, 0, 1.01, 0.14);

  // Torso (separate group so it can breathe and lean).
  const torso = new THREE.Group();
  torso.position.set(0, 1.02, 0);
  g.add(torso);
  if (dress) {
    boxMesh(torso, 0.4, 0.52, 0.24, coatM, 0, 0.25, 0);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.36, 0.62, 14, 1, false), coatM);
    skirt.position.y = -0.16;
    skirt.castShadow = true;
    torso.add(skirt);
  } else {
    boxMesh(torso, 0.45, 0.56, 0.25, coatM, 0, 0.29, 0);
    boxMesh(torso, 0.2, 0.46, 0.03, shirtM, 0, 0.35, 0.132);
    // Lapels.
    boxMesh(torso, 0.065, 0.32, 0.025, std(coat, { roughness: 0.75 }), -0.11, 0.38, 0.145, 0, 0, -0.22);
    boxMesh(torso, 0.065, 0.32, 0.025, std(coat, { roughness: 0.75 }), 0.11, 0.38, 0.145, 0, 0, 0.22);
    // Buttons.
    for (let i = 0; i < 3; i++) sphereMesh(torso, 0.017, accentM, 0.03, 0.18 - i * 0.11, 0.148, 1, 1, 0.6);
    // Shoulders.
    boxMesh(torso, 0.56, 0.11, 0.25, coatM, 0, 0.55, 0);
  }
  if (apron) {
    boxMesh(torso, 0.34, 0.52, 0.025, std(0xc9c2b2, { roughness: 0.9 }), 0, 0.18, 0.145);
    boxMesh(torso, 0.12, 0.06, 0.03, std(0x8a1f24, { roughness: 0.8 }), 0, 0.33, 0.16);
  }

  // Arms.
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.3, 0.5, 0);
    torso.add(shoulder);
    boxMesh(shoulder, 0.135, 0.34, 0.155, coatM, 0, -0.17, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    shoulder.add(elbow);
    boxMesh(elbow, 0.12, 0.31, 0.13, coatM, 0, -0.155, 0);
    // Shirt cuff.
    boxMesh(elbow, 0.128, 0.045, 0.138, shirtM, 0, -0.3, 0);
    const hand = addHand(elbow, side, skinM, { brass: accessories && side === 1 });
    // Default relaxed arm pose.
    shoulder.rotation.set(0.05, 0, side * 0.08);
    elbow.rotation.set(-0.28, 0, 0);
    return { shoulder, elbow, hand, baseShoulder: 0.05, baseElbow: -0.28, side };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Neck and head.
  cylMesh(g, 0.062, 0.075, 0.11, skinM, 0, 1.61, 0, 0, 0, 0, 10);
  const head = new THREE.Group();
  head.position.set(0, 1.77, 0);
  g.add(head);
  // Skull and jaw.
  sphereMesh(head, 0.15, skinM, 0, 0.01, 0, 0.9, 1.06, 0.94);
  boxMesh(head, 0.16, 0.09, 0.14, skinM, 0, -0.085, 0.015);
  // Ears.
  for (const s of [-1, 1]) sphereMesh(head, 0.035, skinM, s * 0.14, 0.0, 0, 0.55, 1, 0.8);
  // Nose.
  boxMesh(head, 0.032, 0.06, 0.055, skinM, 0, -0.012, 0.146, 0.28, 0, 0);
  // Cheeks.
  for (const s of [-1, 1]) sphereMesh(head, 0.045, std(skin, { roughness: 0.8 }), s * 0.075, -0.035, 0.11, 1, 0.7, 0.5);
  // Eyes.
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(s * 0.056, 0.035, 0.132);
    head.add(eye);
    sphereMesh(eye, 0.028, eyeWhiteM, 0, 0, 0, 1, 0.8, 0.55);
    sphereMesh(eye, 0.013, pupilM, 0, 0, 0.016, 1, 1, 0.5);
    eyes.push(eye);
    // Brow.
    boxMesh(head, 0.072, 0.014, 0.02, hairM, s * 0.058, 0.078, 0.134, 0, 0, s * (female ? 0.18 : -0.12));
  }
  // Mouth and lower lip.
  const mouth = boxMesh(head, 0.066, 0.014, 0.025, lipM, 0, -0.066, 0.133, 0, 0, 0);
  boxMesh(head, 0.046, 0.012, 0.02, lipM, 0, -0.082, 0.13, 0, 0, 0);

  // Hair / headwear.
  if (hat === 'fedora') {
    cylMesh(head, 0.23, 0.235, 0.035, hairM, 0, 0.115, 0, 0, 0, 0, 16);
    cylMesh(head, 0.135, 0.155, 0.17, hairM, 0, 0.2, 0, 0, 0, 0, 14);
    cylMesh(head, 0.16, 0.162, 0.04, accentM, 0, 0.15, 0, 0, 0, 0, 14);
  } else if (hat === 'cap') {
    cylMesh(head, 0.155, 0.165, 0.09, coatM, 0, 0.115, 0, 0, 0, 0, 14);
    boxMesh(head, 0.24, 0.025, 0.16, std(0x1b1512, { roughness: 0.8 }), 0, 0.075, 0.15);
  } else if (hat === 'hood') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), coatM);
    hood.position.set(0, 0.03, -0.025);
    hood.castShadow = true;
    head.add(hood);
  } else if (hat === 'nurse') {
    cylMesh(head, 0.158, 0.166, 0.08, std(0xe9ece8, { roughness: 0.85 }), 0, 0.115, 0, 0, 0, 0, 14);
    boxMesh(head, 0.055, 0.035, 0.02, std(0xc22b2b, { roughness: 0.6 }), 0, 0.13, 0.16);
    boxMesh(head, 0.03, 0.055, 0.02, std(0xc22b2b, { roughness: 0.6 }), 0, 0.13, 0.16);
  } else {
    // Sculpted hair cap and back.
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.158, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairM);
    top.position.set(0, 0.03, -0.018);
    top.castShadow = true;
    head.add(top);
    boxMesh(head, 0.27, 0.16, 0.1, hairM, 0, -0.015, -0.105);
    if (female) {
      boxMesh(head, 0.12, 0.34, 0.16, hairM, -0.15, -0.18, -0.06, 0, 0, -0.06);
      boxMesh(head, 0.12, 0.34, 0.16, hairM, 0.15, -0.18, -0.06, 0, 0, 0.06);
    }
  }
  if (mask) {
    const maskM = std(0xe8dfd2, { roughness: 0.35 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), maskM);
    m.position.set(0, 0.02, 0.01);
    head.add(m);
    // Painted grin.
    boxMesh(head, 0.1, 0.022, 0.025, std(0x7a1414, { roughness: 0.5 }), 0, -0.065, 0.148, 0, 0, 0);
    for (const s of [-1, 1]) boxMesh(head, 0.05, 0.018, 0.025, std(0x7a1414, { roughness: 0.5 }), s * 0.052, -0.05, 0.148, 0, 0, s * -0.45);
    for (const s of [-1, 1]) sphereMesh(head, 0.022, darkM, s * 0.056, 0.036, 0.152, 1, 1.25, 0.4);
  }
  if (glasses) {
    const frame = std(0x1a1c20, { roughness: 0.35, metalness: 0.6 });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 16), frame);
      ring.position.set(s * 0.056, 0.035, 0.157);
      head.add(ring);
      boxMesh(head, 0.012, 0.01, 0.08, frame, s * 0.12, 0.04, 0.08);
    }
    boxMesh(head, 0.045, 0.008, 0.01, frame, 0, 0.04, 0.158);
  }

  // Always-built accessories (hidden until the save says otherwise).
  const acc = {};
  if (accessories) {
    const crown = new THREE.Group();
    crown.position.set(0, 0.19, 0);
    head.add(crown);
    cylMesh(crown, 0.15, 0.16, 0.075, accentM, 0, 0, 0, 0, 0, 0, 12);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      boxMesh(crown, 0.05, 0.11, 0.03, accentM, Math.sin(a) * 0.13, 0.085, Math.cos(a) * 0.13);
      sphereMesh(crown, 0.02, std(0xc0202e, { roughness: 0.3 }), Math.sin(a) * 0.13, 0.09, Math.cos(a) * 0.15);
    }
    crown.visible = false;
    acc.crown = crown;
    // Bandages for hand, arm, leg, head injuries.
    const bandM = std(0xe4dccb, { roughness: 0.9 });
    const bandL = boxMesh(armL.elbow, 0.135, 0.09, 0.145, bandM, 0, -0.23, 0);
    bandL.visible = false;
    acc.armBand = bandL;
    const bandHand = boxMesh(armL.hand, 0.125, 0.085, 0.09, bandM, 0, -0.01, 0.015);
    bandHand.visible = false;
    acc.handBand = bandHand;
    const bandLeg = boxMesh(legs[1], 0.17, 0.13, 0.2, bandM, 0, -0.48, 0.01);
    bandLeg.visible = false;
    acc.legBand = bandLeg;
    const bandHead = boxMesh(head, 0.19, 0.06, 0.2, bandM, 0, 0.105, 0.0);
    bandHead.visible = false;
    acc.headBand = bandHead;
    // Worn blood marks on the coat and face.
    const bloodM = std(0x5e0c10, { roughness: 0.45 });
    const b1 = sphereMesh(torso, 0.07, bloodM, -0.1, 0.34, 0.135, 1, 0.8, 0.22);
    const b2 = sphereMesh(torso, 0.045, bloodM, 0.13, 0.18, 0.13, 1, 1.2, 0.2);
    const b3 = sphereMesh(head, 0.035, bloodM, 0.09, -0.03, 0.13, 1, 0.9, 0.25);
    [b1, b2, b3].forEach((b) => { b.visible = false; });
    acc.blood = [b1, b2, b3];
    // Gold cuffs.
    const cuffM = std(0xffdc55, { roughness: 0.25, metalness: 0.9 });
    const cl = boxMesh(armL.elbow, 0.132, 0.035, 0.142, cuffM, 0, -0.29, 0);
    const cr = boxMesh(armR.elbow, 0.132, 0.035, 0.142, cuffM, 0, -0.29, 0);
    cl.visible = false; cr.visible = false;
    acc.cuffs = [cl, cr];
  }
  g.scale.setScalar(scale);
  return {
    group: g, head, torso, legs, eyes, mouth,
    arms: { l: armL, r: armR },
    handL: armL.hand, handR: armR.hand,
    mats: { coat: coatM, pants: pantsM, shoe: shoeM, skin: skinM, shirt: shirtM, accent: accentM },
    accessories: acc,
  };
}

const REMOVAL = [4, 3, 2, 1, 0];

export function applyCharacterState(npc, save = {}) {
  const a = npc.accessories || {};
  const eq = save.vip?.equipped || 'none';
  const lost = Math.max(0, Math.min(5, Number(save.fingersLost) || 0));
  const gone = new Set(REMOVAL.slice(0, lost));
  if (a.crown) a.crown.visible = eq === 'crown';
  if (a.cuffs) a.cuffs.forEach((m) => { m.visible = eq === 'gold-cuffs'; });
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
  if (npc.mats?.coat) npc.mats.coat.color.setHex(eq === 'blood-tux' ? 0x68101c : 0x2b2320);
  if (npc.mats?.pants) npc.mats.pants.color.setHex(eq === 'blood-tux' ? 0x120d0d : 0x1b1918);
  if (npc.mats?.shirt) npc.mats.shirt.color.setHex(eq === 'blood-tux' ? 0x170b0d : 0x2f2520);
}

// Full third-person player body plus visible first-person legs in the hub.
export function buildPlayerCharacter(save = {}) {
  const npc = makeHuman({ accessories: true, coat: 0x2b2320, trousers: 0x1b1918, shirt: 0x2f2520, skin: 0xc4916d, hair: 0x1a120e, accent: 0xc58f3a });
  const { group, head, torso, legs, arms } = npc;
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
    const speed = st.speed || (moving ? (running ? 10 : 7) : 0);
    const phase = st.phase || 0;
    const amp = moving ? (running ? 0.72 : 0.5) : 0.03;
    // Legs walk with a limp if the leg is hurt.
    legs[0].rotation.x = Math.sin(phase) * amp * (legHurt ? 0.55 : 1);
    legs[1].rotation.x = Math.sin(phase + Math.PI) * amp;
    legs[0].rotation.z = moving ? Math.sin(phase * 0.5) * (legHurt ? 0.08 : 0.015) : 0;
    // Torso breathing and forward lean when running.
    torso.position.y = 1.02 + (moving ? Math.abs(Math.sin(phase)) * 0.025 : Math.sin(t * 1.5) * 0.006);
    torso.rotation.x = running ? 0.12 : moving ? 0.04 : 0.01;
    torso.rotation.z = moving && legHurt ? Math.sin(phase * 0.5) * 0.06 : 0;
    torso.scale.y = 1 + Math.sin(t * 1.5) * 0.006;
    // Arms swing opposite to the legs.
    arms.l.shoulder.rotation.x = 0.05 - Math.sin(phase) * amp * 0.75;
    arms.r.shoulder.rotation.x = 0.05 + Math.sin(phase) * amp * 0.75;
    arms.l.elbow.rotation.x = -0.28 - Math.max(0, -Math.sin(phase)) * 0.25;
    arms.r.elbow.rotation.x = -0.28 - Math.max(0, Math.sin(phase)) * 0.25;
    // Head look / breathing.
    head.rotation.x = Math.sin(t * 1.1) * 0.015;
    // In first person, hide everything except legs/feet so the body does not block the camera.
    head.visible = inspect;
    torso.visible = inspect;
    // Arms are not shown in first person because camera-mounted arms are used instead.
    arms.l.shoulder.visible = inspect;
    arms.r.shoulder.visible = inspect;
    legs.forEach((l) => { l.visible = true; });
    group.visible = true;
    void speed;
  }
  return { npc, group, head, torso, arms, legs, refresh, update };
}

// First-person arms, mounted on the hub camera as children. Hands respond to missing fingers.
export function buildViewArms(save = {}) {
  const g = new THREE.Group();
  const skinM = std(0xc4916d, { roughness: 0.7 });
  const sleeveM = std(0x2b2320, { roughness: 0.86 });
  const bandM = std(0xe4dccb, { roughness: 0.9 });
  const arms = {};
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, -0.62, -1.1);
    arm.rotation.set(-0.05, side * 0.2, side * 0.1);
    g.add(arm);
    // Sleeve from lower edge toward hand.
    boxMesh(arm, 0.16, 0.17, 0.52, sleeveM, 0, 0, 0.08);
    boxMesh(arm, 0.17, 0.06, 0.08, std(0x16100e, { roughness: 0.6 }), 0, 0, -0.18);
    const hand = new THREE.Group();
    hand.position.set(0, 0.015, -0.28);
    arm.add(hand);
    boxMesh(hand, 0.125, 0.075, 0.16, skinM, 0, 0, -0.04);
    // Fingers point forward toward the table. Order here matches [thumb, index, middle, ring, pinky].
    const fingers = [];
    const stumps = [];
    const fx = [-0.055, -0.025, 0.005, 0.035, 0.06];
    const fl = [0.075, 0.105, 0.115, 0.105, 0.085];
    const fz = [0.0, -0.015, -0.01, 0.0, 0.01];
    const thumb = boxMesh(hand, 0.036, 0.04, 0.085, skinM, side * -0.065, -0.006, -0.075, 0, side * 0.55, 0);
    fingers.push(thumb);
    stumps.push(sphereMesh(hand, 0.018, std(0x7a0f12, { roughness: 0.55 }), side * -0.085, -0.006, -0.105, 1, 1, 0.7));
    for (let i = 1; i < 5; i++) {
      const f = boxMesh(hand, 0.026, 0.032, fl[i], skinM, -fx[i] * side, 0.0, -0.12 - fl[i] * 0.3, 0, 0, 0);
      fingers.push(f);
      stumps.push(sphereMesh(hand, 0.016, std(0x7a0f12, { roughness: 0.55 }), -fx[i] * side, 0.0, -0.115 - fl[i] * 0.52, 1, 1, 0.7));
    }
    stumps.forEach((s) => { s.visible = false; });
    hand.userData.fingers = fingers;
    hand.userData.stumps = stumps;
    const bandage = boxMesh(hand, 0.135, 0.085, 0.09, bandM, 0, 0, -0.075);
    bandage.visible = false;
    const knuckles = boxMesh(hand, 0.13, 0.028, 0.035, std(0xd9a54c, { roughness: 0.28, metalness: 0.9 }), 0, 0.01, -0.115);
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
    const sleeveColor = eq === 'blood-tux' ? 0x68101c : 0x2b2320;
    sleeveM.color.setHex(sleeveColor);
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
  rook: { coat: 0x2a1414, hat: 'hood', skin: 0xbc8a66, hair: 0x100c0a, female: false, mask: false, glasses: false },
  vera: { coat: 0x541218, trousers: 0x161214, skin: 0xd0a07c, hair: 0x241511, female: true, hat: 'fedora' },
  milo: { coat: 0x27402f, trousers: 0x1a1614, skin: 0xc4916d, hair: 0x3a2a1c, hat: 'cap' },
  lola: { coat: 0x7c2d5a, skin: 0xe0b08a, hair: 0x2b1812, female: true, hat: 'none', dress: true },
  cipher: { coat: 0x1c3a48, skin: 0xb78663, hair: 0x120f0e, glasses: true, hat: 'hood' },
  mint: { coat: 0x364d24, skin: 0xd1a17e, hair: 0x2a1e15, hat: 'fedora' },
  madame: { coat: 0x4a0f2f, skin: 0xdcb492, hair: 0xd8d0c4, female: true, hat: 'none', dress: true },
  hex: { coat: 0x3a2654, skin: 0xcda27f, hair: 0x120e10, mask: true, hat: 'hood' },
  tick: { coat: 0x4c3f18, skin: 0xc79a77, hair: 0x3a2f1c, glasses: true, hat: 'fedora' },
  dealer: { coat: 0x280a0a, skin: 0xbd9070, hair: 0x0e0c0b, hat: 'hood', mask: true },
  nurse: { coat: 0xd9ded8, trousers: 0xcbd2cc, skin: 0xd6aa87, hair: 0x2a1b13, female: true, hat: 'nurse', apron: true },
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
  const npc = makeHuman({ coat: 0x5a5f58, trousers: 0x2a2d2b, skin: 0xb98964, hair: 0x1d1512, hat: 'cap', apron: true, accent: 0xc9c2b2, scale: 1.02 });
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
  void dt;
}

// Export labels so the hub hint can show what a remnant is.
export function remnantLabel(entry) {
  return KIND_LABELS[entry?.kind] || 'AFTERMATH';
}
