# Architecture

Gridiron GM is ~80 KB of engine and ~125 KB of UI, shipped as one HTML file. This document maps every system,
the data it owns, and the formulas that drive it, so you can change things without reading every line first.

---

## 1. Data model (`S`)

| Field | Meaning |
|---|---|
| `v` | Save version (3; migrate() also back-fills coaches) |
| `cfg` | League settings: `diff` 0–3 (Easy…Insane), `cap` $M, `inj` injury multiplier |
| `season`, `start` | Current year; year the user started with the current team (owner patience) |
| `phase` | `regular` \| `playoffs` \| `draft` \| `resign` \| `fa` \| `preseason` |
| `week` | 0-based regular-season week (0–16); 17 = done |
| `userTid` | Team the user manages |
| `teams[32]` | See Team below |
| `players[]` | Every active player, FA (`tid -1`) and draft prospect (`tid -2`) |
| `retired[]` | Compact records: name, pos, last team, career totals, awards, peak, `hof` year, draft info |
| `games{gid}` | Current + previous season only (older deleted in preseason). See Game below |
| `sched[17][16]` | Week → game ids (circle-method round robin, random home/away) |
| `po` | Playoffs: `round` 1–4, `alive[conf][]` seeded tids, `seed{tid}`, `gids`, `hist[round][]`, `out{tid: roundLost or 5=champ}` |
| `draft` | During draft: `slots[]` ({rd, pk, orig, tid}), `pick` index, `pool[]` pids, `log[]` |
| `picks[]` | Tradeable picks `{id, s, rd, orig, tid}` for this season + next two |
| `dead[]` | Dead money `{tid, amt, exp}` from releases |
| `resign[]` | Re-sign phase list for the user `{id, ask, will}` |
| `faDays` | Days left in free agency (30 → 0) |
| `offers[]` | AI trade offers to the user `{id, tid, mine[], theirs[], wk, s}` (assets are `'p<id>'` / `'k<id>'`) |
| `coaches[]` | `{id, name, age, off, def, dev, tid, w, l, titles, since, hist[]}` |
| `awards{season}` | `mvp, opoy, dpoy, oroy, droy, cmvp` → `{id, n, pos, tid, line}`, `coy`, `all[]` (All-League) |
| `pb{season}` | Pro Bowl player ids |
| `potw[]` | Players of the week (newest first, cap 60) |
| `rec{stat}` | Single-season top-10 lists |
| `hist[]` | League history rows (champion, runner-up, MVP, user record) |
| `stories[]` | Storylines (see §9) |
| `riv{'a-b'}` | Rivalry memory: last 8 margins and playoff eliminations |
| `owner` | `{w, p, m}` rolling grades for wins / playoffs / money |
| `ach{}` | Achievement key → season earned |
| `news[]`, `tx[]`, `feats[]` | Capped logs (150 / 400 / 200) |
| `watch[]` | Draft prospects the user starred |
| `lastLog` | `{gid, log}` full play-by-play of the user's most recent game (for replay) |
| `god`, `fired`, `tagUsed` | Flags |

**Player** `{id, name, pos, age, born{y,loc}, ht, wt, col, num, r{15 ratings}, ovr, pot, tid, con{amt,exp}, st, ps, car[], pcar[], draft, inj{t,g,n}, aw[], rh[], tr[], potw, lastDev}`
- `st` regular-season stats, `ps` playoff stats; archived each preseason into `car` / `pcar` (zero fields stripped).
- `rh` rating history `{s, o, p}` per season. `tr` mood traits ⊂ `F` fame, `L` loyalty, `$` money, `W` winning.
- `inj.g` = weeks remaining + 1 (decremented before each week), `inj.n` = original length.
- Prospects also carry `sc{o,p}` scouted ratings and `noise`.

**Team** `{id, city, name, abv, col, pop, conf, div, w,l,t,pf,pa, hist[], titles, hype 0–1, auto, depth{pos:[ids]}, strat{pass,agg}, fin, finLast, lastAtt, rnums[]}`

**Game** `{gid, h, a, wk | po, s, done, hs, as, qs[2][5], ot, wx, ts[2]{yds,py,ry,to,fd,pl,pen,peny,top}, ln[2][] (box lines), sp[] (scoring plays)}`

**Log entry** (user games only) `{q, c 'm:ss', pos 0=home|1=away, yl (offense's yard line 0–100), down, togo, t text, b big?, k kind, y yards, s[home,away], tos[2], wp home win prob, d[[pid,stat,delta]]}`
- `k` ∈ `start ko ret run pass inc sack pen kneel td pat fg fgx punt blk int fum downs saf onside to inj period half final`.

---

## 2. Ratings and overall

15 ratings (`RK`): spd str elu hnd rte tha thp rbk pbk prs rns tck pcv kpw kac.
`W[pos]` holds the weights for that position's overall (`ovrOf`). Potential (`potOf`) adds ~2.3/yr until 27.
Roster template `ROSTER` (53 total), starters `START` (QB1 RB1 WR3 TE1 OL5 DL4 LB3 CB3 S2 K P).

`teamRt(dp)` turns a depth chart into unit ratings: `pass, run, pb, rbk, prs, cov, rdef`.
`teamOvr` = 50/50 offense (pass .6 / run .4) and defense (prs .35, cov .4, rdef .25).
In games, coaches add `(off-60)/12` and `(def-60)/12`, home teams +1.2.

## 3. Game simulation (`makeGame`)

Play-level, not 22-player. Each snap picks run or pass from down/distance, score, clock, team strengths and the
team's `strat.pass`. Key formulas (search these strings to tune):
- Run yards: `gauss(4.3 + adv*.5, 3.5)` with breakaway chance `.03 + (spd-60)/1200`; fumble 1% (+weather).
- Sack chance `.052 + (passRush - passBlock)/420`; 12% of sacks are strip-sacks.
- Scramble `.045 + (qbSpd-60)/700`. Deep shot 17% (forced by play-calling).
- Completion `.695 + (tha-65)/320 + (rte+hnd-130)/520 - (cov-60)/240 - .24 if deep`, clamped .30–.76; INT `.022 + (cov-tha)/1600`.
- Targets weighted WR1 3.2, WR2 2.3, WR3 1.5, TE 1.8, RB 1.3 × ovr/60.
- FG make `1.06 - max(0,dist-25)*.0135 + accuracy/power terms - weather`.
- Penalties 6% of snaps (false start, holding, offside, DPI, defensive holding).
- Clock: run ~37 s, completion ~34 s, incompletion 6 s; hurry-up when trailing late; defensive timeouts late;
  kneel-downs; onside kicks when trailing by ≤16 late (13% recovery); two-point table in `doPAT`.
- Weather (`wxFor`): snow only in `COLD` cities from week 11; rain 20%, wind 8%; each changes completion, deep, FG, fumble, punt.
- Injuries: `.0024 * cfg.inj` per involved player per play, types in `INJ`, length cut by health budget.
- Win probability (`wpHome`): margin + field-position value + rating prior scaled by time left, logistic.
- Decisions: when `ctl.mode` is `4th` or `all` and the user's team has the ball, `step()` returns `'decide'` and
  sets `need` (`4th` / `pat` / `call`); in `all` mode it also asks on defense (`dcall`, downs 1–3). Defensive calls:
  blitz = sack +.075, cmp +.045 (+.08 deep), INT +.002, more YAC breakaways, run −.35 adv; box = run −1.1 adv,
  cmp +.05; dime = cmp −.04 (−.10 deep), INT +.006, run +1.0 adv. `timeout()` lets the user spend a timeout.
  AI defenses call too (`aiDcall`): weights from expected pass rate (down/distance/score, same as the AI offense),
  3rd-and-medium and red-zone blitz bumps, aggressiveness `strat.agg`; coach `def` sharpens the weights. League mix is
  about 65% base, 17% dime, 9% blitz, 9% box. The effect sizes above were tuned so league calibration stays where it
  was before AI calls existed (~20.5 pts, ~221 pass yds, ~120 rush yds, ~1.48 TO per team-game). `choose(x)` then `step()` resumes. `setMode('watch')` hands control back to AI.

Calibration today (`tests/sim_calibration.js`): ~20.3 pts, 224 pass yds, 119 rush yds, 1.5 TO, 63 plays, 4.5 penalties per team-game.

## 4. Season flow

```
newLeague → regular (17 weeks) → startPlayoffs (7 seeds/conf, #1 bye, reseed) → nextRound ×4
  → endSeason (awards, records, history, owner grades, achievements, coach carousel) → startDraft (7 rounds, 224 picks)
  → finishDraft → startResign (AI decides; user list) → startFA (30 days, aiFADay per day)
  → startPreseason (archive stats, age+develop, retire, trim/fill rosters, new schedule, new draft class, preseason stories)
  → startRegular (user must be ≤ 53)
```
`postWeek()` after every regular week: Player of the Week, offer expiry, AI offers (30%), AI-AI trade (13%),
deadline after week 10, Pro Bowl after week 13, `genStories()`.

## 5. Contracts, cap, free agency

- `cval(p)` market value from ovr/pot, position multiplier `POSM`, age discount; league payrolls scaled to ~91% of cap at creation.
- Hard cap `CAP` (league setting). Minimum contracts and rookie deals may exceed it (realistic and intentional).
- `mood(p, tid)` → score + reasons from winning (W trait ×2), market/hype (F ×2), loyalty (L), playing time (uses `RC`).
- `askFor(p, tid, yrs)` = value × mood factor × money trait × difficulty (user only) × `yrsAdj` (young pay more per year
  for long deals, vets less). `willSign` gates signings.
- Re-sign phase: user sees `S.resign`; AI keeps players with value > 8 (stars always, with a cap squeeze discount).
  Franchise tag = average of top-5 salaries at the position, one per offseason. Extensions in-season for expiring deals (+5%).
- Releases leave dead money through the contract's end (except rookies cut in their draft offseason).
- AI free agency: `aiFADay` (one signing per team per day max, needs first, cheap pre-filter by `cval`). `aiFill` tops up
  rosters in preseason. `fillRoster` makes emergency min signings if a position has too few healthy players.

## 6. Draft, development, retirement

- Draft class (260) is generated at preseason for that season's draft so the user can scout all year.
  Scouted ratings use fixed per-player noise scaled by the user's scouting budget (`scoutAll`).
- Order: non-playoff teams worst first, then by playoff exit round, champion last. AI picks by pot .6 / ovr .4 + need.
- Rookie pay `max(.75, 9·e^(-pick/20))`, 4 years for round 1, 3 otherwise.
- `develop(p, coach)`: age curve (+3.5 ≤23 … −3.6 ≥32) + noise + coaching budget + coach `dev`; young players pulled toward potential.
- Retire at 37, or 40% from 33+, or low-rated vets; FAs 29+ often retire. Hall of Fame score from peak seasons
  above 70, MVPs, POYs, All-League and Pro Bowls (≥ 45). Long-tenured HOFers get their number retired.

## 7. Trades

- Value: players `pval` = `((ovr·.7 + pot·.3 − 38)²/10) × age factor × injury factor`; picks `kval` by round and the
  original team's record (future picks ×.85).
- `tradeEval`: AI needs `get × (1.08 + .1·(diff−1)) + 2 ≤ give`; cap and roster-size checks for both sides.
- `balance()` adds the user's cheapest sufficient asset ("What would make this work?"). `blockOffers()` asks every team for
  ≤ 3 assets under the target value. `aiOffers()` builds unsolicited offers. `aiAiTrade()` swaps similar-value non-QBs.
- Trades lock after week 10 and during playoffs; allowed during the draft (`syncSlots` updates draft order).

## 8. Money, owner, coaches, awards

- `gameMoney`: national TV $12M/game, tickets (attendance from market, hype, price, facilities), merch, sponsors;
  salary and four budget items expensed per game. Budgets: coaching (development), health (injury length),
  facilities (attendance), scouting (draft accuracy). Effect scale `budF` = (budget−15)/25.
- Owner grades decay 60/40 each season; fired if the sum < −1.1 after 3+ seasons → user picks a new team.
- Coaches: off/def/dev 25–95; AI fires after bad seasons; `coachCarousel` ages/retires/rehires; Coach of the Year.
- Awards in `endSeason` from `offSc` / `defSc` formulas; All-League by position; Pro Bowl week 13; POTW weekly.
- Achievements: 14 in `ACH`, checked in `checkAch()`.

## 9. Storylines (`genStories`, `preseasonStories`, `heal`)

`story(key, {type, title, body, tid, pid, gid, heat, end})` upserts by key per season; `endStory(key, text)` resolves it.
User-team stories post to News. Types: streak, unbeaten, winless, record (pace vs `S.rec` or `REC_BASE`), mvp,
rookie, hotseat, owner, contract (week 3), milestone (`MILES`), revenge (next week, former team from `car`), rivalry
(`S.riv`: ≥2 one-score games in last 4 or a playoff knockout), clinch/elim/race (uses `playoffOdds(250)` from week 12),
tank, comeback (injury ≥ 6 weeks, in `heal`), cinderella, final rematch, farewell, breakout, defend, new coach, rookie to watch.
`heat` orders them; the UI shows the top 3 on Home and filters by team/player/game elsewhere.

## 10. UI map (`src/ui.html`)

- Tabs: Home · Roster · Standings · Schedule · League. Sub-views push onto `stack` (Back button).
- Views (`V.*`): home (phase-specific: draftView, resignView, faHome, preView), roster (depth chart ▲▼, contracts),
  stand (+ odds), sched, bracket, league hub, leaders, pstats, tstats, power, awards, records, hof, history, txs, feats,
  fa, finances, strategy, owner, settings, coach, drafthist, retired, stories, prospects, races, potwl, injuries,
  upcoming, compare, ach, autoplay, trade, block.
- Sheets: playerSheet (+ godForm), retiredSheet, teamSheet, boxSheet, recapSheet, pregame, live viewer.
- Live viewer (`src/live.js`): `liveOpen` → `tickLive` (steps the engine when it runs out of log) → `startPlay`
  (`BC.play` builds the scene) → `reveal` at the scene's result time (TV score bug, `banner`, commentary `comm`,
  lower-third stat graphic, crowd reaction, WP chart + momentum, drive tracker, tabs) → `showDecision` (play-call
  cards: 4th down, PAT, offense call, defense call) → `endLive` (calls `finishLive`). Closing mid-game calls
  `simOutLive` so the week never stays half-played.
- Broadcast renderer (`src/broadcast.js`): sideline camera projection `P(x,y,z)` (tune `CAM` + `setCam`), far stands
  with an animated crowd that bounces with `hype`, ribbon board, light towers at night, end zones/midfield logo,
  TV line of scrimmage + first-down line, red-zone tint, goalposts, players drawn far→near (home in colour, away in
  white), ball with shadow, penalty flag, weather particles (rain/snow/wind), confetti + fireworks on touchdowns,
  screen shake on hits. Scenes: scrimmage (run, scramble, pass/inc/int, sack, strip-sack, kneel, penalty), kicks
  (FG/PAT/blocked), kickoff (touchback/return/onside/fumble), punt (fair catch/return/touchback/block), TD
  celebration, and pauses (start intro, timeouts, injuries, quarter/half/final).
- Players are cartoon sprites (big helmet + facemask, shoulder pads, swinging arms and legs, dark outline, 2.9 yd tall
  so they read on a phone). The ball carrier gets a team-coloured ring and a name tag; passes leave a short trail;
  replays draw the ball's path on the turf like a telestrator. `settleMotion()` enforces the motion rules after every
  `build()` (jog stretch, camera cut, speed caps).
- Who's who: `GEAR[pos]` sets build (linemen wide, receivers and DBs slim, kickers small) and gear (gloves, compression
  sleeves, hand tape, QB wristband, towels, neck rolls, facemask cage by position, one white kicking shoe). `looks()`
  gives each player a stable skin tone, visor and cleat colour from the player id. Tap a player for a name card
  (`pickAt`). Only the ball carrier is labelled during play (under his feet). Scenes set `sc.hero` for the defender
  the play-by-play credits (tackle from stat deltas, sack, interception, forced fumble, pass breakup); from the
  moment of the result he gets a gold ring and a `TACKLE`/`SACK`/… tag. `tag` places labels so they never overlap.
- Instant replay: `play()` snapshots actor tracks for every play scene (`B.lastPlay`). `replay(angle)` swaps the snapshot
  in, runs scene time from snap−0.45 s to result+0.7 s at ≤0.5× speed with a free camera (`setCam`: `ez`, `sky`,
  `tight`), letterbox and wipe, then `endReplay` restores the current scene. Triggers live in `replayFor()` (live.js):
  touchdowns (after the celebration), turnovers, stops on downs, blocked kicks, safeties, onside recoveries, 3rd/4th-down
  sacks, 50+ yd field goals, 25+ yd gains, 40+ yd returns.
- Audio (`SND` in live.js): looping crowd bed whose level follows game tension, cheers/groans/"ooh", air horn on
  home TDs, organ riff and "DE-FENSE" chant on big downs, whistle, hit thuds, kicks, ball whoosh. `buzz()` vibrates on
  devices that support it.
- `busy(fn)` shows a spinner for long actions. `toast()` for feedback. `save()` debounced 250 ms.
- Storage: IndexedDB db `gridiron-gm`, store `kv`, key `gridiron-gm-v2`; 4 s timeout then localStorage.
