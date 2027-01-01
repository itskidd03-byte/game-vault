// Display settings: screen orientation (auto, portrait, landscape) and pointer mapping.
// Portrait or landscape can be forced by rotating the app when the phone is held the other way.

const KEY = 'gamevault-display-v1';
const ALLOWED = ['auto', 'portrait', 'landscape'];

function readAll() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export function getOrientationPref() {
  const pref = readAll().orientation;
  return ALLOWED.includes(pref) ? pref : 'auto';
}

export function isAppRotated() {
  return Boolean(document.documentElement?.classList.contains('app-rotated'));
}

export function applyOrientation() {
  if (typeof document === 'undefined' || !document.documentElement) return false;
  const pref = getOrientationPref();
  const vw = window.innerWidth || 1;
  const vh = window.innerHeight || 1;
  const phonePortrait = vh >= vw;
  const rotate = (pref === 'portrait' && !phonePortrait) || (pref === 'landscape' && phonePortrait);
  const root = document.documentElement;
  root.dataset.orientation = pref;
  root.classList.toggle('app-rotated', rotate);
  if (rotate) {
    root.style.setProperty('--app-w', `${vh}px`);
    root.style.setProperty('--app-h', `${vw}px`);
  } else {
    root.style.removeProperty('--app-w');
    root.style.removeProperty('--app-h');
  }
  const changed = lastRotated !== null && lastRotated !== rotate;
  lastRotated = rotate;
  if (changed) requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  return rotate;
}

let lastRotated = null;

export function setOrientationPref(pref) {
  if (!ALLOWED.includes(pref)) return;
  const data = { ...readAll(), orientation: pref };
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage blocked */ }
  applyOrientation();
  // Real screen lock only works in fullscreen or installed apps. The CSS rotation is the fallback.
  try {
    const so = screen.orientation;
    if (!so) return;
    if (pref === 'auto') { so.unlock?.(); return; }
    if (document.fullscreenElement && so.lock) so.lock(pref).catch(() => {});
  } catch { /* ignore */ }
}

export function initOrientation() {
  applyOrientation();
  window.addEventListener('resize', () => applyOrientation());
  window.addEventListener('orientationchange', () => applyOrientation());
  window.visualViewport?.addEventListener('resize', () => applyOrientation());
  try {
    const so = screen.orientation;
    if (so?.addEventListener) so.addEventListener('change', () => applyOrientation());
  } catch { /* ignore */ }
}

// Map a pointer event to layout pixels inside a canvas, also when the app is rotated 90 degrees.
export function canvasLocal(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (isAppRotated() && rect.width && rect.height) {
    const w = canvas.clientWidth || rect.height;
    const h = canvas.clientHeight || rect.width;
    return {
      x: ((clientY - rect.top) / rect.height) * w,
      y: ((rect.right - clientX) / rect.width) * h,
      w, h,
    };
  }
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
    w: rect.width || canvas.clientWidth || 1,
    h: rect.height || canvas.clientHeight || 1,
  };
}

// Convert a physical drag delta into layout direction. The app is rotated clockwise by 90 degrees.
export function toAppDelta(dx, dy) {
  if (!isAppRotated()) return { dx, dy };
  return { dx: dy, dy: -dx };
}
