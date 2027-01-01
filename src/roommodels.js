// Merge every room model builder into one lookup, with a safe fallback.
import * as THREE from 'three';
import { BASE_MODELS } from './roommodels-base.js';
import { EXP_MODELS } from './roommodels-exp.js';
import { MIND_MODELS } from './roommodels-mind.js';
import { MONEY_MODELS, TOURNEY_MODELS } from './roommodels-money.js';

function fallback(H, g, theme) {
  H.cyl(g, 1.0, 1.2, 0.18, 0x1c1612, 0, 0.09, 0, { seg: 28 });
  H.box(g, 1.6, 0.9, 0.9, 0x3a2c1c, 0, 0.65, 0, { roughness: 0.65 });
  H.torus(g, 0.42, 0.06, theme.accent, 0, 1.55, 0, { emissive: theme.accent, emissiveIntensity: 1.2, metalness: 0.6 });
  H.anim((t) => { g.rotation.y = Math.sin(t * 0.4) * 0.08; });
}

export const ROOM_MODELS = { ...BASE_MODELS, ...EXP_MODELS, ...MIND_MODELS, ...MONEY_MODELS, ...TOURNEY_MODELS };

export function buildRoomModel(gameId, H, group, theme, ctx) {
  const fn = ROOM_MODELS[gameId];
  try {
    (fn || fallback)(H, group, theme, ctx);
  } catch (err) {
    console.warn('Room model failed for', gameId, err);
    fallback(H, group, theme);
  }
}

export { THREE };
