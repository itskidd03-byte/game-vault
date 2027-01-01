# GAME VAULT: VICIOUS CONSEQUENCES

A dark underground casino in 3D. Start in an empty concrete vault room with one chess table and $0. Win games, earn cash, and build the rest of the casino room by room.

Fictional casino consequences only. No real weapons, no real harm.

## Play

Live game: https://itskidd03-byte.github.io/game-vault/

1. Click ENTER THE VAULT.
2. Click the CHESS TABLE to play chess against the House AI. Win: +$150. Draw: +$20.
3. Click a locked station or a BUILD button in the GAMES panel to build it with your cash.
4. Click any built station or table to start that game.

## Rooms and games

| Room | Cost | Game | Payout |
| --- | --- | --- | --- |
| Chess table | Free | Chess vs House AI | Win +$150, draw +$20 |
| Poker & Roulette | $150 | Texas Hold'em vs two AI gamblers, then fictional Russian Roulette on a lost hand (1 chamber in 6) | Match win +$300 |
| Blackjack Den | $250 | Twenty-one vs dealer. Each lost hand costs one finger on the hand model. Lose all five and you are out. | Win a hand +$120 |
| Sniper Range | $400 | Cover-based sniper duel vs AI sniper. Destructible walls. Pick a difficulty. | Duel win +$250 |

Progress, cash, built rooms and stats save in your browser (localStorage key gamevault-save-v1).

## Controls

- Vault hub: WASD or arrows to move, drag to look, click a station or label to play/build, E near the vault door opens or closes it. Top bar: GAMES, VAULT DOOR, SOUND.
- Chess: click a white piece, then a highlighted square.
- Poker: FOLD, CALL/CHECK, ALL IN, RAISE slider. On roulette click PULL TRIGGER.
- Blackjack: HIT, STAND, DOUBLE.
- Sniper: A/D move, hold C or Shift to cover, Q/E peek, Z scope, F or click to fire, R reload. Desktop: click the range to lock the mouse. Mobile: on-screen buttons.

## Development

    npm install
    npm run dev      # http://localhost:3100
    npm test         # logic tests
    npm run build    # production build in dist/

Built with Vite, Three.js and chess.js. Audio is synthesized with WebAudio.
