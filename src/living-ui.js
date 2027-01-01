// UI for Expansion 3: the living house dashboard and the new interactive rooms.
// All actions flow through living.js so game state and saves stay consistent.
import * as state from './state.js';
import * as living from './living.js';

const TABS = [
  ['overview', 'FLOOR'],
  ['people', 'PEOPLE'],
  ['economy', 'ECONOMY'],
  ['story', 'STORY'],
  ['bar', 'THE BAR'],
  ['surveillance', 'SURVEILLANCE'],
  ['owner', "OWNER'S OFFICE"],
  ['maintenance', 'MAINTENANCE'],
  ['records', 'RECORDS'],
  ['achievements', 'ACHIEVEMENTS'],
];

const ROOM_ACTIONS = {
  bar: ['RUMOR', 'DRINK'],
  surveillance: ['WATCH', 'TAPE'],
  owner: ['AUDIENCE'],
  maintenance: ['EXPLORE'],
};

function bar(v) {
  const v2 = Math.max(0, Math.min(100, Math.round(v || 0)));
  const cls = v2 >= 70 ? 'good' : v2 >= 40 ? 'mid' : 'bad';
  return `<span class="living-bar"><i class="${cls}" style="width:${v2}%"></i></span><b>${v2}%</b>`;
}

function money(n) { return state.formatMoney(Math.round(n || 0)); }

function relLabel(v) {
  if (v >= 25) return 'FRIENDLY';
  if (v >= 8) return 'WARM';
  if (v <= -25) return 'HOSTILE';
  if (v <= -8) return 'GRUDGE';
  return 'NEUTRAL';
}

function statusPill(ok, yes = 'OPEN', no = 'LOCKED') {
  return `<span class="living-pill ${ok ? 'ok' : 'locked'}">${ok ? yes : no}</span>`;
}

export function createLivingUI({ toast, sync } = {}) {
  let overlay = document.getElementById('living-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'living-overlay';
    overlay.className = 'living-screen hidden';
    document.getElementById('app')?.appendChild(overlay);
  }
  overlay.innerHTML = `
    <div class="living-card">
      <div class="living-head">
        <div>
          <div class="kicker">EXPANSION 3 · THE LIVING HOUSE</div>
          <h2 id="living-title">THE HOUSE</h2>
          <div class="living-sub" id="living-sub"></div>
        </div>
        <div class="living-head-right">
          <div class="wallet-chip"><span class="wallet-label">CASH</span><span id="living-cash">$50</span></div>
          <button class="btn-outline" id="living-close" type="button">BACK TO THE FLOOR</button>
        </div>
      </div>
      <div class="living-tabs" id="living-tabs"></div>
      <div class="living-message hidden" id="living-message"></div>
      <div class="living-body" id="living-body"></div>
    </div>
  `;
  const bodyEl = overlay.querySelector('#living-body');
  const tabsEl = overlay.querySelector('#living-tabs');
  const msgEl = overlay.querySelector('#living-message');
  const titleEl = overlay.querySelector('#living-title');
  const subEl = overlay.querySelector('#living-sub');
  const cashEl = overlay.querySelector('#living-cash');

  let active = 'overview';
  let openState = false;
  let message = '';

  overlay.querySelector('#living-close').addEventListener('click', () => close());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  window.addEventListener('keydown', (e) => { if (openState && e.code === 'Escape') close(); });

  function setMessage(text) {
    message = text || '';
    msgEl.textContent = message;
    msgEl.classList.toggle('hidden', !message);
  }

  function open(tab = 'overview') {
    openState = true;
    active = TABS.some(([id]) => id === tab) ? tab : 'overview';
    overlay.classList.remove('hidden');
    message = '';
    render();
  }

  function close() {
    openState = false;
    overlay.classList.add('hidden');
    if (window.hubStandUp) window.hubStandUp();
    sync?.();
  }

  function isOpen() { return openState; }

  function act(room, action) {
    let res;
    if (room === 'bar' && action === 'RUMOR') res = living.interact('bar', 'rumor');
    else if (room === 'bar' && action === 'DRINK') res = living.interact('bar', 'drink');
    else if (room === 'surveillance' && action === 'WATCH') res = living.interact('surveillance', 'watch');
    else if (room === 'surveillance' && action === 'TAPE') res = living.interact('surveillance', 'tape');
    else if (room === 'owner' && action === 'AUDIENCE') res = living.interact('owner', 'audience');
    else if (room === 'maintenance' && action === 'EXPLORE') res = living.interact('maintenance', 'explore');
    if (res) {
      if (res.locked) { setMessage(res.text); }
      else if (res.ok) {
        const text = res.text || res.line || 'Done.';
        const clueId = typeof res.clue === 'string' ? res.clue : res.clue?.id || null;
        setMessage(clueId ? `${text}\n\nCLUE ADDED: ${living.CLUE_DEFS.find((c) => c.id === clueId)?.title || clueId}` : text);
        toast?.(living.clampText(text, 130), 3200);
      } else {
        setMessage(res.text || 'Nothing happens.');
      }
      render();
      sync?.();
    }
  }

  function talk(id) {
    const res = living.talkTo(id);
    if (!res) return;
    setMessage(`${res.npc.name}: ${res.line}`);
    toast?.(`${res.npc.short}: ${living.clampText(res.line, 100)}`, 3400);
    render();
    sync?.();
  }

  function loan(kind) {
    let res;
    if (kind === 'borrow50') res = living.takeLoan(50);
    else if (kind === 'borrow100') res = living.takeLoan(100);
    else if (kind === 'repay25') res = living.repayLoan(25);
    else if (kind === 'repayall') res = living.repayLoan(living.debtInfo().total);
    if (!res) return;
    if (res.ok) {
      const text = kind.startsWith('borrow')
        ? `You signed a house marker for $${res.loan.principal}. You owe $${res.loan.remaining} in 5 minutes.`
        : `You paid $${res.paid} back. Remaining debt: $${res.remaining}.`;
      setMessage(text);
      toast?.(living.clampText(text, 130), 2800);
    } else {
      setMessage(res.reason || 'The house refuses.');
    }
    render();
    sync?.();
  }

  function tabIcon(t) { return t === 'overview' ? 'FLOOR' : t === 'achievements' ? 'AWARDS' : t === 'surveillance' ? 'CAMERAS' : t; }

  function renderTabs() {
    tabsEl.innerHTML = TABS.map(([id, label]) => `<button type="button" class="living-tab ${active === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('');
    tabsEl.querySelectorAll('.living-tab').forEach((b) => b.addEventListener('click', () => { active = b.dataset.tab; message = ''; render(); }));
  }

  function renderOverview(L, sv, stat) {
    const ev = L.activeEvent;
    const eventHtml = ev ? `<div class="living-event-card">
        <div class="kicker">LIVE EVENT · ${living.eventDef(ev.defId)?.type?.toUpperCase() || 'INCIDENT'}</div>
        <h3>${ev.title}</h3><p>${ev.text}</p>
        <div class="living-small">Time left: ${Math.max(0, Math.ceil((ev.endsAt - Date.now()) / 1000))}s</div>
      </div>` : `<div class="living-event-card quiet"><div class="kicker">LIVE FLOOR</div><h3>THE HOUSE IS QUIET FOR NOW</h3><p>Dealers work. Gamblers drift between tables. The next incident is already forming in the dark.</p></div>`;
    const rooms = living.ROOM_IDS.map((id) => {
      const r = L.rooms[id];
      const meta = living.ROOM_META[id];
      const visited = L.roomsVisited.includes(id);
      return `<div class="living-room ${r.closed ? 'closed' : ''}">
        <div class="living-room-top"><b>${meta.name}</b>${visited ? statusPill(!r.closed, 'OPEN', 'CLOSED') : '<span class="living-pill dim">UNVISITED</span>'}</div>
        <div class="living-room-loc">${meta.room} · population ${r.population} · games ${r.activeGames} · matches ${r.matches}</div>
        <div class="living-metric"><span>CONDITION</span>${bar(r.condition)}</div>
        <div class="living-metric"><span>CLEANLINESS</span>${bar(r.cleanliness)}</div>
      </div>`;
    }).join('');
    return `
      ${eventHtml}
      <div class="living-stats">
        <div><span>PEOPLE ON FLOOR</span><b>${stat.present} / ${L.npcs.length}</b></div>
        <div><span>ACTIVE AI GAMES</span><b>${stat.activeGames}</b></div>
        <div><span>REPUTATION</span><b>${stat.reputation.title}</b></div>
        <div><span>KNOWN BY</span><b>${stat.reputation.known} people</b></div>
        <div><span>HOUSE DEBT</span><b class="${stat.debt.total > 0 ? 'warn' : ''}">$${stat.debt.total}</b></div>
        <div><span>STORY</span><b>CH. ${stat.chapter} · ${stat.clues}/${stat.totalClues} CLUES</b></div>
        <div><span>VISITS</span><b>${stat.visits}</b></div>
        <div><span>LOANS TAKEN</span><b>${L.tendencies.loansTaken || 0}</b></div>
      </div>
      <h3 class="living-section">ROOMS THAT REMEMBER</h3>
      <div class="living-rooms">${rooms}</div>
      <div class="living-tip">Press <b>E</b> near THE BAR, SURVEILLANCE, OWNER'S OFFICE or MAINTENANCE in the hub to enter those rooms. Closed rooms reopen when the incident ends.</div>
    `;
  }

  function renderPeople(L, sv) {
    const present = L.npcs.filter((n) => n.present).sort((a, b) => (b.memory.known ? 1 : 0) - (a.memory.known ? 1 : 0));
    const away = L.npcs.filter((n) => !n.present && (n.memory.known || ['stranger', 'iva', 'gault'].includes(n.id)));
    const rep = living.reputationInfo(sv);
    const card = (n) => {
      const memory = n.memory;
      const rec = memory.playerWins + memory.playerLosses;
      const memLine = rec > 0
        ? `REMEMBERS YOU · YOU ${memory.playerWins}W-${memory.playerLosses}L`
        : n.memory.known ? 'HAS MET YOU' : 'DOES NOT KNOW YOU';
      return `<div class="living-person ${n.present ? '' : 'away'}">
        <div class="living-avatar">${(n.short || '?').slice(0, 1)}</div>
        <div class="living-person-main">
          <div class="living-person-top"><b>${n.name}</b><span class="living-role">${n.role}</span></div>
          <div class="living-person-sub">${n.traits.join(' · ')} · ${n.mood.toUpperCase()} · relationship ${relLabel(n.relationship)}</div>
          <div class="living-person-sub">Favorite: ${n.gameName} · Style: ${n.style} · Skill ${Math.round(n.skill * 100)}% · Purse ${money(n.money)}</div>
          <div class="living-person-mem">${memLine}${memory.lastSaw ? ` · SAW: ${memory.lastSaw}` : ''}${memory.lastResult ? ` · LAST: ${String(memory.lastGame).toUpperCase()} ${memory.lastResult === 'player-win' ? '(YOU WON)' : '(YOU LOST)'}` : ''}</div>
        </div>
        <div class="living-person-actions">
          ${n.present ? `<span class="living-pill dim">${n.activity.toUpperCase()}</span>` : '<span class="living-pill dim">AWAY</span>'}
          <button type="button" class="btn-outline small" data-talk="${n.id}">TALK</button>
        </div>
      </div>`;
    };
    return `
      <div class="living-two">
        <div><h3 class="living-section">ON THE FLOOR (${present.length})</h3>${present.map(card).join('')}</div>
        <div><h3 class="living-section">KNOWN OFF THE FLOOR (${away.length})</h3>${away.length ? away.map(card).join('') : '<div class="living-empty">Nobody you know is away right now.</div>'}
          <div class="living-tip">${rep.easyTarget ? 'People see you as easy money. Win a few hands to change their minds.' : 'Your reputation: ' + rep.title + '. NPCs remember wins, losses and how you play.'}</div>
        </div>
      </div>
    `;
  }

  function renderEconomy(L, sv, stat) {
    const debt = living.debtInfo();
    const top = [...L.npcs].sort((a, b) => b.money - a.money).slice(0, 12);
    const loanHtml = debt.loans.length ? debt.loans.map((l) => `<div class="living-loan ${l.overdue ? 'overdue' : ''}">
      <span>${l.overdue ? 'OVERDUE' : 'OPEN'} MARKER · borrowed $${l.principal} · fee $${l.fee}</span>
      <b>OWE $${l.remaining}</b>
      <small>${l.overdue ? 'Collector is looking for you' : `Due in ${Math.max(0, Math.ceil((l.dueAt - Date.now()) / 1000))}s`}</small>
    </div>`).join('') : '<div class="living-empty">No open house markers. You owe nothing.</div>';
    return `
      <div class="living-stats">
        <div><span>YOUR CASH</span><b>${money(sv.money)}</b></div>
        <div><span>YOUR DEBT</span><b class="${debt.total ? 'warn' : ''}">$${debt.total}</b></div>
        <div><span>CASINO REVENUE</span><b>${money(L.economy.casinoRevenue)}</b></div>
        <div><span>TABLE TAKE</span><b>${money(L.economy.tableTake)}</b></div>
        <div><span>DEALER WAGES</span><b>${money(L.economy.dealerWages)}</b></div>
        <div><span>NPC MATCHES</span><b>${L.economy.npcMatches || 0}</b></div>
        <div><span>NPC MONEY TOTAL</span><b>${money(L.economy.npcMoneyTotal)}</b></div>
        <div><span>OTHER PLAYERS</span><b>${L.npcs.length} identities</b></div>
      </div>
      <div class="living-two">
        <div>
          <h3 class="living-section">HOUSE LOANS</h3>
          <div class="living-copy">The house lends fast. A $50 marker carries a $10 fee and comes due in five minutes. Miss the deadline and the debt grows 15% and Iva the collector starts looking for you.</div>
          <div class="living-actions">
            <button type="button" class="btn-primary" data-loan="borrow50">BORROW $50 (OWE $60)</button>
            <button type="button" class="btn-outline" data-loan="borrow100">BORROW $100 (OWE $120)</button>
            <button type="button" class="btn-outline" data-loan="repay25">REPAY $25</button>
            <button type="button" class="btn-outline gold" data-loan="repayall">REPAY ALL ($${debt.total})</button>
          </div>
          ${loanHtml}
        </div>
        <div>
          <h3 class="living-section">NPC FORTUNES</h3>
          <div class="living-fortune-list">${top.map((n) => {
            const cls = n.money >= 1500 ? 'rich' : n.money <= 80 ? 'broke' : 'mid';
            return `<div class="living-fortune"><span>${n.name}</span><small>${n.role}</small><b class="${cls}">${money(n.money)}</b></div>`;
          }).join('')}</div>
          <div class="living-tip">Gamblers go broke, high rollers spend, dealers earn wages and the house keeps its edge from real simulated matches.</div>
        </div>
      </div>
    `;
  }

  function renderStory(L) {
    const clues = living.CLUE_DEFS.map((c) => {
      const has = L.story.clues.includes(c.id);
      return `<div class="living-clue ${has ? 'found' : ''}">
        <div class="living-clue-top"><b>${has ? c.title : '???'}</b><span>${has ? c.where : 'UNDISCOVERED'}</span></div>
        <p>${has ? c.text : 'Find this clue in the casino.'}</p>
      </div>`;
    }).join('');
    const cases = L.story.cases.map((c) => `<div class="living-case">
      <div><b>${c.name}</b><span class="living-pill ${c.status === 'missing' ? 'locked' : 'bad'}">${c.status.toUpperCase()}</span></div>
      <small>Last seen: ${c.last}</small><p>${c.note}</p>
    </div>`).join('');
    return `
      <div class="living-two">
        <div>
          <h3 class="living-section">${['', 'THE MISSING LIST', 'THE HOUSE IS WATCHING', 'THE OWNER', 'THE BASEMENT'][Math.min(4, L.story.chapter)]}</h3>
          <div class="living-copy">
            ${L.story.chapter === 1 ? 'Gamblers vanish from the floor. Find two clues about the house to get the Owner\'s attention.' : ''}
            ${L.story.chapter === 2 ? 'You have enough pieces to look dangerous. Visit the Owner\'s Office in the north-east corner and demand an audience.' : ''}
            ${L.story.chapter === 3 ? 'The Owner gave you a brass key. The sealed Maintenance door near the Medical Bay is open. The double agent M. waits somewhere on the floor.' : ''}
            ${L.story.chapter >= 4 ? 'You found the abandoned basement and the 1987 maintenance log. The recording says the forgotten table opens when the house is quiet.' : ''}
          </div>
          <div class="living-story-flags">
            <span>OWNER MET: ${L.story.flags.ownerMet ? 'YES' : 'NO'}</span>
            <span>BASEMENT: ${L.story.flags.basementUnlocked ? 'UNLOCKED' : 'SEALED'}</span>
            <span>DOUBLE AGENT: ${L.story.flags.doubleAgentFound ? 'FOUND' : 'UNKNOWN'}</span>
            <span>SECRET INVITE: ${L.story.flags.secretInvite ? 'YES' : 'NO'}</span>
          </div>
          <h3 class="living-section">THE MISSING GAMBLERS</h3>
          <div class="living-cases">${cases}</div>
        </div>
        <div>
          <h3 class="living-section">CLUES (${L.story.clues.length}/${living.CLUE_DEFS.length})</h3>
          <div class="living-clues">${clues}</div>
        </div>
      </div>
    `;
  }

  function renderRoom(L, sv, roomId) {
    const r = L.rooms[roomId];
    const closed = r?.closed;
    if (roomId === 'bar') {
      const barStaff = L.npcs.filter((n) => n.present && (n.loc === 'bar' || n.loc === 'barSpot'));
      return `
        <div class="living-roombanner bar"><div class="kicker">CASINO BAR</div><h3>THE BAR</h3><p>Smoke, copper ice and low voices. Every rumor in the house passes through this counter. The bartender hears everything. M. sits in the corner when he wants to be found.</p></div>
        <div class="living-actions">
          <button type="button" class="btn-primary" data-room="bar" data-act="RUMOR">ASK FOR A RUMOR</button>
          <button type="button" class="btn-outline" data-room="bar" data-act="DRINK">ORDER A DRINK ($5)</button>
        </div>
        <div class="living-tip">Rumors can uncover clues about missing gamblers, the Owner and the double agent. You can also take or repay a house marker in the ECONOMY tab.</div>
        <h3 class="living-section">PEOPLE AT THE BAR (${barStaff.length})</h3>
        ${barStaff.length ? barStaff.map((n) => `<div class="living-person"><div class="living-avatar">${n.short.slice(0, 1)}</div><div class="living-person-main"><b>${n.name}</b><div class="living-person-sub">${n.role} · ${n.traits.join(' · ')}</div></div><button type="button" class="btn-outline small" data-talk="${n.id}">TALK</button></div>`).join('') : '<div class="living-empty">The bar is empty for the moment.</div>'}
      `;
    }
    if (roomId === 'surveillance') {
      const feeds = living.ROOM_IDS.slice(0, 10).map((id) => {
        const rr = L.rooms[id];
        return `<div class="living-feed ${rr.closed ? 'off' : ''}"><div class="living-feed-head"><span>CAM ${id.toUpperCase()}</span><b>${rr.closed ? 'LOCKED' : rr.population + ' PRESENT'}</b></div><div class="living-feed-body">${rr.activeGames || 0} active game${rr.activeGames === 1 ? '' : 's'} · condition ${rr.condition}%</div></div>`;
      }).join('');
      const lastInc = L.incidents.slice(0, 10).map((i) => `<div class="living-incident"><span>${new Date(i.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><p>${i.text}</p></div>`).join('');
      return `
        <div class="living-roombanner surveillance"><div class="kicker">SURVEILLANCE CONTROL ROOM</div><h3>MONITOR WALL</h3><p>A wall of green monitors shows every table, hallway and doorway. Some feeds show rooms that are not on the plans. Every incident here is written into the house record.</p></div>
        <div class="living-actions">
          <button type="button" class="btn-primary" data-room="surveillance" data-act="WATCH">WATCH LIVE AI TABLES</button>
          <button type="button" class="btn-outline gold" data-room="surveillance" data-act="TAPE">REPLAY TAPE 04</button>
        </div>
        <div class="living-tip">Watching AI matches counts toward THE OBSERVER hidden achievement. Tape 04 is a clue.</div>
        <div class="living-feeds">${feeds}</div>
        <h3 class="living-section">INCIDENT HISTORY</h3>
        <div class="living-incidents">${lastInc || '<div class="living-empty">No incidents recorded yet.</div>'}</div>
      `;
    }
    if (roomId === 'owner') {
      const unlocked = living.ownerUnlocked();
      const met = L.story.flags.ownerMet;
      return `
        <div class="living-roombanner owner"><div class="kicker">NORTH-EAST CORRIDOR</div><h3>OWNER'S OFFICE</h3><p>A black door with a brass plate. The room behind it has a desk, locked drawers and a chair that is always warm.</p></div>
        ${!unlocked ? `<div class="living-locked"><b>THE DOOR IS LOCKED</b><p>Find at least 2 clues about the house first. You have ${L.story.clues.length}/2. Ask at the Bar or inspect Surveillance.</p></div>` : ''}
        ${unlocked ? `<div class="living-copy">${met ? 'The Owner sits behind the desk. "The basement is open to you. Do not touch the old tables."' : 'The lock clicks before you touch it. The Owner is waiting behind the desk. He wants to see what you do with what you know.'}</div>
          <div class="living-actions"><button type="button" class="btn-primary" data-room="owner" data-act="AUDIENCE">${met ? 'SPEAK TO THE OWNER AGAIN' : 'DEMAND AN AUDIENCE'}</button></div>
          ${met ? `<div class="living-tip">The brass key opened the Maintenance door near the Medical Bay. The double agent M. hides in the crowd on the floor.</div>` : ''}` : ''}
      `;
    }
    if (roomId === 'maintenance') {
      const unlocked = L.story.flags.basementUnlocked;
      const found = L.story.flags.basementFound;
      return `
        <div class="living-roombanner maintenance"><div class="kicker">SERVICE CORRIDOR</div><h3>MAINTENANCE BASEMENT</h3><p>A rusty steel door under the pipes. Cold air breathes out from below. Old cables run into the dark.</p></div>
        ${!unlocked ? `<div class="living-locked"><b>SEALED FROM THE INSIDE</b><p>The lock is rusted and old. A brass keyhole waits beneath the grime. You need the key from the Owner\'s Office.</p></div>` : ''}
        ${unlocked ? `<div class="living-copy">${found ? 'Abandoned tables sit in the dust. A reel-to-reel recorder loops a voice that says your name. The 1987 log is open on a crate.' : 'The door opens with the brass key. Stairs lead down to abandoned tables, old equipment and a recording that is still playing.'}</div>
          <div class="living-actions"><button type="button" class="btn-primary" data-room="maintenance" data-act="EXPLORE">${found ? 'SEARCH THE BASEMENT AGAIN' : 'DESCEND INTO THE BASEMENT'}</button></div>
          ${found ? `<div class="living-tip">GHOST unlocked. The recording mentions a forgotten table that opens when the house is quiet.</div>` : ''}` : ''}
      `;
    }
    return '';
  }

  function renderRecords(L, sv, stat) {
    const news = L.news.map((n) => `<div class="living-news"><div><span>${new Date(n.t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span><b>${n.title}</b></div><p>${n.text}</p></div>`).join('');
    const hist = (sv.history || []).slice(0, 12).map((h) => `<div class="living-history"><b>${h.game}</b><span>${h.outcome}</span><small>${h.record}</small></div>`).join('');
    return `
      <div class="living-two">
        <div>
          <h3 class="living-section">HOUSE NEWSPAPER</h3>
          <div class="living-newslist">${news || '<div class="living-empty">No news yet. Step onto the floor.</div>'}</div>
        </div>
        <div>
          <h3 class="living-section">YOUR RECORD</h3>
          <div class="living-stats compact">
            <div><span>WINS</span><b>${stat.reputation.wins}</b></div>
            <div><span>LOSSES</span><b>${stat.reputation.losses}</b></div>
            <div><span>REPUTATION</span><b>${stat.reputation.points} pts · ${stat.reputation.title}</b></div>
            <div><span>PEOPLE WHO KNOW YOU</span><b>${stat.reputation.known}</b></div>
            <div><span>AI MATCHES WATCHED</span><b>${L.watchedMatches || 0}</b></div>
            <div><span>VISITS</span><b>${L.visits}</b></div>
          </div>
          <h3 class="living-section">HISTORY WALL MATCHES</h3>
          <div class="living-historylist">${hist || '<div class="living-empty">No matches recorded yet.</div>'}</div>
        </div>
      </div>
    `;
  }

  function renderAchievements(L) {
    const cards = living.ACHIEVEMENTS.map((a) => {
      const got = L.achievements.find((x) => x.id === a.id);
      const hidden = a.secret && !got;
      return `<div class="living-ach ${got ? 'got' : ''}">
        <div class="living-ach-mark">${got ? '★' : hidden ? '?' : '☆'}</div>
        <div><b>${got ? a.name : hidden ? 'HIDDEN ACHIEVEMENT' : a.name}</b><p>${hidden ? 'Keep exploring the house to reveal this.' : a.desc}</p>${got ? `<small>Unlocked ${new Date(got.t).toLocaleDateString()}</small>` : ''}</div>
      </div>`;
    }).join('');
    return `
      <div class="living-copy">Achievements are permanent. Hidden ones reveal themselves when you trigger them.</div>
      <div class="living-achs">${cards}</div>
      <div class="living-tip">Unlocked ${L.achievements.length} of ${living.ACHIEVEMENTS.length} achievements.</div>
    `;
  }

  function render() {
    if (!openState) return;
    const sv = state.getSave();
    const L = living.ensure(sv);
    const stat = living.status(sv);
    titleEl.textContent = active === 'overview' ? 'THE HOUSE' : (TABS.find(([id]) => id === active)?.[1] || 'THE HOUSE');
    subEl.textContent = `${stat.present} on the floor · ${stat.activeGames} active AI game${stat.activeGames === 1 ? '' : 's'} · ${stat.reputation.title} · ${stat.visits} visit${stat.visits === 1 ? '' : 's'}`;
    cashEl.textContent = money(sv.money);
    renderTabs();
    if (active === 'overview') bodyEl.innerHTML = renderOverview(L, sv, stat);
    else if (active === 'people') bodyEl.innerHTML = renderPeople(L, sv);
    else if (active === 'economy') bodyEl.innerHTML = renderEconomy(L, sv, stat);
    else if (active === 'story') bodyEl.innerHTML = renderStory(L);
    else if (['bar', 'surveillance', 'owner', 'maintenance'].includes(active)) bodyEl.innerHTML = renderRoom(L, sv, active);
    else if (active === 'records') bodyEl.innerHTML = renderRecords(L, sv, stat);
    else if (active === 'achievements') bodyEl.innerHTML = renderAchievements(L);
    bind();
  }

  function bind() {
    bodyEl.querySelectorAll('[data-talk]').forEach((b) => b.addEventListener('click', () => talk(b.dataset.talk)));
    bodyEl.querySelectorAll('[data-loan]').forEach((b) => b.addEventListener('click', () => loan(b.dataset.loan)));
    bodyEl.querySelectorAll('[data-room]').forEach((b) => b.addEventListener('click', () => act(b.dataset.room, b.dataset.act)));
  }

  return { open, close, isOpen, render, update: render };
}
