// In-world consequence sequences. Every table gets its own variant, actor action, audio and
// first-person camera reaction. The persistent remnant is spawned by world.js before this plays.
import { sfx } from './audio.js';
import { themeFor } from './roomthemes.js';
import { gamblerFor } from './gamblers.js';
import { handSvg } from './fp-arms.js';
import { getSave } from './state.js';

const MIND_IDS = new Set(['combination', 'sliding', 'checkmate', 'wires', 'shapes', 'memorytest', 'labyrinth', 'decoder', 'gears', 'matchstick', 'safecracker', 'colorchaos', 'crossing', 'laser', 'finalriddle']);
const MONEY_IDS = new Set(['coinflip', 'coinslide', 'coinstack', 'cointoss', 'coincatch', 'coinmatch', 'coinmemory', 'highestcoin', 'coinrace', 'coindrop', 'cointower', 'threecoins', 'coinshuffle', 'coincollector', 'goldencoin']);
const EVENT_IDS = new Set(['puzzleduel', 'coinwars', 'brainvsbrain', 'vaultrace', 'doubleorsolve', 'survival', 'house']);

export const VARIANT_BY_GAME = {
  blackjack: 'finger',
  poker: 'revolver', roulettewheel: 'revolver',
  sniper: 'gun', executionchess: 'gun', quickdraw: 'gun',
  deathdice: 'dice', liarsdice: 'dice',
  pit: 'fight', armwrestling: 'fight', lastmanstanding: 'fight',
  glasswalk: 'glass', gauntlet: 'hazard', countdown: 'hazard',
  wheelofmisfortune: 'wheel', doubleornothing: 'coin', goldencoin: 'coin',
  vipchampionship: 'velvet',
  fivecarddraw: 'card', house: 'house',
};

export function variantFor(gameId) {
  if (VARIANT_BY_GAME[gameId]) return VARIANT_BY_GAME[gameId];
  if (MIND_IDS.has(gameId)) return 'mind';
  if (MONEY_IDS.has(gameId)) return 'coin';
  if (EVENT_IDS.has(gameId)) return 'house';
  if (gameId === 'chess') return 'card';
  return 'finger';
}

const VARIANT_ART = {
  finger: `<svg viewBox="0 0 300 180" class="seq-art seq-art-finger" aria-hidden="true">
      <g class="seq-dealer-arm"><path d="M 300 40 Q 210 54 162 92 L 178 118 Q 238 88 300 82 Z" fill="#4a2020" stroke="#d9a54c" stroke-width="3"/>
        <circle cx="158" cy="104" r="22" fill="#c7906a"/><path d="M 140 98 l 46 -16" stroke="#d9a54c" stroke-width="6"/></g>
      <g class="seq-cleaver"><path d="M 30 128 L 158 52 L 176 72 L 74 156 Z" fill="#c8ced6" stroke="#eef2f6" stroke-width="4"/>
        <rect x="14" y="132" width="66" height="18" rx="8" transform="rotate(-31 14 132)" fill="#2a1c14"/></g>
      <path class="seq-slash" d="M 60 24 Q 150 86 252 122" fill="none" stroke="#ff5a4a" stroke-width="5" stroke-linecap="round" opacity="0"/>
    </svg>`,
  revolver: `<svg viewBox="0 0 300 180" class="seq-art seq-art-revolver" aria-hidden="true">
      <g class="seq-revolver"><rect x="116" y="54" width="128" height="26" rx="8" fill="#3e454d" stroke="#b8c0c8" stroke-width="3"/>
        <path d="M 116 80 L 152 80 L 140 138 Q 136 154 112 152 L 94 148 L 100 96 Z" fill="#3a2a1c" stroke="#d9a54c" stroke-width="3"/>
        <g class="seq-cylinder" style="transform-origin:154px 68px"><circle cx="154" cy="68" r="34" fill="#555d66" stroke="#c8d0d8" stroke-width="4"/>
          <circle cx="154" cy="40" r="8" fill="#111"/><circle cx="181" cy="58" r="8" fill="#111"/><circle cx="171" cy="90" r="8" fill="#111"/><circle cx="137" cy="90" r="8" fill="#111"/><circle cx="128" cy="58" r="8" fill="#111"/></g>
        <circle class="seq-muzzle" cx="248" cy="67" r="20" fill="#ffd08a" opacity="0"/></g>
    </svg>`,
  gun: `<svg viewBox="0 0 300 180" class="seq-art seq-art-gun" aria-hidden="true">
      <g class="seq-rifle"><rect x="20" y="74" width="238" height="14" rx="5" fill="#252a30" stroke="#8f99a3" stroke-width="3"/>
        <rect x="112" y="58" width="72" height="18" rx="6" fill="#4a3220" stroke="#d9a54c" stroke-width="2"/>
        <rect x="196" y="86" width="26" height="44" rx="5" transform="rotate(16 196 86)" fill="#2a2e33"/>
        <circle class="seq-muzzle" cx="258" cy="80" r="42" fill="#ffd08a" opacity="0"/></g>
      <g class="seq-holes"><circle cx="86" cy="42" r="7" fill="#120b0a" stroke="#b3262c" stroke-width="3"/><circle cx="150" cy="16" r="5" fill="#120b0a" stroke="#b3262c" stroke-width="2"/><circle cx="212" cy="34" r="8" fill="#120b0a" stroke="#b3262c" stroke-width="3"/></g>
    </svg>`,
  dice: `<svg viewBox="0 0 300 180" class="seq-art seq-art-dice" aria-hidden="true">
      <g class="seq-die seq-die-a"><rect x="66" y="48" width="70" height="70" rx="12" transform="rotate(-14 101 83)" fill="#efe6d2" stroke="#b3262c" stroke-width="4"/><circle cx="86" cy="68" r="6" fill="#7a0f12"/><circle cx="116" cy="98" r="6" fill="#7a0f12"/></g>
      <g class="seq-die seq-die-b"><rect x="160" y="62" width="70" height="70" rx="12" transform="rotate(18 195 97)" fill="#efe6d2" stroke="#b3262c" stroke-width="4"/><circle cx="180" cy="82" r="6" fill="#7a0f12"/><circle cx="195" cy="97" r="6" fill="#7a0f12"/><circle cx="210" cy="112" r="6" fill="#7a0f12"/></g>
      <path class="seq-slash" d="M 120 24 L 150 142 L 190 34" fill="none" stroke="#ff4a3a" stroke-width="5" opacity="0"/>
    </svg>`,
  fight: `<svg viewBox="0 0 300 180" class="seq-art seq-art-fight" aria-hidden="true">
      <g class="seq-glove"><rect x="60" y="58" width="86" height="74" rx="28" fill="#a32026" stroke="#ffd08a" stroke-width="4"/>
        <rect x="132" y="72" width="142" height="42" rx="14" fill="#3a2a1c" stroke="#d9a54c" stroke-width="3"/>
        <path d="M 70 72 q 30 -14 62 0" fill="none" stroke="#f1b6a0" stroke-width="5" opacity="0.5"/></g>
      <g class="seq-impact-lines" stroke="#ffd08a" stroke-width="4" stroke-linecap="round"><path d="M 48 40 l -20 -14"/><path d="M 44 92 l -24 6"/><path d="M 54 140 l -16 20"/></g>
    </svg>`,
  glass: `<svg viewBox="0 0 300 180" class="seq-art seq-art-glass" aria-hidden="true">
      <g class="seq-shards">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M ${60 + i * 28} ${44 + (i % 3) * 18} l 16 4 l -8 30 l -18 -6 Z" fill="#9fe0ff" opacity="0.7" stroke="#e4f7ff" stroke-width="2"/>`).join('')}</g>
      <path class="seq-crack" d="M 30 150 L 110 96 L 160 120 L 232 52 L 280 88" fill="none" stroke="#bfeaff" stroke-width="4"/>
    </svg>`,
  hazard: `<svg viewBox="0 0 300 180" class="seq-art seq-art-hazard" aria-hidden="true">
      <g class="seq-gear"><circle cx="150" cy="90" r="48" fill="none" stroke="#d9a54c" stroke-width="16" stroke-dasharray="18 12"/>
        <circle cx="150" cy="90" r="16" fill="#3a3f45" stroke="#f0cf8e" stroke-width="3"/></g>
      <path class="seq-spark" d="M 46 52 l 48 30 l -34 18 l 68 44" fill="none" stroke="#ffe08a" stroke-width="5"/>
      <circle class="seq-muzzle" cx="132" cy="146" r="28" fill="#ff7a3a" opacity="0"/>
    </svg>`,
  wheel: `<svg viewBox="0 0 300 180" class="seq-art seq-art-wheel" aria-hidden="true">
      <g class="seq-wheel"><circle cx="150" cy="90" r="66" fill="none" stroke="#c8ced6" stroke-width="12" stroke-dasharray="30 14"/><circle cx="150" cy="90" r="18" fill="#d9a54c"/>
        ${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="146" y="24" width="8" height="42" rx="3" fill="#b3262c" transform="rotate(${a} 150 90)"/>`).join('')}</g>
    </svg>`,
  coin: `<svg viewBox="0 0 300 180" class="seq-art seq-art-coin" aria-hidden="true">
      <g class="seq-coin"><circle cx="150" cy="88" r="52" fill="#e0b04a" stroke="#fff1b8" stroke-width="6"/><circle cx="150" cy="88" r="36" fill="none" stroke="#9a6c22" stroke-width="4"/><text x="150" y="103" text-anchor="middle" font-size="46" font-weight="900" fill="#6b4712">$</text></g>
      <path class="seq-slash" d="M 74 120 Q 150 156 228 104" fill="none" stroke="#b3262c" stroke-width="5" opacity="0"/>
    </svg>`,
  mind: `<svg viewBox="0 0 300 180" class="seq-art seq-art-mind" aria-hidden="true">
      <g class="seq-lock"><rect x="86" y="66" width="128" height="86" rx="16" fill="#273a55" stroke="#9ab8ff" stroke-width="4"/>
        <path d="M 118 66 v -20 a 32 32 0 0 1 64 0 v 20" fill="none" stroke="#c8d8ff" stroke-width="12"/>
        ${[118, 150, 182].map((x) => `<circle cx="${x}" cy="108" r="15" fill="#101826" stroke="#8fe6ff" stroke-width="4"/>`).join('')}</g>
    </svg>`,
  velvet: `<svg viewBox="0 0 300 180" class="seq-art seq-art-velvet" aria-hidden="true">
      <path d="M 60 36 L 150 122 L 240 36" fill="none" stroke="#ffd27a" stroke-width="10" stroke-linecap="round"/>
      <path class="seq-slash" d="M 44 44 Q 150 152 256 40" fill="none" stroke="#b3262c" stroke-width="5" opacity="0"/>
      <circle cx="150" cy="132" r="22" fill="#4a0f2f" stroke="#f0cf8e" stroke-width="4"/>
    </svg>`,
  card: `<svg viewBox="0 0 300 180" class="seq-art seq-art-card" aria-hidden="true">
      <g class="seq-card-a"><rect x="72" y="42" width="66" height="94" rx="8" transform="rotate(-14 105 89)" fill="#f4efe2" stroke="#b3262c" stroke-width="3"/><text x="105" y="108" text-anchor="middle" font-size="42" font-weight="900" fill="#b3262c">♠</text></g>
      <g class="seq-card-b"><rect x="142" y="48" width="66" height="94" rx="8" transform="rotate(12 175 95)" fill="#f4efe2" stroke="#b3262c" stroke-width="3"/><text x="175" y="114" text-anchor="middle" font-size="42" font-weight="900" fill="#1b1310">♥</text></g>
    </svg>`,
  house: `<svg viewBox="0 0 300 180" class="seq-art seq-art-house" aria-hidden="true">
      <g class="seq-door-l"><rect x="64" y="28" width="82" height="126" rx="6" fill="#3a0a0a" stroke="#d9a54c" stroke-width="4"/><circle cx="132" cy="94" r="5" fill="#f0cf8e"/></g>
      <g class="seq-door-r"><rect x="154" y="28" width="82" height="126" rx="6" fill="#3a0a0a" stroke="#d9a54c" stroke-width="4"/><circle cx="168" cy="94" r="5" fill="#f0cf8e"/></g>
      <rect class="seq-door-glow" x="140" y="28" width="20" height="126" fill="#ff4a3a" opacity="0"/>
    </svg>`,
};

const VARIANT_LINES = {
  finger: 'The dealer announces the loss. The cleaver comes down toward your left hand.',
  revolver: 'You stay seated. The revolver turns on the table. The cylinder clicks to a stop.',
  gun: 'You stay low. The shot lands in the world around you and the room shakes.',
  dice: 'The dice settle. The house collects its cut from your skin.',
  fight: 'The glove connects. The pit crowd roars as the canvas comes up to meet you.',
  glass: 'The panel gives way under your heel. Shards scatter across the floor.',
  hazard: 'The trap fires. Sparks and broken concrete rain down around the table.',
  wheel: 'The iron wheel bites and stops. The house keeps what it is owed.',
  coin: 'The coin lands on the wrong face. The debt is paid in pain.',
  mind: 'The lock resets. The wrong answer burns its mark into you.',
  velvet: 'The velvet curtain closes. Madame Vey does not look away.',
  card: 'The cards are swept aside. The table records another loss.',
  house: 'The doors open. The dark behind them takes its share.',
};

function sfxFor(variant, phase) {
  try {
    if (phase === 'start') {
      if (variant === 'revolver' || variant === 'wheel') sfx.spin();
      else if (variant === 'house' || variant === 'velvet') sfx.vault();
      else if (variant === 'card' || variant === 'dice') sfx.shuffle();
      else sfx.heartbeat();
    } else if (phase === 'strike') {
      if (variant === 'revolver' || variant === 'gun') (Math.random() < 0.75 ? sfx.gunshot() : sfx.sniper());
      else if (variant === 'finger' || variant === 'glass') sfx.cut();
      else if (variant === 'fight') sfx.hit();
      else if (variant === 'hazard') { sfx.reload(); sfx.hit(); }
      else if (variant === 'coin') sfx.chip();
      else sfx.cut();
    } else if (phase === 'hit') {
      sfx.pain();
    }
  } catch { /* audio can be locked */ }
}

export function playConsequence(stage, gameId, consequence = {}, opts = {}) {
  if (!stage || stage.querySelector('.seq-veil')) return Promise.resolve();
  const variant = variantFor(gameId);
  const theme = themeFor(gameId);
  const accent = '#' + theme.accent.toString(16).padStart(6, '0');
  const g = gamblerFor(gameId);
  const save = getSave();
  const label = consequence?.label || (opts.eliminated ? 'ELIMINATED' : 'CONSEQUENCE');
  const detail = opts.reason || consequence?.effect || VARIANT_LINES[variant] || 'The house collects.';
  const actor = g.short || g.name || 'THE DEALER';
  const savedHand = { ...save, injuries: save.injuries || {}, vip: save.vip || {} };

  const veil = document.createElement('div');
  veil.className = `seq-veil seq-${variant} seq-g-${gameId}`;
  veil.style.setProperty('--seq-accent', accent);
  veil.setAttribute('role', 'dialog');
  veil.setAttribute('aria-label', `Consequence at ${theme.name}`);
  veil.innerHTML = `
    <div class="seq-vignette"></div>
    <div class="seq-top">
      <span class="seq-kicker">IN-WORLD CONSEQUENCE · ${theme.name.toUpperCase()}</span>
      <span class="seq-actor-name">${actor} · ${g.style || 'HOUSE DEALER'}</span>
    </div>
    <div class="seq-stage">
      ${VARIANT_ART[variant] || VARIANT_ART.house}
      <div class="seq-hands">${handSvg('left', savedHand, 'seq-hand-left')}${handSvg('right', savedHand, 'seq-hand-right')}</div>
    </div>
    <div class="seq-copy">
      <div class="seq-title">${label}</div>
      <div class="seq-line">${VARIANT_LINES[variant] || ''}</div>
      <div class="seq-detail">${detail}</div>
    </div>
    <div class="seq-bar"><i></i></div>
    <button type="button" class="seq-skip">CONTINUE</button>
  `;
  stage.appendChild(veil);
  // Force a style flush so the entrance animation always runs.
  void veil.offsetWidth;
  veil.classList.add('live');

  return new Promise((resolve) => {
    let done = false;
    const timers = [];
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      veil.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
      veil.classList.add('out');
      setTimeout(() => veil.remove(), 180);
      resolve();
    };
    const onClick = (e) => { if (e.target.closest('.seq-skip') || e.target === veil) finish(); };
    const onKey = (e) => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') finish(); };
    veil.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
    sfxFor(variant, 'start');
    timers.push(setTimeout(() => { veil.classList.add('strike'); sfxFor(variant, 'strike'); }, 520));
    timers.push(setTimeout(() => { veil.classList.add('hit'); sfxFor(variant, 'hit'); }, 880));
    timers.push(setTimeout(() => veil.classList.add('settle'), 1320));
    timers.push(setTimeout(finish, opts.autoMs ?? 2500));
  });
}
