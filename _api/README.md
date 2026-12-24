# The studio's little server

The site itself is only files on GitHub Pages. Anything visitors add has to be kept somewhere else: here, in one Cloudflare Worker with one D1 database, at https://api.nomadjackalope.io. Jekyll skips this folder, so nothing in it is served.

| What | Used by | Address |
|---|---|---|
| Leaderboard, fastest times with three initials | Krampusnacht | `/scores/krampusnacht` |
| Star ratings, a total and a count per episode | Doomscroller | `/doomscroller/ratings`, `/doomscroller/rate` |

If the server is down or not set up, both games simply hide these parts.

## What is kept

- A score: the initials, the time, the date, and a random code the player's browser made up. The code is only there so that a better time replaces that browser's old one. It is never sent out again.
- A rating: a total and a count. Nothing about who rated.
- No addresses, names or accounts. An address is held in memory for a minute to stop flooding, never stored.

## How a time is checked

- A game that starts gets a ticket with the server's stamp and the time on it. A time is refused if it is longer than the time since the ticket was handed out, faster than anyone could be (`min` in `GAMES`), or longer than a night.
- One ticket gives one entry. One address can post 30 times a minute.
- Rude letter combinations are refused (`RUDE`).
- This stops casual cheating. The game runs in the player's own browser, so someone determined can still fake a believable time. Remove it by hand (below).

## Set it up (once)

Free plan is enough: 100,000 requests a day. In the Cloudflare dashboard:

1. Workers & Pages > Create application > GitHub, and pick the repo `nomadjackalope.io`.
2. Project name `nomadjackalope-api` (it must match `wrangler.jsonc`), root directory `_api`, no build command, deploy command `npx wrangler deploy`. Save and Deploy.
3. Check: https://api.nomadjackalope.io/scores/krampusnacht answers `{"top":[],"of":0}`. The address can take a few minutes the first time.

That deploy reads `wrangler.jsonc` and makes the database, the rate limit, the address and its DNS record. The Worker makes its own tables and its own stamp key on the first visit.

From then on, any change pushed to `main` is deployed by itself, whoever pushes it. The pDoom bot pushes to this repo twice a day, so set the Worker's Settings > Build > Build watch paths to `_api/*`, or it redeploys each time. To stop automatic deploys, disconnect the repo on that same page. By hand it is `npm install` and `npx wrangler deploy` in this folder.

## Look after it

In the D1 database's console on Cloudflare:

- See the latest: `SELECT id, who, t/100.0, datetime(made/1000,'unixepoch') FROM scores ORDER BY made DESC LIMIT 20`
- Remove one: `DELETE FROM scores WHERE id = 12`
- Start a new season: `DELETE FROM scores WHERE game = 'krampusnacht'`

## Change it

- Another game: add a line to `GAMES` with its shortest and longest time in hundredths of a second. The addresses are then `/scores/NAME` and `/scores/NAME/night`. `_krampusnacht/src/07b_board.js` is the screen to copy.
- Test: `npm install`, then `npm test` in this folder must end with ALL GOOD. It runs in Cloudflare's own local runtime.
