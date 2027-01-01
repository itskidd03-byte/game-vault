// Living crowd for the hub: independent gamblers, staff, security and strangers
// walk, stand at tables, gesture, breathe and react. Built on hubworld.makeHuman.
import * as THREE from 'three';
import { makeHuman } from './hubworld.js';
import * as living from './living.js';
import * as state from './state.js';

const ROOM_KEYS = ['chess', 'poker', 'blackjack', 'sniper', 'expansion', 'medical', 'vip', 'mind', 'money', 'events'];

function hashId(id) {
  let h = 0;
  for (let i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) >>> 0;
  return h;
}

// Where an NPC should physically stand for its current location and activity.
export function spotFor(npc) {
  const h = hashId(npc.id);
  const base = living.HUB_SPOTS[npc.loc] || living.HUB_SPOTS.hall;
  const [bx, bz] = base;
  const tableLike = ROOM_KEYS.includes(npc.loc) || npc.loc === 'barSpot' || npc.loc === 'cashier' || npc.loc === 'bar';
  if (tableLike) {
    const ring = npc.loc === 'barSpot' || npc.loc === 'bar' ? 2.15 : 2.15;
    const ang = (npc.loc === 'barSpot' || npc.loc === 'bar')
      ? Math.PI * 0.5 + ((h % 7) - 3) * 0.16
      : (h % 12) * (Math.PI * 2 / 12) + (npc.activity === 'spectating' ? 0.4 : 0);
    const x = bx + Math.cos(ang) * ring;
    const z = bz + Math.sin(ang) * ring;
    return { x, z, yaw: Math.atan2(bx - x, bz - z) };
  }
  if (npc.loc === 'entrance') return { x: 0, z: 14.1, yaw: Math.PI };
  if (npc.loc === 'hall') {
    const off = ((h % 6) - 2.5) * 1.1;
    return { x: off, z: 9.4 + (h % 3) * 0.7, yaw: Math.PI };
  }
  if (npc.loc === 'corridor') return { x: -2.2 + (h % 5) * 1.1, z: -5.6 - (h % 3) * 1.2, yaw: 0 };
  if (npc.loc === 'darkCorner') return { x: 9.4, z: 6.8 + (h % 3) * 0.7, yaw: Math.PI };
  return { x: bx + ((h % 5) - 2) * 0.35, z: bz + ((h % 3) - 1) * 0.35, yaw: Math.PI };
}

// Simple route through the main doorways so crowd members rarely clip through walls.
function routeFor(from, to, npc) {
  const pts = [];
  const fromEast = Math.abs(from.x) > 7.2;
  const toEast = Math.abs(to.x) > 7.2;
  const fromNorth = from.z < -5.2;
  const toNorth = to.z < -5.2;
  if (npc.activity === 'leaving' || npc.loc === 'entrance') {
    if (fromEast) pts.push([Math.sign(from.x) * 6.2, 0.4]);
    if (fromNorth) pts.push([0, -4.2], [0, 4.2]);
    if (from.z > 5) pts.push([0, 7.2]);
    pts.push([0, 14.0]);
    return pts;
  }
  if (fromEast !== toEast) {
    if (fromEast) pts.push([Math.sign(from.x) * 6.0, from.z > 4.5 ? 7.4 : from.z < -4.5 ? -5.8 : 0]);
    pts.push([0, 0.8]);
    if (toEast) pts.push([Math.sign(to.x) * 5.6, to.z > 4.5 ? 7.4 : to.z < -4.5 ? -5.8 : 0]);
  } else if (fromNorth !== toNorth) {
    const xLane = Math.max(-4.5, Math.min(4.5, fromEast ? Math.sign(to.x) * 9 : to.x * 0.4));
    pts.push([xLane, fromNorth ? -4.0 : 4.0], [xLane, toNorth ? -4.6 : 6.0]);
  } else if (Math.abs(from.x) <= 7.2 && Math.abs(to.x) <= 7.2 && (from.z > 5.2) !== (to.z > 5.2)) {
    pts.push([0, 6.4], [0, 4.2]);
  }
  pts.push([to.x, to.z]);
  return pts;
}

export function buildLivingCrowd() {
  const group = new THREE.Group();
  group.name = 'living-crowd';
  const members = new Map(); // id -> { npc, human, phase, state, path, targetKey, activity }

  function humanModelFor(n, female) {
    const r = n.role;
    if (r === 'Cleaner') return 'worker';
    if (r === 'Security') return 'soldier';
    if (r === 'Medical staff') return 'doctor';
    if (r === 'Management') return 'businessMan';
    if (r === 'Loan collector') return female ? 'businessWoman' : 'businessMan';
    if (r === 'VIP gambler' || r === 'High roller') return female ? 'businessWoman' : 'businessMan';
    if (r === 'Suspicious stranger') return 'casualMan';
    if (female) return ['casualWoman', 'runner', 'businessWoman'][hashId(n.id) % 3];
    return ['casualMan', 'businessMan'][hashId(n.id) % 2];
  }

  function makeLook(n) {
    const look = n.look || {};
    const female = Boolean(look.female);
    return {
      model: humanModelFor(n, female), role: n.role,
      skin: look.skin, coat: look.coat, trousers: look.trousers, hair: look.hair,
      hat: look.hat || 'none', female, accent: look.accent || 0xd9a54c,
      apron: n.role === 'Medical staff' || n.role === 'Cleaner' || n.role === 'Management',
      mask: Boolean(look.mask) || n.role === 'Suspicious stranger',
      glasses: n.role === 'Management' || n.role === 'Loan collector',
      hairStyle: look.hairStyle || (female ? ['long', 'bun', 'ponytail'][hashId(n.id) % 3] : 'short'),
      scale: n.role === 'Security' ? 1.04 : 0.98 + (hashId(n.id) % 5) * 0.012,
      seed: hashId(n.id) % 97,
    };
  }

  function addMember(n, loc) {
    const human = makeHuman(makeLook(n));
    human.group.position.set(loc.x, 0, loc.z);
    human.group.rotation.y = loc.yaw || 0;
    if (n.role === 'Cleaner') {
      // Mop prop in the right hand makes the cleaner readable from a distance.
      const mop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.35, 6), new THREE.MeshStandardMaterial({ color: 0x6a5236, roughness: 0.85 }));
      mop.position.set(0, -0.85, -0.08);
      mop.rotation.x = 0.25;
      human.arms.r.elbow.add(mop);
    }
    group.add(human.group);
    const target = spotFor(n);
    const m = {
      npc: n, human, phase: (hashId(n.id) % 10) * 0.3, activity: n.activity,
      targetKey: `${n.loc}:${n.activity}`,
      path: [loc, target], state: 'walking', target,
    };
    members.set(n.id, m);
    return m;
  }

  function removeMember(id) {
    const m = members.get(id);
    if (!m) return;
    group.remove(m.human.group);
    m.human.group.traverse((o) => {
      if (o.userData?.sharedAsset) return; // clone shares template geometry and textures
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const mat of mats) mat.dispose();
      }
    });
    members.delete(id);
  }

  function sync(force = false) {
    const L = living.ensure(state.getSave());
    const seen = new Set();
    for (const n of L.npcs) {
      if (!n.present) continue;
      seen.add(n.id);
      let m = members.get(n.id);
      const target = spotFor(n);
      if (!m) {
        // New arrivals appear at the entrance door, unless they are staff already on shift.
        const start = n.role === 'Security' || n.role === 'Cleaner' || n.role === 'Management' || n.role === 'Medical staff'
          ? { x: target.x, z: target.z, yaw: target.yaw }
          : { x: 0, z: 14.0, yaw: Math.PI };
        m = addMember(n, start);
        if (start.x !== target.x || start.z !== target.z) m.path = routeFor(start, target, n);
      }
      const key = `${n.loc}:${n.activity}`;
      if (force || m.targetKey !== key) {
        const pos = m.human.group.position;
        m.target = target;
        m.targetKey = key;
        m.activity = n.activity;
        m.path = routeFor({ x: pos.x, z: pos.z }, target, n);
        m.state = 'walking';
      }
    }
    for (const id of [...members.keys()]) {
      if (!seen.has(id)) removeMember(id);
    }
  }

  function update(dt, t, player) {
    for (const m of members.values()) {
      const h = m.human;
      const n = m.npc;
      const pos = h.group.position;
      let moving = false;
      if (m.path && m.path.length) {
        const wp = m.path[0];
        const dx = wp[0] - pos.x;
        const dz = wp[1] - pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.16) {
          m.path.shift();
        } else {
          moving = true;
          const speed = n.role === 'Security' ? 1.55 : n.role === 'Cleaner' ? 1.05 : 1.35;
          const step = Math.min(d, speed * dt);
          pos.x += (dx / d) * step;
          pos.z += (dz / d) * step;
          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - h.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          h.group.rotation.y += diff * Math.min(1, dt * 6);
          m.phase += dt * (n.role === 'Security' ? 8.2 : 6.8);
        }
      }
      if (!moving) {
        // Settle to face the table, player or room.
        const yawTo = m.activity === 'spectating' || m.activity === 'playing' || m.activity === 'collecting'
          ? Math.atan2(m.target.x ? -pos.x * 0.01 : 0, 1) // keep table-facing yaw from spotFor
          : h.group.rotation.y;
        void yawTo;
      }
      const walk = moving ? Math.sin(m.phase) : 0;
      h.legs[0].rotation.x = walk * 0.48;
      h.legs[1].rotation.x = -walk * 0.48;
      h.torso.position.y = 1.02 + Math.abs(walk) * 0.02 + Math.sin(t * 1.5 + m.phase) * 0.007;
      h.torso.scale.y = 1 + Math.sin(t * 1.4 + m.phase) * 0.006;
      // Arms: swing while walking, work the table while playing, hold the mop while cleaning.
      const act = m.activity;
      if (act === 'playing') {
        const w = Math.sin(t * 2.2 + m.phase);
        h.arms.r.shoulder.rotation.x = 0.42 + w * 0.22;
        h.arms.r.elbow.rotation.x = -0.85 - w * 0.2;
        h.arms.l.shoulder.rotation.x = 0.38 - w * 0.18;
        h.arms.l.elbow.rotation.x = -0.8 + w * 0.18;
      } else if (act === 'cleaning') {
        h.arms.r.shoulder.rotation.x = 0.7 + Math.sin(t * 5 + m.phase) * 0.35;
        h.arms.r.elbow.rotation.x = -0.65;
        h.arms.l.shoulder.rotation.x = 0.35;
        h.torso.rotation.x = 0.18;
      } else if (act === 'watching' || act === 'supervising' || act === 'spectating') {
        h.arms.r.shoulder.rotation.x = 0.18;
        h.arms.r.elbow.rotation.x = -0.5;
        h.arms.l.shoulder.rotation.x = 0.16;
        h.arms.l.elbow.rotation.x = -0.45;
        h.torso.rotation.x = act === 'spectating' ? 0.08 : 0.02;
      } else {
        h.arms.r.shoulder.rotation.x = 0.15 + walk * 0.34;
        h.arms.l.shoulder.rotation.x = 0.15 - walk * 0.34;
        h.arms.r.elbow.rotation.x = -0.28 - Math.abs(walk) * 0.2;
        h.arms.l.elbow.rotation.x = -0.28 - Math.abs(walk) * 0.2;
        h.torso.rotation.x = 0;
      }
      // Head tracks the player when close, otherwise looks around slowly.
      const pdx = player.x - pos.x;
      const pdz = player.z - pos.z;
      const pd = Math.hypot(pdx, pdz);
      let headYaw = Math.sin(t * 0.35 + m.phase) * 0.32;
      let headPitch = Math.sin(t * 0.7 + m.phase) * 0.03;
      if (pd < 7.5) {
        const ang = Math.atan2(pdx, pdz) - h.group.rotation.y;
        headYaw = Math.max(-0.85, Math.min(0.85, ang));
        headPitch = pd < 3 ? 0.1 : 0;
      } else if (act === 'cleaning' || act === 'empty-glasses') {
        headPitch = 0.32;
      }
      h.head.rotation.y += (headYaw - h.head.rotation.y) * Math.min(1, dt * 3.2);
      h.head.rotation.x += (headPitch - h.head.rotation.x) * Math.min(1, dt * 3.2);
      h.eyes.forEach((e) => { e.scale.y = Math.sin(t * 0.7 + m.phase * 2.1) > 0.985 ? 0.12 : 1; });
      // Keep staff from standing inside the player.
      if (pd < 0.65 && pd > 0.001) {
        pos.x -= (pdx / pd) * (0.65 - pd);
        pos.z -= (pdz / pd) * (0.65 - pd);
      }
      // Real human Walk / Run clip while moving, Idle at tables and rooms.
      if (h.tick) {
        const moveSpeed = n.role === 'Security' ? 1.55 : n.role === 'Cleaner' ? 1.05 : 1.35;
        h.tick(dt, { moving, speed: moving ? moveSpeed : 0, running: moving && n.role === 'Security' });
      }
    }
  }

  function nearest(x, z, maxDist = 4) {
    let best = null, bd = maxDist;
    for (const m of members.values()) {
      const d = Math.hypot(m.human.group.position.x - x, m.human.group.position.z - z);
      if (d < bd) { bd = d; best = m.npc; }
    }
    return best;
  }

  sync(true);
  return { group, sync, update, nearest, members };
}
