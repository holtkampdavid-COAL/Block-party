# Chicago Block Party

A phone-first block puzzle game. Drag blocks onto an 8x8 board, fill rows and columns to clear them.

- Modes: Classic (endless, auto-saves), Adventure (60 gem-collecting levels with stars), Daily Puzzle (same seed for everyone each day, 15 sets, streaks).
- Combos with a 3-move streak meter, multi-line bonuses, all-clear bonus.
- Power-ups: Turn, Bomb (3x3), New blocks, Undo. Coins earned by playing buy more.
- Fair dealer: tries to deal sets where every block fits.
- Themes, sound (Web Audio), no ads.

No build step: serve the folder with any static web server and open index.html.

## Hosting on the Mac

Runs next to Gobble Town on the same Mac and Cloudflare Tunnel, at `https://blockparty.davidsbrainrotgames.com`.
On the Mac: `bash mac/install.sh` (from a clone, or after cloning to ~/BrainrotGames/blockparty/app). It starts
`server/serve.js` on port 8788, adds the subdomain to the tunnel, and checks GitHub every 15 minutes, so anything
pushed to `main` goes live by itself.

## Block Battle (multiplayer)

Tap Multiplayer: up to 4 phones are matched (12 s lobby, 3 s once full) and computer players fill empty spots.
Each phone plays its own board; clearing lines drops gray junk on a rival 2.5 s later unless they clear lines
first to block it. Last board with room wins, or the best score after 3 minutes. Lobbies, matches and the
computer players run in `server/battle.js`; the rules both sides use are in `shared/core.js`.
