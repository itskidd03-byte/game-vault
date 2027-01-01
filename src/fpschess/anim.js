// Procedural animation for the board soldiers.
// Each piece has a rig (made in pieces.js): a waist, legs with knees, upper body, head
// and arms that hold the weapon. setGait / setAim / setDead choose the pose, and
// posePiece blends the poses every frame so changes are smooth.

const AIM_PITCH = { p: -0.72, r: -0.14, b: -0.5, n: -0.4, q: -0.55, k: -0.46 };
const AIM_REACH = { p: 0.07, r: 0.06, b: 0.05, n: 0.05, q: 0.06, k: 0.05 };
const STANCE = {
  p: { breath: 1.55, scan: 0.32, scanSpeed: 0.6, sway: 0.018 },
  r: { breath: 0.85, scan: 0.1, scanSpeed: 0.2, sway: 0.007 },
  b: { breath: 0.8, scan: 0.15, scanSpeed: 0.3, sway: 0.009 },
  n: { breath: 1.8, scan: 0.4, scanSpeed: 0.95, sway: 0.02 },
  q: { breath: 0.85, scan: 0.2, scanSpeed: 0.32, sway: 0.007 },
  k: { breath: 1.0, scan: 0.28, scanSpeed: 0.26, sway: 0.009 },
};

export function initRigAnim(root) {
  const seed = root.userData.seed || 0;
  root.userData.anim = {
    type: root.userData.pieceType,
    seed,
    gait: 0,
    gaitTarget: 0,
    run: 0,
    runTarget: 0,
    aim: 0,
    aimTarget: 0,
    dead: 0,
    deadTarget: 0,
    recoil: 0,
    phase: (seed * 1.37) % (Math.PI * 2),
  };
}

export function setGait(root, moving, run = false) {
  const an = root && root.userData && root.userData.anim;
  if (!an) return;
  an.gaitTarget = moving ? 1 : 0;
  an.runTarget = moving && run ? 1 : 0;
}

export function setAim(root, aiming) {
  const an = root && root.userData && root.userData.anim;
  if (!an) return;
  an.aimTarget = aiming ? 1 : 0;
}

export function setDead(root, dead = true) {
  const an = root && root.userData && root.userData.anim;
  if (!an) return;
  an.deadTarget = dead ? 1 : 0;
  if (dead) {
    an.gaitTarget = 0;
    an.aimTarget = 0;
  }
}

export function triggerRecoil(root, amount = 1) {
  const an = root && root.userData && root.userData.anim;
  if (!an) return;
  an.recoil = Math.min(1.4, an.recoil + amount);
}

export function posePiece(root, time, dt) {
  const rig = root.userData.rig;
  const an = root.userData.anim;
  if (!rig || !an) return;

  an.gait += (an.gaitTarget - an.gait) * (1 - Math.exp(-dt * 10));
  an.run += (an.runTarget - an.run) * (1 - Math.exp(-dt * 9));
  an.aim += (an.aimTarget - an.aim) * (1 - Math.exp(-dt * 12));
  an.dead += (an.deadTarget - an.dead) * (1 - Math.exp(-dt * 8));
  an.recoil = Math.max(0, an.recoil - dt * (5.2 + 5 * an.recoil));
  if (an.gait < 0.005) an.gait = 0;
  if (an.run < 0.005) an.run = 0;
  if (an.aim < 0.005) an.aim = 0;
  if (an.dead < 0.005) an.dead = 0;
  if (an.gait > 0) {
    const heavy = an.type === 'r' || an.type === 'k' ? -1.0 : 0;
    an.phase += dt * an.gait * (8.2 + an.run * 6.6 + heavy);
  }

  const type = an.type;
  const st = STANCE[type] || STANCE.p;
  const gait = an.gait;
  const run = an.run;
  const aim = an.aim;
  const dead = an.dead;
  const ph = an.phase;
  const seed = an.seed;
  const t = time + seed * 0.73;

  // Ready stance: breathing, small weight shift and a slow head scan.
  const breathe = Math.sin(t * st.breath) * 0.006;
  const sway = Math.sin(t * 0.42 + 1.1) * st.sway;
  let legL = 0;
  let legR = 0;
  let kneeL = 0.07;
  let kneeR = 0.07;
  let waistY = (rig.waistBase ?? 0.54) + breathe;
  let leanX = 0.02 + (type === 'k' ? -0.025 : 0);
  let waistYaw = Math.sin(t * 0.3 + 0.4) * 0.025;
  let torsoRoll = sway * 0.8;
  let headYaw = Math.sin(t * st.scanSpeed + 0.9) * st.scan;
  let headPitch = Math.sin(t * st.breath * 0.65) * 0.02;
  let headRoll = Math.sin(t * 0.45) * 0.025;
  let armPitch = 0.02 + breathe * 0.5;
  let armYaw = Math.sin(t * 0.5) * 0.012;
  let armRoll = Math.sin(t * 0.4 + 0.7) * 0.012;
  let armReach = 0;

  if (type === 'r') {
    // The heavy gunner sweeps the launcher slowly, like a turret.
    const sweep = Math.sin(t * 0.34 + 0.6);
    armYaw += sweep * 0.11;
    waistYaw += sweep * 0.07;
  } else if (type === 'q') {
    // The sniper lifts the rifle to the scope and scans now and then.
    const cyc = (((t * 0.11 + seed * 0.13) % 1) + 1) % 1;
    if (cyc > 0.05 && cyc < 0.35) {
      let s = Math.sin(((cyc - 0.05) / 0.3) * Math.PI);
      s = s * s * (3 - 2 * s);
      armPitch = armPitch * (1 - s) + (AIM_PITCH.q + 0.04) * s;
      armReach += AIM_REACH.q * s;
      waistYaw += Math.sin(t * 1.5) * 0.1 * s;
      headYaw = headYaw * (1 - s) + Math.sin(t * 1.5) * 0.05 * s;
      headPitch = headPitch * (1 - s) + 0.03 * s;
      kneeL += 0.12 * s;
      kneeR += 0.16 * s;
      waistY -= 0.012 * s;
    }
  } else if (type === 'k') {
    // The commander stands tall and surveys the field.
    waistYaw += Math.sin(t * 0.2) * 0.05;
  }

  // Walk and run gait: alternating legs, knees, body sway, steady weapon.
  if (gait > 0) {
    const legAmp = (0.5 + run * 0.34) * gait;
    legL += Math.sin(ph) * legAmp;
    legR -= Math.sin(ph) * legAmp;
    kneeL += Math.max(0, Math.sin(ph - 1.05)) * (0.35 + run * 0.55) * gait;
    kneeR += Math.max(0, Math.sin(ph + Math.PI - 1.05)) * (0.35 + run * 0.55) * gait;
    waistY += Math.abs(Math.sin(ph)) * (0.026 + run * 0.034) * gait - 0.01 * gait;
    leanX += (0.07 + run * 0.17) * gait;
    waistYaw += Math.sin(ph) * (0.07 + run * 0.05) * gait;
    torsoRoll += Math.sin(ph * 0.5 + 0.3) * 0.04 * gait;
    armPitch += (-0.05 - run * 0.13) * gait + Math.sin(ph * 2) * 0.018 * gait;
    armYaw += -waistYaw * 0.5 * gait;
    armRoll += -Math.sin(ph * 0.5 + 0.3) * 0.05 * gait;
    headYaw = headYaw * (1 - 0.75 * gait) - waistYaw * 0.4 * gait;
    headPitch *= 1 - 0.5 * gait;
  }

  // Aim pose for captures: raised weapon, braced legs, eyes on the target.
  if (aim > 0) {
    const ap = AIM_PITCH[type] ?? -0.5;
    armPitch = armPitch * (1 - aim) + ap * aim;
    armReach += (AIM_REACH[type] ?? 0.05) * aim;
    leanX = leanX * (1 - 0.6 * aim) - 0.04 * aim;
    waistY -= 0.015 * aim;
    waistYaw *= 1 - 0.75 * aim;
    headYaw *= 1 - 0.85 * aim;
    headPitch = headPitch * (1 - aim) + 0.02 * aim;
    legL -= 0.16 * aim;
    legR += 0.18 * aim;
    kneeL += 0.18 * aim;
    kneeR += 0.24 * aim;
  }

  // Weapon recoil kick.
  const rec = an.recoil;
  if (rec > 0) {
    armPitch -= rec * 0.15;
    armReach -= rec * 0.035;
    leanX -= rec * 0.045;
  }

  // Defeat pose: limbs go limp while the body falls.
  if (dead > 0) {
    armPitch = armPitch * (1 - dead) + 0.3 * dead;
    armYaw *= 1 - dead;
    armRoll = armRoll * (1 - dead) + 0.24 * dead;
    headYaw *= 1 - dead;
    headPitch = headPitch * (1 - dead) - 0.22 * dead;
    headRoll += 0.28 * dead;
    torsoRoll += 0.12 * dead;
    legL += 0.18 * dead;
    legR -= 0.12 * dead;
    kneeL += 0.4 * dead;
    kneeR += 0.28 * dead;
    waistYaw *= 1 - dead;
  }

  if (!rig.mounted) {
    if (rig.legL) rig.legL.rotation.x = legL;
    if (rig.legR) rig.legR.rotation.x = legR;
    if (rig.kneeL) rig.kneeL.rotation.x = kneeL;
    if (rig.kneeR) rig.kneeR.rotation.x = kneeR;
  }
  if (rig.horseLegs && rig.horseLegs.length) {
    const hAmp = (0.32 + run * 0.3) * gait;
    for (const hl of rig.horseLegs) {
      hl.rotation.x = Math.sin(ph + (hl.userData.phase || 0)) * hAmp;
    }
  }
  rig.upper.position.set(0, waistY, 0);
  rig.upper.rotation.set(leanX, waistYaw, 0);
  rig.upperInner.rotation.z = torsoRoll;
  if (rig.head) rig.head.rotation.set(headPitch, headYaw, headRoll);
  rig.arms.position.set(0, 0.875, armReach);
  rig.arms.rotation.set(armPitch, armYaw, armRoll);
}
