# GAME VAULT: VICIOUS CONSEQUENCES

A dark underground casino in 3D. You start in an empty concrete vault room with one chess table and $0. Win games, earn cash, and build the rest of the casino room by room. Then descend into the Underground Wing: 14 harder rooms, one shared consequence engine, a medical bay and a secret VIP lounge.

Fictional casino consequences only. No real weapons, no real harm. Every injury and elimination is a stylized video-game effect.

## Play

Open the live game: https://itskidd03-byte.github.io/game-vault/

1. Click **ENTER THE VAULT**.
2. Click the **CHESS TABLE** to play chess against the House AI. Win: +$150. Draw: +$20.
3. Click a locked station (POKER ROOM, BLACKJACK DEN, SNIPER RANGE) or a **BUILD** button in the GAMES panel to build it with your cash.
4. Open **GAMES** for four tabs: **THE VAULT**, **UNDERGROUND · 14 GAMES**, **VIP LOUNGE** and **MEDICAL BAY**. In the 3D hub, the Underground Wing door, the Medical Bay and the VIP rope are always open.

## Base rooms

| Room | Cost | Game | Payout |
| --- | --- | --- | --- |
| Chess table | Free | Chess vs House AI | Win +$150, draw +$20 |
| Poker & Roulette | $150 | Texas Hold'em vs two AI gamblers, then Russian Roulette on a lost hand (1 chamber in 6, fictional) | Match win +$300 |
| Blackjack Den | $250 | Twenty-one vs dealer. Each lost hand costs one finger. Lose all five and you are out. | Win a hand +$120 |
| Sniper Range | $400 | Cover-based sniper duel vs AI sniper. Destructible walls. Pick a difficulty. | Duel win +$250 |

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
| Execution Chess | Full chess vs Rook. Every capture explodes on the board. | +$250 |
| Last Man Standing | Eight gamblers, three moves per duel, one survivor. | +$300 |
| Quick Draw | Arcade pistols. Draw when the signal turns red. Early draw loses. | +$100 |
| The Gauntlet | Six hazards, timed choices, three lives, AI racer on the track. | +$180 |
| The Glass Walk | Memorize the green panels, then cross the glass row by row. | +$200 |
| The Countdown | Solve three puzzles against a clock. Wrong answers burn health and time. | +$160 |
| The Pit Fighting Arena | Boxing and grappling vs AI brawlers. Read the stance, pick your move. | +$150 |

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

- **VIP unlock:** win any 5 games anywhere in the vault.
- **VIP Championship:** a private hidden room against legendary Madame Vey. Three rounds: house dice, house coin and the fan-snap reaction test. One loss ends the run. Win: +$1,000 and the Blood-Red Tuxedo cosmetic.
- **Rare cosmetics:** Brass Knuckles (5 career wins), Blood-Red Tuxedo (VIP Championship), Golden Cufflinks (3-match streak), Crown of the Vault (win 14 distinct games). Equip them in the VIP Lounge.
- **VIP leaderboard** and championship counters sit in the VIP Lounge.
- **AI gamblers remember you:** 12 gamblers with their own style, quotes and reactions. A gambler you beat or lost to in one room recognises you in another room, and the memory line names the last game you played against them.

Progress, cash, built rooms, injuries, health, stats, gambler memory and VIP unlocks save in your browser (localStorage key `gamevault-save-v1`).

## Controls

- **Vault hub:** WASD or arrow keys to move, drag to look, click a station or floating label to play, E near a station to interact. The top bar has GAMES, VAULT DOOR and SOUND.
- **Base games:** chess, poker, blackjack and sniper controls are unchanged.
- **Expansion rooms:** all mouse/tap controls are on the room panel. Every room has BEGIN, play, result and PLAY AGAIN / BACK TO VAULT buttons.
- **Mobile:** the layout stacks for small screens, the hub has a touch joystick, and all expansion rooms use large tap targets.

## Development

```bash
npm install
npm run dev      # http://localhost:3100
npm test         # logic tests (poker ranks, blackjack totals, economy, consequence engine, gambler memory, VIP unlock)
npm run build    # production build in dist/
```

Built with Vite, Three.js and chess.js. Audio is synthesized with WebAudio (no asset files).
