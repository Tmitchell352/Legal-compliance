# Roadmap, known issues and prompts for Claude Code

Ordered by what I'd do first. Each item lists why it matters and where in the code it lives.

## Phase 0 — make the codebase easy to work on (do this first)

1. **Format the source.** Run Prettier on `src/engine.js` and the `<script>` in `src/ui.html` as a no-behavior-change commit.
   Everything is dense one-liners right now, which makes diffs and reviews painful.
2. **Split into ES modules + Vite (+ TypeScript if you want it).** Suggested modules: `rng`, `constants`, `players`,
   `teams`, `contracts`, `draft`, `trades`, `game/makeGame`, `season`, `stories`, `awards`, `finance`, `save`, and UI
   `views/*`, `live/*`. Keep a build target that still outputs one `index.html`.
3. **Seedable RNG.** Replace `Math.random` with a seeded generator stored in `S` so bugs and balance runs are reproducible.
4. **Real test runner.** Move `tests/*.js` into Vitest with assertions (calibration ranges, no STUCK, save round-trip,
   migration from old save fixtures). Keep Playwright e2e and run it in CI.
5. **Sim in a Web Worker.** Season sims, auto-play and free agency block the main thread today (`busy()` only hides it).
   Moving the engine to a worker keeps the phone responsive. Biggest structural change; do it after modules exist.

## Phase 1 — ship it as a real iPhone app

- **Wrap with Capacitor** (fastest path, reuses everything). Needs a Mac with Xcode and the $99/yr Apple Developer account.
  Add app icon, splash, safe-area handling (already uses `env(safe-area-inset-*)`), haptics on big plays, and
  native file export for saves. Store saves with Capacitor Preferences/Filesystem instead of IndexedDB.
- Or a **PWA** on your own domain: manifest + service worker for offline play (not possible inside a claude.ai artifact).
- A **SwiftUI rewrite** is the long-term "native feel" option. Treat the JS engine as the spec, or run it via JavaScriptCore.

## Known issues (honest list)

| Area | Issue | Where |
|---|---|---|
| Sim | Play-level model, not 11-on-11. No formations, coverages, blitzes, or defensive play calls | `makeGame` |
| Sim | QBs dominate MVP; DPOY sometimes goes to a 160+ tackle player with no sacks | `endSeason`, `offSc/defSc` |
| Sim | Top WRs occasionally hit 2,500+ yds; RB1 gets 66% of carries regardless of fatigue | target weights, `run()` |
| Sim | No fatigue, no in-game rotation, no player-level clutch/consistency | `makeGame` |
| Schedule | Random round robin; no division-weighted schedule, no bye weeks, no neutral sites | `makeSched` |
| Playoffs | Tiebreakers are only win% → point diff → points | `rankSort`, `seeds` |
| Cap | Teams end up to ~$15M over the hard cap via min/rookie exceptions | `fillRoster`, `aiFill` |
| AI | Trade AI is value-only (no positional need or contender/rebuilder logic); AI never trades during the draft | `tradeEval`, `aiAiTrade` |
| AI | AI depth charts are always "best overall starts" | `depthRaw` |
| FA | Elite free agents can go unsigned because AI teams sit at the cap | `aiFADay` |
| Live | No challenges; defensive calls only in "call every play" mode; AI defenses never call blitz/box/dime | `play()`, `tick()` |
| Live | Broadcast animation is reconstructed from the log (play-level sim), so player paths are illustrative, not simulated | `broadcast.js` `build()` |
| Live | Commentary is template-based and can repeat | `comm()` |
| Stories | Rivalries only form for division/playoff opponents and need history built from v5 on | `rivalryNote` |
| Data | Box scores only kept for current + last season; retired players lose season splits | `startPreseason`, `retire` |
| Save | Whole league JSON-serialized on every save (~2.5 MB by year 10) | `save()` |
| UI | Accessibility is basic (labels on some controls, color carries meaning in places) | `ui.html` |
| UI | All views re-render the full page on every action | `render()` |

## Feature backlog (Football GM parity first, then beyond)

**Football GM parity**
- Custom leagues: number of teams, conferences/divisions, upload/edit team list, real-ish rosters via JSON import.
- League settings screen after creation (cap, roster size, game length, playoff teams, trade deadline, rookie scale).
- Player mood UI like FGM (traits explained, mood components with numbers), contract negotiation back-and-forth.
- Trading block with AI counter-offers; "trade proposals" AI that targets your needs.
- Team stats splits, player game logs across seasons, advanced stats (EPA-style, passer rating already exists).
- Owner messages each offseason with grades explained.
- Multi-league saves, league export/import as files.
- Expansion teams, relocation, rebranding over time.

**Depth (beyond FGM)**
- ~~Defensive play calling and timeout control in live games~~ (done); two-minute drill mode; AI defensive calls; challenges.
- Broadcast: instant replay of the last big play from a second camera angle; end-zone camera on field goals.
- Player personalities affecting chemistry and locker room storylines; holdouts in contract years.
- Coordinators (OC/DC) under the head coach, scheme fits (e.g., run-heavy OC boosts RBs).
- Scouting trips/combine with measurable 40 times, interviews; mock drafts and draft-day trade-ups by AI.
- Practice squad and in-season waiver claims.
- Season awards show, Hall of Fame induction ceremony screen, franchise all-time leaders per team.
- Broadcast-style weekly recap page with top 5 plays (from logs of all games — would require storing more logs).
- Push notifications (in the native app) for trade offers and big moments in auto-play.

## Prompts to paste into Claude Code

1. "Read CLAUDE.md and docs/ARCHITECTURE.md. Format src/engine.js and the script in src/ui.html with Prettier, no behavior
   changes. Rebuild and run every test listed in CLAUDE.md; show me the outputs."
2. "Convert this project to Vite + ES modules following the module list in docs/ROADMAP.md. The build must still produce one
   self-contained dist/index.html. Keep all tests passing."
3. "Add a seedable RNG stored in S.rngState, replace every Math.random in the engine, and make tests/sim_calibration.js
   deterministic with a fixed seed."
4. "Move the engine into a Web Worker. The UI should send commands (playWeek, autoStep, signFA, …) and receive the
   updated state or a diff. Keep live games working by stepping makeGame inside the worker."
5. "Fix DPOY: weight sacks, interceptions, forced fumbles and team defense rank more and raw tackles less. Show me the
   last 10 simulated DPOY lines before and after."
6. "Let AI defenses pick base/blitz/box/dime by situation and coordinator, then re-check tests/sim_calibration.js."
7. "Wrap the app with Capacitor for iOS: app icon, splash, haptics on touchdowns, and saves stored with Capacitor Filesystem."
