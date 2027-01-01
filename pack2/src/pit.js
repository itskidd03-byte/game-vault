// The Pit — underground arena boxing, grappling and reading the challenger.
import * as state from './state.js';
import { effects, frame, el, intro, result, loseConsequence, consequenceHtml, flashEl, shake, pick } from './exp-common.js';

const DIFFS = [
  { id: 'beginner', label: 'BEGINNER' },
  { id: 'experienced', label: 'EXPERIENCED' },
  { id: 'expert', label: 'EXPERT' },
];
const MOVES = [
  { id: 'jab', label: 'JAB', icon: '👊', hint: 'Fast. 7–11 damage. Costs 8 stamina.' },
  { id: 'hook', label: 'HOOK', icon: '🥊', hint: 'Heavy. 14–20 damage. Costs 16 stamina.' },
  { id: 'grapple', label: 'GRAPPLE', icon: '🤼', hint: 'Big. 18–26 damage. Costs 22 stamina.' },
  { id: 'block', label: 'BLOCK', icon: '🛡️', hint: 'Guard up. Cuts damage hard. +10 stamina.' },
  { id: 'dodge', label: 'DODGE', icon: '💨', hint: 'Slip a JAB or HOOK and counter. Costs 10 stamina.' },
];
const AI_ACTIONS = ['jab', 'hook', 'grapple'];

export function mountPit(stage, ctx) {
  const gameId = 'pit';
  const PAYOUT = state.GAME_INFO[gameId].payout;
  const ui = frame(stage, gameId, `
    <div class="xpit-layout">
      <div class="xpit-arena">
        <div class="xpit-fighter you" id="pit-you">
          <div class="xpit-figure">🤺</div>
          <div class="xpit-name">YOU</div>
          <div class="xhp"><i id="pit-php" style="width:100%"></i></div>
          <div class="xpit-stat" id="pit-php-text">HP 100</div>
          <div class="xbar-mini"><i id="pit-stam" style="width:100%"></i></div>
          <div class="xpit-stat" id="pit-stam-text">STAMINA 100</div>
        </div>
        <div class="xpit-vs">VS</div>
        <div class="xpit-fighter ai" id="pit-ai">
          <div class="xpit-figure">🥊</div>
          <div class="xpit-name" id="pit-ai-name">BRUNO</div>
          <div class="xhp red"><i id="pit-ahp" style="width:100%"></i></div>
          <div class="xpit-stat" id="pit-ahp-text">HP 100</div>
          <div class="xpit-stat" id="pit-intent">—</div>
        </div>
      </div>
      <div class="xbanner" id="pit-banner">Watch the challenger's stance. Read the intent, then choose your move.</div>
      <div class="xpit-actions" id="pit-actions"></div>
      <div class="xcon-slot" id="pit-consequence"></div>
    </div>
  `);
  el(stage, 'pit-ai-name').textContent = ui.gambler.short;

  let diff = 'experienced';
  let active = false, busy = false, turn = 0;
  let playerHP = 100, aiHP = 100, stamina = 100, aiHPScale = 100, aiDmgScale = 1;
  let intent = null; // true AI action this turn
  let shownIntent = null;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function banner(t) { el(stage, 'pit-banner').textContent = t; }
  function paint() {
    el(stage, 'pit-php').style.width = Math.max(0, playerHP) + '%';
    el(stage, 'pit-ahp').style.width = Math.max(0, aiHP) + '%';
    el(stage, 'pit-php-text').textContent = `HP ${Math.max(0, Math.round(playerHP))}`;
    el(stage, 'pit-ahp-text').textContent = `HP ${Math.max(0, Math.round(aiHP))}`;
    el(stage, 'pit-stam').style.width = Math.max(0, stamina) + '%';
    el(stage, 'pit-stam-text').textContent = `STAMINA ${Math.round(stamina)}`;
  }
  function setActions(enabled) {
    el(stage, 'pit-actions').innerHTML = MOVES.map((m) =>
      `<button type="button" class="xpit-move" data-move="${m.id}" ${enabled ? '' : 'disabled'}><b>${m.icon} ${m.label}</b><small>${m.hint}</small></button>`).join('');
  }
  function chooseIntent() {
    const g = ui.gambler;
    const t = g.traits;
    const weights = [t.aggr, 0.5 + t.caution * 0.3, 0.35 + t.bluff * 0.4];
    if (diff === 'beginner') weights[2] *= 0.5;
    if (diff === 'expert') weights[1] *= 1.1;
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    intent = 'jab';
    for (let i = 0; i < 3; i++) { r -= weights[i]; if (r <= 0) { intent = AI_ACTIONS[i]; break; } }
    const readChance = diff === 'beginner' ? 0.4 : diff === 'experienced' ? 0.65 : 0.88;
    shownIntent = Math.random() < readChance ? intent : pick(AI_ACTIONS.filter((a) => a !== intent));
    const label = { jab: 'JAB', hook: 'HOOK', grapple: 'GRAPPLE' }[shownIntent];
    el(stage, 'pit-intent').textContent = Math.random() < 0.18 ? 'RIVAL IS FAKING…' : `STANCE: ${label} INCOMING`;
  }

  function start() {
    active = true; busy = false; turn = 0;
    const fx = effects();
    // Reduced survival capacity: low health means you start with less HP in the Pit.
    playerHP = Math.round(60 + fx.health * 0.4);
    aiHPScale = diff === 'beginner' ? 85 : diff === 'experienced' ? 100 : 120;
    aiDmgScale = diff === 'beginner' ? 0.75 : diff === 'experienced' ? 1 : 1.25;
    aiHP = aiHPScale;
    stamina = 100;
    el(stage, 'pit-consequence').innerHTML = '';
    setActions(true);
    ui.setStatus('ROUND 1');
    el(stage, 'pit-actions').classList.remove('hidden');
    el(stage, 'xbanner');
    chooseIntent();
    banner(`Round 1. ${ui.gambler.short} circles you. Read the stance and pick your move.`);
    paint();
  }

  function resolve(playerMove) {
    if (!active || busy || !intent) return;
    busy = true;
    setActions(false);
    turn++;
    ctx.audio.sfx.click();
    const aiMove = intent;
    let damageToAi = 0, damageToPlayer = 0;
    let log = '';
    const rnd = (a, b) => Math.round(a + Math.random() * (b - a));

    if (playerMove === 'jab' || playerMove === 'hook' || playerMove === 'grapple') {
      const cost = playerMove === 'jab' ? 8 : playerMove === 'hook' ? 16 : 22;
      if (stamina < cost) {
        banner(`Too tired to throw a ${playerMove.toUpperCase()}. You suck air and lose the exchange.`);
        damageToAi = 2;
        stamina = Math.max(0, stamina - 2);
      } else {
        stamina -= cost;
        if (playerMove === 'jab') damageToAi = rnd(7, 11);
        if (playerMove === 'hook') damageToAi = rnd(14, 20);
        if (playerMove === 'grapple') damageToAi = rnd(18, 26);
        // defending against a grapple: striking into it hurts less
        if (aiMove === 'grapple' && playerMove !== 'grapple') damageToAi = Math.round(damageToAi * 0.5);
      }
    } else if (playerMove === 'block') {
      stamina = Math.min(100, stamina + 10);
    } else if (playerMove === 'dodge') {
      stamina = Math.max(0, stamina - 10);
    }

    // AI damage
    let base = aiMove === 'jab' ? rnd(5, 8) : aiMove === 'hook' ? rnd(10, 15) : rnd(13, 19);
    base *= aiDmgScale;
    if (playerMove === 'block') base = base * (aiMove === 'jab' ? 0.35 : aiMove === 'hook' ? 0.2 : 0.35);
    else if (playerMove === 'dodge') {
      if (aiMove === 'grapple') base *= 0.55;
      else { base = 0; damageToAi += rnd(6, 9); } // slip and counter
    } else if (playerMove === 'grapple' && aiMove === 'jab') base *= 0.45;
    else if (playerMove === 'grapple' && aiMove === 'hook') base *= 0.75;
    damageToPlayer = Math.round(base);

    if (playerMove === 'block') log = `${ui.gambler.short} throws a ${aiMove.toUpperCase()}. You block most of it.`;
    else if (playerMove === 'dodge') log = aiMove === 'grapple' ? `You try to slip the GRAPPLE. It catches you on the hip.` : `You slip the ${aiMove.toUpperCase()} and crack back with a counter.`;
    else log = `You land a ${playerMove.toUpperCase()} (${damageToAi}). ${ui.gambler.short} answers with a ${aiMove.toUpperCase()} (${damageToPlayer}).`;

    aiHP -= damageToAi;
    playerHP -= damageToPlayer;
    stamina = Math.min(100, stamina + 6);
    paint();
    banner(log);
    if (damageToAi > 0) { flashEl(el(stage, 'pit-ai'), 'hit', 280); ctx.audio.sfx.cut?.() || ctx.audio.sfx.click(); }
    if (damageToPlayer > 0) { flashEl(el(stage, 'pit-you'), 'hit', 280); shake(stage, 180); }
    ui.setStatus(`ROUND ${turn + 1}`);

    later(() => {
      if (!active) return;
      if (aiHP <= 0) return finish(true);
      if (playerHP <= 0) return finish(false);
      busy = false;
      chooseIntent();
      setActions(true);
      banner(`Round ${turn + 1}. ${ui.gambler.short} is breathing hard. Read the stance and choose your move.`);
    }, 850);
  }

  function finish(won) {
    active = false; busy = false;
    setActions(false);
    if (won) {
      ctx.audio.sfx.win();
      ctx.record(gameId, true, PAYOUT);
      banner('KNOCKOUT! The challenger drops to the canvas.');
      ui.setStatus('KNOCKOUT');
      later(() => result(stage, ui, {
        gameId, won: true, heading: 'KNOCKOUT IN THE PIT', payout: PAYOUT,
        text: `${ui.gambler.short} hits the canvas in round ${turn}. ${ui.gambler.loseLine}`, onAgain: () => start(),
      }), 900);
    } else {
      ctx.audio.sfx.lose?.();
      ctx.audio.sfx.cut?.();
      const c = loseConsequence(gameId, 2);
      el(stage, 'pit-consequence').innerHTML = consequenceHtml(c);
      ctx.record(gameId, false, 0);
      banner('You hit the canvas. The pit crowd roars for the other fighter.');
      ui.setStatus('KNOCKED OUT');
      later(() => result(stage, ui, {
        gameId, won: false, eliminated: true, heading: 'KNOCKED OUT',
        text: `${ui.gambler.winLine} The pit spits you out with new bruises.`, consequence: c, onAgain: () => start(),
      }), 1100);
    }
  }

  el(stage, 'pit-actions').addEventListener('click', (e) => {
    const b = e.target.closest('.xpit-move');
    if (b && !b.disabled) resolve(b.dataset.move);
  });

  intro(stage, ui, {
    gameId,
    text: 'Fight a best-of-brawl against Bruno in the Pit. Each turn shows a hint about his stance. JAB, HOOK and GRAPPLE deal damage and cost stamina. BLOCK cuts incoming damage. DODGE slips strikes and counters, but grapples still catch you. Low health starts you with less HP.',
    rules: '<b>Win fight:</b> +$200 · <b>Knocked out:</b> fictional injury + elimination',
    diffs: DIFFS, initialDiff: diff, onDiff: (d) => { diff = d; },
    onStart: () => start(),
  });

  return () => { active = false; timers.forEach(clearTimeout); };
}
