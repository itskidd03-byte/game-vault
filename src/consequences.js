// Universal consequence engine: one injury/health model shared by every room.

import * as state from './state.js';
import * as world from './world.js';

export const INJURIES = {
  hand: {
    id: 'hand', label: 'HAND INJURY', icon: '✋', color: '#ff7a5a',
    effect: 'Reduced interaction speed',
    detail: 'Timed inputs get 20% less time for each hand injury.',
  },
  arm: {
    id: 'arm', label: 'ARM INJURY', icon: '💪', color: '#ffab5a',
    effect: 'Reduced aiming stability',
    detail: 'Aim-based minigames drift more for each arm injury.',
  },
  leg: {
    id: 'leg', label: 'LEG INJURY', icon: '🦵', color: '#d9a54c',
    effect: 'Limping movement',
    detail: 'Movement in the hub and timed dodges slows down.',
  },
  head: {
    id: 'head', label: 'HEAD INJURY', icon: '🧠', color: '#c58bff',
    effect: 'Temporary blurred vision',
    detail: 'Vision blurs for the first seconds of each room.',
  },
  health: {
    id: 'health', label: 'HEALTH LOSS', icon: '❤️', color: '#ff3b3b',
    effect: 'Reduced survival capacity',
    detail: 'Lower health makes each later loss heavier.',
  },
};

const ORDER = ['hand', 'arm', 'leg', 'head'];
const HEALTH_COST = 100;

export function healCost() {
  return HEALTH_COST;
}

export function effects() {
  const save = state.getSave();
  const inj = save.injuries || {};
  return {
    hand: inj.hand || 0,
    arm: inj.arm || 0,
    leg: inj.leg || 0,
    head: inj.head || 0,
    health: save.health,
    maxHealth: save.maxHealth || 100,
    // Timed window multiplier for timed inputs (hand injuries shrink it)
    timeFactor: Math.max(0.35, 1 - 0.2 * (inj.hand || 0)),
    // Aim drift multiplier (arm injuries increase it)
    aimFactor: 1 + 0.45 * (inj.arm || 0),
    // Movement multiplier (leg injuries slow walking)
    moveFactor: Math.max(0.4, 1 - 0.18 * (inj.leg || 0)),
    // Blur seconds at room start (head injuries)
    blurSec: Math.min(6, (inj.head || 0) * 2),
    // Player's own reaction penalty in ms (hand + arm)
    reactionPenalty: 55 * (inj.hand || 0) + 30 * (inj.arm || 0),
  };
}

export function injuryCount() {
  const save = state.getSave();
  return ORDER.reduce((n, t) => n + (save.injuries?.[t] || 0), 0);
}

export function blurSeconds() {
  const save = state.getSave();
  return (save.injuries?.head || 0) * 2;
}

export function applyInjury(type, amount = 1, game = '') {
  if (type === 'health') return applyHealthLoss(amount * 15, game);
  state.addInjury(type, amount);
  const def = INJURIES[type];
  state.addMoney(0, '');
  pushLedger(type);
  const out = { type, label: def.label, effect: def.effect, detail: def.detail, icon: def.icon, color: def.color, health: state.getSave().health };
  if (game) world.recordConsequence(game, out);
  return out;
}

export function applyHealthLoss(amount = 20, game = '') {
  const save = state.getSave();
  state.damageHealth(amount);
  pushLedger('health');
  const out = { type: 'health', label: `HEALTH LOSS −${amount}`, effect: INJURIES.health.effect, detail: INJURIES.health.detail, icon: INJURIES.health.icon, color: INJURIES.health.color, health: save.health };
  if (game) world.recordConsequence(game, out);
  return out;
}

function pushLedger(type) {
  const save = state.getSave();
  save.ledger.unshift({ game: 'injury', text: type === 'health' ? 'Took health damage' : `Took a ${type} injury`, amount: 0, t: Date.now() });
  save.ledger = save.ledger.slice(0, 16);
  state.persist();
}

// Random fictional consequence. `severity` 1..3 raises injury amount and health damage.
export function applyRandomConsequence(game = '', severity = 1) {
  const sev = Math.max(1, Math.min(3, Math.round(severity)));
  const save = state.getSave();
  const roll = Math.random();
  let out;
  if (roll < 0.32 + 0.1 * (sev - 1)) {
    out = applyHealthLoss(8 + sev * 6);
  } else {
    const idx = Math.floor(Math.random() * ORDER.length);
    out = applyInjury(ORDER[idx], sev >= 3 && Math.random() < 0.5 ? 2 : 1);
  }
  const effectsNow = effects();
  out.health = save.health;
  out.severity = sev;
  out.effects = effectsNow;
  out.wiped = save.health <= 0;
  if (out.wiped) out.note = 'The medical bay will not let you leave like this.';
  if (game) world.recordConsequence(game, out);
  return out;
}

// High-stakes elimination: heavy health loss plus an injury.
export function applyElimination(game = '') {
  const save = state.getSave();
  const a = applyHealthLoss(25);
  const pick = ORDER[Math.floor(Math.random() * ORDER.length)];
  applyInjury(pick, 1);
  const out = {
    type: 'elimination',
    label: 'ELIMINATED',
    icon: '☠️',
    color: '#ff3b3b',
    effect: 'Removed from the tournament',
    detail: `Health dropped to ${save.health}. One ${INJURIES[pick].label.toLowerCase()} added. Visit the medical bay to recover.`,
    part: INJURIES[pick],
    health: save.health,
    wiped: save.health <= 0,
    effects: effects(),
  };
  if (game) world.recordConsequence(game, out);
  return out;
}

export function summary() {
  const save = state.getSave();
  const rows = [];
  for (const t of ORDER) {
    const n = save.injuries?.[t] || 0;
    if (n > 0) rows.push({ ...INJURIES[t], count: n });
  }
  if (save.health < save.maxHealth) rows.push({ ...INJURIES.health, count: 1, health: save.health });
  return rows;
}

export function consequenceHtml(c, opts = {}) {
  if (!c) return '';
  const health = c.health != null ? `<div class="xcon-health">HEALTH ${c.health} / ${opts.maxHealth || 100}</div>` : '';
  return `
    <div class="xcon" style="--c:${c.color || '#ff5a4a'}">
      <div class="xcon-icon">${c.icon || '⚠️'}</div>
      <div>
        <div class="xcon-title">${c.label || 'CONSEQUENCE'}</div>
        <div class="xcon-effect">${c.effect || ''}</div>
        <div class="xcon-detail">${c.detail || ''}</div>
        ${health}
      </div>
    </div>
  `;
}

export function healInMedicalBay() {
  const ok = state.healAll(HEALTH_COST);
  return ok;
}
