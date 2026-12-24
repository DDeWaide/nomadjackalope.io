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

Free plan is enough: 100,000 requests a day. The Worker makes its own tables and its own stamp key on the first visit.

1. Make a D1 database called `nomadjackalope`.
2. Make a Worker called `nomadjackalope-api` from `worker.js`, with two bindings: `DB` (that database) and `LIMIT` (rate limit, 30 in 60 seconds, as in `wrangler.jsonc`).
3. Give the Worker the custom domain `api.nomadjackalope.io`. Cloudflare makes the DNS record.
4. Check: https://api.nomadjackalope.io/scores/krampusnacht answers `{"top":[],"of":0}`.

Claude can do all of this with the Cloudflare connector. By hand it is `npx wrangler deploy` in this folder, after putting the database's id in `wrangler.jsonc`.

## Look after it

In the D1 database's console on Cloudflare:

- See the latest: `SELECT id, who, t/100.0, datetime(made/1000,'unixepoch') FROM scores ORDER BY made DESC LIMIT 20`
- Remove one: `DELETE FROM scores WHERE id = 12`
- Start a new season: `DELETE FROM scores WHERE game = 'krampusnacht'`

## Change it

- Another game: add a line to `GAMES` with its shortest and longest time in hundredths of a second. The addresses are then `/scores/NAME` and `/scores/NAME/night`. `_krampusnacht/src/07b_board.js` is the screen to copy.
- Test: `npm i wrangler`, then `node _api/test/test_worker.mjs` must end with ALL GOOD. It runs in Cloudflare's own local runtime.
