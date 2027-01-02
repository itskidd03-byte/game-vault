# GAME VAULT: VICIOUS CONSEQUENCES

A first-person 3D horror gambling simulator inside a living underground casino. You start with $50 in nine connected vault rooms. You walk the basement as a real character with visible arms, hands, legs and feet. You sit at physical tables across from human-looking dealers and gamblers. Every game room has its own themed 3D set, lighting and animated 3D model. Every game is free to play. Before any table you can add an optional wager: win and take your stake back plus the same amount again, lose and the stake is gone. Then descend into the Underground Wing: 14 harder rooms, one shared consequence engine, a medical bay and a VIP lounge.

The casino remembers. Every loss has its own in-world consequence sequence. Lost fingers change your actual hand model and stay lost. Blood, severed fingers, dropped shoes, bullet holes, broken props, cards, chips, dice and covered bodies remain as real 3D objects in the hub. NPCs look at them and react, a cleaner sometimes clears a spot and leaves a faint trace, and the history wall in the entrance hallway keeps a portrait of every gambler, including you.

Fictional casino consequences only. No real weapons, no real harm. Every injury and elimination is a stylized video-game effect.

## Play

Open the live game: https://itskidd03-byte.github.io/game-vault/

## Install as an app

Game Vault is a downloadable web app. Install it on your phone or computer:

- **Android or desktop:** press **INSTALL APP** on the start screen or in **SETTINGS**, or choose **Install app** in the browser menu.
- **iPhone or iPad:** tap **Share**, then **Add to Home Screen**.
- **If no install button appears:** open the browser menu and choose **Install app** or **Add to Home Screen**.

After install, the game opens from your home screen or app list, fills the screen, and works offline. Your save stays on the device. To get a new version, press **UPDATE TO LATEST VERSION** in **SETTINGS**.

1. Click **ENTER THE VAULT**.
2. Walk in first person. Use **WASD** or arrows, hold **Shift** to run, drag to look, and press **E** near a table to sit down. Clicking a label or table also walks you in and sits you down. Press **V** or **INSPECT** to switch to third-person inspection of your body, injuries and clothes.
3. Your hands are always visible. Lost fingers, bandages, blood and brass knuckles carry over between sessions. Visit the **MEDICAL BAY** or reset progress to heal.
4. The **CASINO MEMORY** panel shows active remnants, cleaned spots, floor cleanliness and history entries.
5. On the wager screen, pick **FREE PLAY** or stake an optional wager ($5, $10, $25, $50 or all your cash). A win returns the stake and adds the same amount again. A loss keeps the stake. Leaving early refunds an unsettled stake.
6. Open **GAMES** for seven tabs: **THE VAULT**, **UNDERGROUND · 14 GAMES**, **MIND ROOM · 15**, **MONEY ROOM · 15**, **TOURNAMENTS + HOUSE**, **VIP LOUNGE** and **MEDICAL BAY**. The 3D hub is a walkable basement with nine connected vault rooms: Entrance Vault, Central Hall, North Vault, Mind Room, Money Room, Underground Wing, Sniper Range, Medical Bay and VIP Lounge. Walk through the open doorways and interact with the table in each room; every table opens its game or that room's game board.
7. In **Execution Chess**, click your soldier and then a green square. When the move captures a piece, the view switches to first person: aim at the target and click or press **FIRE** to win the capture.
8. Every room opens with its own 3D showcase: a themed room set, animated 3D model, a human opponent and your own first-person hands. Click or drag the model to spin it.

## Living casino and persistent aftermath

- **Character:** fully modeled low-poly human with walking, running, sitting, standing, looking, idle breathing and reactions. First-person camera with visible 3D arms and hands, plus legs and feet below. Third-person inspection mode shows the whole character.
- **Tables:** approach a station, get the prompt, sit through a chair and camera transition, play with the dealer physically present, then stand up and return to the hub.
- **Consequence engine:** every game has its own animated sequence (finger cleaver, revolver cylinder, gunshot, dice, fight, glass, hazard, iron wheel, coin, mind lock, velvet curtain, cards, house doors). Consequences play in the room on top of the game, with audio, camera shake and updated hands.
- **Persistent remnants:** losses spawn real 3D objects in the hub near the table: severed fingers, blood pools and trails, dropped shoes, bullet holes, debris, bodies, broken chairs, cards, chips, dice, glass, coins and spilled bottles. They save between sessions. Blood and damage stay until the cleaner reaches them.
- **NPCs:** dealers, gamblers, guards, spectators and a cleaner are full human models with faces, blinking, breathing, hand gestures, individual lines and reactions. Dealers work their tables and look at nearby remnants.
- **Cleaner:** appears after old remnants have waited a while, walks to one piece of aftermath, mops it, and leaves a subtle trace. Cleaning does not wipe the whole room.
- **History wall:** a large framed wall in the entrance hallway shows portraits, names, games, records and outcomes for previous gamblers and for you. Your picture is marked SURVIVOR, STILL BREATHING, MISSING or CLAIMED based on your run.
- **Save data:** injuries, missing fingers, altered hand, trauma, remnants, cleanliness, history, NPC meetings, cash, progression and unlocks persist in localStorage.

## Base rooms

| Room | Entry | Game | Payout |
| --- | --- | --- | --- |
| Chess table | Free | Chess vs House AI | Win +$150, draw +$20 |
| Poker & Roulette | Free | Texas Hold'em vs two AI gamblers, then Russian Roulette on a lost hand (1 chamber in 6, fictional) | Match win +$300 |
| Blackjack Den | Free | Twenty-one vs dealer. Each lost hand costs one finger. Lose all five and you are out. | Win a hand +$120 |
| Sniper Range | Free | Cover-based sniper duel vs AI sniper. Destructible walls. Pick a difficulty. | Duel win +$250 |

## Expansion Pack: The House Always Wins

14 playable rooms in the Underground Wing. Each room has its own rules, AI opponent, difficulty setting and loss consequence.

| Game | What you do | Win |
| --- | --- | --- |
| Death Dice | Roll dice against Lola. Highest total takes the round; best of three. | +$120 |
| Russian Roulette Wheel | Call gold, black or red on a 12-chamber wheel. Red chambers are bullet chambers. | +$30 / $55 / $110 |
| Double or Nothing | Call the coin and double the pot, or cash out before the streak breaks. | up to +$160 |
| Five Card Draw | One card exchange, then a betting round against Milo. | Pot +$150 |
| Wheel of Misfortune | Spin the iron wheel for cash, handicaps, injuries or elimination. | up to +$100 |
| Armageddon Arm Wrestling | Tap GRIP inside the green zone, manage stamina, push Bruno's arm to the table. | +$120 |
| Liar's Dice | Five hidden dice. Raise the bid or call the gambler a liar. | +$140 |
| Execution Chess | First-person shooter chess vs Rook. Every capture is a firefight: aim, shoot and take the square. | +$250 |
| Last Man Standing | Eight gamblers, three moves per duel, one survivor. | +$300 |
| Quick Draw | Arcade pistols. Draw when the signal turns red. Early draw loses. | +$100 |
| The Gauntlet | Six hazards, timed choices, three lives, AI racer on the track. | +$180 |
| The Glass Walk | Memorize the green panels, then cross the glass row by row. | +$200 |
| The Countdown | Solve three puzzles against a clock. Wrong answers burn health and time. | +$160 |
| The Pit Fighting Arena | Boxing and grappling vs AI brawlers. Read the stance, pick your move. | +$150 |

## Expansion 2: Mind Games & Money Games

### The Mind Room — 15 puzzle rooms

Every room has procedural layouts, four difficulties (Easy / Medium / Hard / Insane), a timer, an AI rival where it fits, personal bests and replay with new layouts.

| Game | What you do | Base win |
| --- | --- | --- |
| The Combination | Crack a random 4-digit lock with digit clues and five tries. | +$120 |
| Sliding Numbers | Slide tiles into order before Cipher finishes its own grid. | +$130 |
| Checkmate Challenge | Find mate in one against Rook inside the move limit. | +$200 |
| Wire Master | Connect matching terminals with non-crossing wires. | +$130 |
| Shape Shifter | Rebuild the silhouette from geometric pieces. | +$140 |
| Memory Test | Repeat a growing symbol sequence. | +$120 |
| The Labyrinth | Guide the ball through a generated maze and avoid the moving skull. | +$150 |
| Symbol Decoder | Decode a symbol value from true number clues. | +$120 |
| Gear Grinder | Rotate gears so power reaches the target gear. | +$140 |
| Matchstick Madness | Move matchsticks to make the sum true. | +$130 |
| Safe Cracker | Solve four logic clues to open a safe with two attempts. | +$180 |
| Color Chaos | Pour colored liquids into matching tubes in limited moves. | +$140 |
| Impossible Crossing | Ferry three passengers across the river without breaking the rules. | +$130 |
| Laser Logic | Rotate mirrors to light every crystal. | +$160 |
| The Final Riddle | Three escape stages: sequence, memory lock and final riddle. | +$300 |

### The Money Room — 15 coin rooms

Animated 3D coins (five selectable designs), timing bars, AI opponent Mint, and real coin mechanics rather than decoration.

| Game | What you do | Base win |
| --- | --- | --- |
| Coin Flip | Call heads or tails against Mint. | +$80 |
| Coin Slide | Stop the bar and slide closest to the line without going over. | +$100 |
| Coin Stack | Place coins in the sweet spot without collapsing the stack. | +$110 |
| Coin Toss | Stop the marker to land in the scoring rings. | +$110 |
| Coin Catch | Move the tray and catch falling coins. | +$100 |
| Coin Match | Pick coins that add up to the target before Mint solves it. | +$100 |
| Coin Memory | Rebuild a grid of coin values from memory. | +$110 |
| Highest Coin | Pick a hidden coin; the higher value wins the round. | +$90 |
| Coin Race | Time boosts to roll your coin down the track first. | +$110 |
| Coin Drop | Drop coins into prize slots against Mint. | +$120 |
| Coin Tower | Balance the tower in changing wind against Mint. | +$110 |
| Three Coin Challenge | Call three flips and outscore Mint. | +$100 |
| Coin Shuffle | Track the marked coin through rapid swaps. | +$100 |
| Coin Collector | Collect more coins than Mint before the clock ends. | +$100 |
| The Golden Coin | Pick from eight coins: one golden, two cursed, five blank. | +$350 |

### Tournaments and THE HOUSE

Every tournament has free entry. A win takes the seed pool and resets it to the seed. The optional wager screen applies to every event.

| Event | Entry | Seed pool | What you do |
| --- | --- | --- | --- |
| Puzzle Duel | Free | $180 | Best of three quick puzzles vs Cipher. |
| Coin Wars | Free | $200 | Four-player, four-round coin series. |
| Brain vs. Brain | Free | $240 | Five logic rounds against Cipher. |
| The Vault Race | Free | $300 | Five locks to open before Mint cracks the vault. |
| Double or Solve | Free | $160 | Optional in-room wager: solve one hard puzzle to double the stake. |
| Survival Tournament | Free | $420 | Eight contestants, three random challenge rounds, one survivor. |
| THE HOUSE | Free | — | Picks a random Mind or Money room, forces INSANE, and pays 8× the room payout + $4,000. |

Extras:

- **Daily challenge:** three deterministic Mind/Money rooms per day. Clear each at the listed difficulty or harder to earn +$150.
- **Personal bests:** each room stores the best score and the difficulty it was set on.
- **Unlockable tables:** Archive Table (8 Mind wins), Mint Table (8 Money wins), Velvet Table (win a tournament or THE HOUSE).
- **Rare coin designs:** Obsidian (3 Money wins), Crimson (6), Royal Gold (10), Neon Mint (beat THE HOUSE).
- **Achievements:** Mind Reader, Coin Keeper, All Rounder, Daily Devotee, Insane Win, Tournament Ace, House Breaker.
- **AI gamblers:** Cipher (Mind Room), Mint (Money Room) and The Dealer (THE HOUSE) join the 12 existing gamblers; 15 in total.
- **3D room showcases:** all 54 showcase rooms have a unique theme, palette, floor pattern, 3D set, sign and animated 3D model built from real geometry and textures. Execution Chess and the Sniper Range keep their full 3D game canvases.
- **Persistent save:** Expansion 2 progress lives in the same `gamevault-save-v1` localStorage save.

## Expansion 3: The Living House

- **Living population:** 33 independent identities (24 core + procedural extras): regular gamblers, high rollers, beginners, dealers, security, management, cleaners, medical staff, a loan collector, a suspicious stranger and a VIP. Each has traits, look, skill, style, money, relationships, memory, mood and a schedule. They arrive at the entrance, walk to tables, play, watch, drink at the bar, clean, patrol, leave, and the simulation keeps running while you are away.
- **Offline simulation:** returning after time away runs bounded 3-minute steps (up to 20 steps / 8 hours). NPCs change rooms, play simulated matches, money moves, rooms wear and recover, and the House Newspaper records what happened.
- **Adaptive poker AI:** the poker opponents keep legitimate memory of your wins, losses and observed actions (raise/call/fold/check). `aiProfile()` turns that into a bounded Beginner → Legendary profile and adjusts aggression, bluffing and tightness. AI never sees hidden cards or random outcomes. `memoryLine()` returns recognition lines for all 15 existing gamblers.
- **Persistent rooms:** all 14 rooms store condition, cleanliness, damage, last activity, matches, population, active games and closed state. `#hub-remember` and the HOUSE overview show the live floor.
- **New rooms in the hub:** The Bar (rumors, drinks, debt talk), Surveillance (live camera feeds, incident history, tape clue), Owner's Office (locked until 2 clues; audience gives the brass basement key) and Maintenance (sealed until the key; abandoned basement and GHOST achievement). The existing Medical Bay also has a Recovery Ward rest action (+15 health for $10).
- **Economy and loans:** NPC balances and simulated matches move the economy (table take, casino revenue, dealer wages, NPC money). House markers: borrow $50/$100 with a 20% fee, due in 5 minutes; overdue debt grows 15% and brings Iva the collector to the floor.
- **Story and director:** 7 clues, 4 story chapters, missing-gambler cases, the Owner, the double agent M. at the Bar, and a narrative event director with 12 incidents (power outage, security lockdown, VIP arrival, disputes, tournament announcement, dealer replacement, missing guest, secret invitation, maintenance alert, stranger note, loan collection, adapted table). Only one event runs at a time, with cooldowns and prerequisites, so storylines do not contradict.
- **Reputation and achievements:** points from wins, championships, clues and losses produce NEW FACE → REGULAR → SERIOUS GAMBLER → HIGH ROLLER → HOUSE LEGEND. NPCs react to your record. 12 achievements include hidden ones (GHOST, THE OBSERVER, NO EASY MONEY, KNOWN FACE, DOUBLE LIFE, DEBT FREE).
- **Controls:** click HOUSE in the top bar (or open the new room labels in the hub with E) to open the living dashboard: FLOOR, PEOPLE, ECONOMY, STORY, THE BAR, SURVEILLANCE, OWNER'S OFFICE, MAINTENANCE, RECORDS, ACHIEVEMENTS.
- **Online multiplayer is not implemented yet.** It needs an authoritative server (accounts, validated wagers, shared rooms, chat, leaderboards). Single-player works fully offline and saves to the same `gamevault-save-v1` localStorage save under `living`.

## Consequence engine

One shared system handles every room:

- **Hand injury** — timed inputs get less time and reactions are slower.
- **Arm injury** — aim stability drops and draw speed slows.
- **Leg injury** — your walk in the hub slows and limps, and timed dodges shrink.
- **Head injury** — vision blurs for a few seconds at room start.
- **Health loss** — max survival capacity drops. Health carries across rooms.
- **Elimination** — removed from the tournament and take heavy health loss plus an injury.
- **Recovery** — the Medical Bay restores all injuries, full health and all five fingers for $100.

The hub header shows current injuries and health. Every room shows the active gambler, their memory of you, and the consequence you just took.

## VIP Lounge and gambler memory

- **VIP badge:** win any 5 games anywhere in the vault to earn the VIP tag. The VIP Championship itself is free and open to everyone.
- **VIP Championship:** a private room against legendary Madame Vey. Three rounds: house dice, house coin and the fan-snap reaction test. One loss ends the run. Win: +$1,000 and the Blood-Red Tuxedo cosmetic.
- **Rare cosmetics:** Brass Knuckles (5 career wins), Blood-Red Tuxedo (VIP Championship), Golden Cufflinks (3-match streak), Crown of the Vault (win 14 distinct games). Equip them in the VIP Lounge.
- **VIP leaderboard** and championship counters sit in the VIP Lounge.
- **AI gamblers remember you:** 15 gamblers with their own style, quotes and reactions. A gambler you beat or lost to in one room recognises you in another room, and the memory line names the last game you played against them.

Progress, cash, injuries, health, stats, gambler memory and VIP unlocks save in your browser (localStorage key `gamevault-save-v1`).

## Controls

- **Basement hub:** walk the nine connected vault rooms through open doorways. Use WASD, arrow keys or the touch joystick to walk, drag to look, click a table or floating label to play, or press E near a station to interact. The top bar has HOUSE, GAMES, VAULT DOOR, INSPECT and SOUND. Leaving a game returns you to the same table.
- **Base games:** chess, poker, blackjack and sniper controls are unchanged.
- **Expansion rooms:** all mouse/tap controls are on the room panel. Every room has BEGIN, play, result and PLAY AGAIN / BACK TO VAULT buttons.
- **Mobile:** the layout stacks for small screens, the hub has a touch joystick, and all expansion rooms use large tap targets.

## Development

```bash
npm install
npm run dev      # http://localhost:3100
npm test         # logic tests (poker ranks, blackjack totals, economy, consequence engine, gambler memory, VIP unlock, Expansion 2 state, daily, unlocks, tournaments, Expansion 3 living NPCs, loans, adaptive AI, rooms, story, events, offline simulation)
npm run build    # production build in dist/
```

Built with Vite, Three.js and chess.js. Audio is synthesized with WebAudio.

## Credits and licences

- **Character models:** “Free Rigged People” (Business Man, Business Woman, Casual Man, Casual Woman, Construction Worker, Doctor, Runner, Soldier) by vinish.dev (https://vinish.dev/free-3d-models/people), licensed under CC BY 4.0. Bundled locally in `public/models/people/` with Idle, Walk and Run clips.
- All rooms, props, UI and audio are built in code for this project.
