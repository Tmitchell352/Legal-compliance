# Gridiron GM — guide for Claude Code

A single-player American football GM sim in the spirit of Football GM, built mobile-first for iPhone.
Everything is original code. Do **not** copy code from zengm/Football GM: its license forbids distributing
playable forks. Reading it for ideas is fine.

Deep dives: `docs/ARCHITECTURE.md` (systems, data model, state machine) · `docs/ROADMAP.md` (known issues, backlog, suggested prompts).

## Layout

```
src/engine.js     All game logic. No DOM. Runs in Node (for tests) and the browser.
src/ui.html       Markup, CSS and all UI code. Contains the placeholders /*ENGINE*/ and /*LIVE*/.
src/broadcast.js  Live-game renderer (BC): canvas sideline camera, 22 animated players, crowd, weather, effects.
src/live.js       Live-game viewer: stadium audio (SND), TV score bug, commentary, play-call cards, timeouts.
build.py          Inlines engine.js + broadcast.js + live.js into ui.html → dist/index.html
dist/index.html   The shippable single file (~260 KB). Currently published as a claude.ai artifact.
tests/*.js        Node sim tests (calibration, stress, profiling, storylines)
tests/e2e/*.py    Playwright click-through tests against dist/index.html
docs/             Architecture and roadmap
```

## Commands

```bash
python3 build.py                       # always rebuild after editing src/
node tests/sim_calibration.js          # league stat averages vs. NFL-ish targets
node tests/sim_seasons.js              # 6 seasons through every phase; prints MVPs, payrolls, save size
node tests/stress_autoplay.js          # 6 leagues x 10 seasons of auto-play; prints STUCK if any phase stalls
node tests/profile_phases.js           # ms per phase per season (watch free agency)
node tests/stories_sample.js           # storyline counts + top 15
node tests/offers_and_late_game.js     # AI trade offers, kneels/onside/timeouts frequency
node tests/defense_calls.js            # defensive play calls shift opponent sacks/cmp%/ypc; user timeouts accepted
pip install playwright && playwright install chromium
python3 tests/e2e/full_season_flow.py  # each e2e prints `errs [...]` — must be []
python3 tests/e2e/live_game.py
python3 tests/e2e/broadcast.py         # canvas renders, defensive calls, timeouts, pause
# Using a preinstalled Chromium instead of `playwright install`: PW_CHROMIUM=/path/to/chrome python3 tests/e2e/...
```

Definition of done for any change: build, `node tests/sim_calibration.js` still in range, `node tests/stress_autoplay.js`
never prints STUCK, every e2e script ends with `errs []`.

## How the code is put together (short version)

- **One global state object `S`** (declared `let S` in engine.js) holds the whole league; `PM` is a `Map` id → player.
  The UI reads and mutates `S` directly, then calls `save()` (debounced JSON → IndexedDB, localStorage fallback).
- **Engine top-level names are globals** in the browser (classic script). UI code lives in one `{ ... }` block in ui.html,
  so UI helpers are *not* global. In Playwright you can `page.evaluate("S.phase")` or call engine functions, not UI ones.
- **Season state machine** — `S.phase`: `regular → playoffs → draft → resign → fa → preseason → regular`.
  Every transition is a named function (`startPlayoffs`, `startDraft`, `startResign`, `startFA`, `startPreseason`,
  `startRegular`). `autoStep()` advances one step in any phase; use it in tests.
- **Games** — `makeGame(g, wantLog, ctl)` returns a stepper `{step, finish, choose, ctx, setMode, log}`.
  `simGame` = make + step until `'done'` + `finish()`. Live/coached games call `step()` from the UI and pause on
  `'decide'`. `finish()` writes results, stats, money and rivalries. It must run exactly once per game.
- **Weekly flow** — `playWeek(live?)` sims all of the week's games; with `{mode}` it returns the user's game as a live
  stepper and the UI calls `finishLive()` when it ends, which runs `postWeek()` (POTW, deadline, Pro Bowl, AI offers, storylines).
- **Live broadcast** — `liveOpen` mounts `BC` (broadcast.js) on a canvas. Each log entry becomes a *scene*
  (`BC.play(e, prev)` → waypoint tracks for 22 players + the ball). `startPlay()` schedules `reveal()` at the
  scene's result time (score bug, text, crowd, banner) and the next `tickLive()` when it ends. All of this runs on
  `BC.clock`, which only advances while unpaused and is multiplied by the speed setting — use `BC.after(sec, fn)`,
  not `setTimeout`, for anything tied to the game. Log `pos`/`yl` are the state *after* the play; a few entries
  (pick-six, punt-return TD, blocked-punt TD, successful onside) are logged after possession flips — `build()` handles them.
- **Coached games** — `ctl.mode`: `watch`, `4th` (4th downs + PATs) or `all` (also every offensive play call and, on
  defense, `dcall`: base / blitz / box / dime). AI defenses pick their own call each snap (`aiDcall`: down, distance, score, coach `def`, team `strat.agg`). The call is stored on the log entry as `dc`. `G.timeout()`
  spends a user timeout (caps the next play's runoff at 7 s).
- **Motion rules** (`settleMotion` in broadcast.js) — no teleporting: the pre-snap jog stretches so nobody moves faster
  than 7.5 yd/s, a reset bigger than 11 yd or a possession change becomes a camera cut (fade), and everyone except the
  ball carrier is capped at 10.2 yd/s during the play. Build scenes freely; this pass runs after `build()`.
- **Instant replay** — every play scene snapshots its actors' tracks (`sc.snap`). After a big play `afterPlay()` →
  `replayFor()` picks an angle (`ez` end-zone cam, `sky` cam behind the play, `tight` low field cam) and `BC.replay()`
  re-runs the scene in slow motion from a free camera (near-plane clipped `poly`/`line`), then restores the live scene
  and calls back to `tickLive()`. Off at 4×/10× speed and when the viewer turns replays off (localStorage `ggm-rp`).
- **UI** — `V.<view>()` functions return HTML strings; `render()` puts `shell(V[view]())` into `#app`.
  Clicks are delegated: any element with `data-act="x" data-v="y"` calls `A.x(y)`. Sheets (player, team, box score,
  live game) use `openSheet(title, html)`.
- **Saves are versioned** (`S.v`). Add new fields with defaults in the UI's `migrate()` so old
  saves keep loading. Never rename the storage key `gridiron-gm-v2` without a migration.

## Conventions and gotchas

- The code is dense, one-statement-per-line style written for size. Formatting it (Prettier) is welcome but
  do it as its own commit with no behavior change, then re-run all tests.
- Ratings are 0–99. Money is in **$ millions** (`CAP=225`, `MINC=.75`). `capSeason()` is next season during
  draft/resign/fa, otherwise the current season. Use it for anything cap-related.
- Player `tid`: team id ≥ 0, `-1` free agent, `-2` draft prospect. Retired players move to `S.retired` (compact records).
- `RC` (rank cache) speeds up `mood()` inside free agency loops. If you change rosters inside a loop that uses it,
  update or null it. Free agency was the big perf trap (it went 2.6 s → 0.13 s per offseason once cached).
- Anything rendering must survive empty depth charts in the offseason: `teamRt` pads missing positions with `DUM`.
  `render()` has a try/catch fallback; don't remove it, it's what stops a "Loading league…" freeze.
- Player-facing text and values from state are escaped with `esc()` before going into HTML strings.
- Randomness is `Math.random` (no seed). Tests compare averages, not exact values. A seedable RNG is on the roadmap.
- Live audio is synthesized (WebAudio, no files). `SND.on` persists in localStorage `ggm-snd`. The crowd is the home
  crowd: it cheers home success and groans at away success, whichever team the user coaches.
- `window.__BC` exposes the broadcast state for Playwright (scene kind, clock, player positions).
- Browser constraints of the current host (claude.ai artifact): no service workers, no downloads, no `alert`,
  CDN-only external scripts. If you move to self-hosting or Capacitor, these go away (see ROADMAP).
