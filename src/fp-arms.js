// First-person hands rendered from the persistent save: missing fingers, bandages, blood and cuffs.
// Used in the game overlay and in the in-world consequence sequences.

const REMOVAL_ORDER = [4, 3, 2, 1, 0]; // pinky, ring, middle, index, thumb

function fingerMarkup() {
  // Five fingers. Index 0 = thumb, 1 = index, 2 = middle, 3 = ring, 4 = pinky.
  const fingers = [
    { id: 0, x: 30, y: 108, w: 30, h: 62, rx: 14, rot: -34 },
    { id: 1, x: 66, y: 42, w: 29, h: 92, rx: 14, rot: -5 },
    { id: 2, x: 99, y: 24, w: 30, h: 108, rx: 15, rot: 0 },
    { id: 3, x: 133, y: 34, w: 29, h: 98, rx: 14, rot: 4 },
    { id: 4, x: 165, y: 64, w: 25, h: 78, rx: 12, rot: 11 },
  ];
  const gone = new Set(REMOVAL_ORDER.slice(0, Math.min(5, globalThis.__fpLost || 0)));
  // The caller stores the current missing set before building markup.
  return fingers.map((f) => {
    const missing = gone.has(f.id);
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h - 14;
    const stump = `<g class="fp-stump" data-finger="${f.id}" ${missing ? '' : 'opacity="0"'} transform="rotate(${f.rot} ${cx} ${f.y + f.h})">
        <ellipse cx="${cx}" cy="${cy}" rx="${f.w * 0.46}" ry="9" fill="#7a0f12"/>
        <ellipse cx="${cx}" cy="${cy - 2}" rx="${f.w * 0.3}" ry="5" fill="#cf3a36"/>
        <path d="M ${cx} ${cy + 4} q -3 20 2 32" stroke="#7d0c10" stroke-width="4" fill="none" stroke-linecap="round"/>
      </g>`;
    return `${missing ? stump : `<g class="fp-finger" data-finger="${f.id}" transform="rotate(${f.rot} ${cx} ${f.y + f.h})">
        <rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="${f.rx}" fill="url(#fpSkin)" stroke="#82553a" stroke-width="2.5"/>
        <rect x="${f.x + f.w * 0.28}" y="${f.y + 13}" width="${f.w * 0.42}" height="15" rx="7" fill="#f1d5bf" opacity="0.65"/>
      </g>`}`;
  }).join('');
}

export function handSvg(side, save = {}, extraClass = '') {
  const lost = Math.max(0, Math.min(5, Number(save.fingersLost) || 0));
  const prev = globalThis.__fpLost;
  globalThis.__fpLost = side === 'right' ? Math.min(1, Math.max(0, lost - 5)) : lost;
  const hurt = Math.min(3, Number(save.injuries?.hand) || 0);
  const health = Number.isFinite(save.health) ? save.health : 100;
  const blood = Math.max(0, Math.min(1, hurt * 0.28 + (Number(save.playerTrauma?.scars) || 0) * 0.09 + (100 - health) / 180));
  const tux = save.vip?.equipped === 'blood-tux';
  const cuffs = save.vip?.equipped === 'gold-cuffs';
  const cuffFill = tux ? '#68101c' : '#231916';
  const cuffTrim = cuffs ? '#f0cf8e' : tux ? '#9c2530' : '#493126';
  const fingers = fingerMarkup();
  globalThis.__fpLost = prev;
  const skin = side === 'left' ? '#d6a079' : '#c9946c';
  const bandage = hurt > 0 ? `<g class="fp-bandage">
      <rect x="72" y="152" width="124" height="34" rx="9" fill="#e9e1d0" opacity="0.9" transform="rotate(-4 134 169)"/>
      <path d="M82 162 L186 158 M80 174 L188 170" stroke="#bdb19d" stroke-width="2"/>
      <circle cx="152" cy="168" r="8" fill="#a31216" opacity="${Math.min(0.85, hurt * 0.3)}"/>
    </g>` : '';
  const splatter = blood > 0.05 ? `<g class="fp-blood" opacity="${Math.min(0.9, blood)}">
      <circle cx="104" cy="128" r="${8 + hurt * 2}" fill="#851015"/>
      <circle cx="158" cy="146" r="${5 + hurt}" fill="#6d0b10"/>
      <circle cx="88" cy="164" r="4.5" fill="#8f1418"/>
      <path d="M 132 ${140 + hurt * 4} q 3 22 -2 34" stroke="#770d11" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>` : '';
  const left = side === 'left';
  return `<svg class="fp-hand fp-hand-${side} ${extraClass}" viewBox="0 0 260 220" aria-hidden="true" style="--hand-flip:${left ? 1 : -1}">
    <defs>
      <linearGradient id="fpSkin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${skin}"/><stop offset="1" stop-color="#9c6c4b"/>
      </linearGradient>
      <linearGradient id="fpSleeve" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${cuffFill}"/><stop offset="1" stop-color="#120d0c"/>
      </linearGradient>
    </defs>
    <g transform="${left ? '' : 'translate(260 0) scale(-1 1)'}">
      <path d="M 92 220 L 96 176 L 178 176 L 184 220 Z" fill="url(#fpSleeve)" stroke="${cuffTrim}" stroke-width="4"/>
      <path d="M 96 184 L 178 184" stroke="${cuffTrim}" stroke-width="7"/>
      ${cuffs ? `<circle cx="110" cy="198" r="5" fill="#ffe08a"/><circle cx="168" cy="198" r="5" fill="#ffe08a"/>` : ''}
      <path d="M 72 108 Q 68 68 102 62 L 158 60 Q 190 66 186 108 L 180 178 Q 174 198 132 200 Q 86 198 80 176 Z" fill="url(#fpSkin)" stroke="#82553a" stroke-width="3"/>
      <path d="M 102 120 Q 128 134 160 118" fill="none" stroke="#a37454" stroke-width="2.4" opacity="0.75"/>
      <path d="M 98 146 Q 132 160 166 142" fill="none" stroke="#a37454" stroke-width="2.1" opacity="0.6"/>
      ${fingers}
      ${splatter}
      ${bandage}
    </g>
  </svg>`;
}

export function armsHtml(save = {}, cls = '') {
  return `<div class="fp-arms ${cls}">${handSvg('left', save)}${handSvg('right', save)}</div>`;
}

export function updateArmsHost(host, save) {
  if (!host) return;
  host.innerHTML = armsHtml(save, '');
}
