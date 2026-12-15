# MILESTONE PROMPTS (paste one per Codex task; each ends in a PR)

Every prompt starts the same way: "Read AGENTS.md and STATE.md first."

## Task 0: kickoff (no changes)
Read AGENTS.md, STATE.md, docs/SPEC.md, docs/DATA_CONTRACT.md. Change no files. Reply in 12 lines max: (1) your build plan following the milestones in STATE.md, (2) up to 5 contradictions or underspecified points in the docs, (3) the three riskiest technical points. Stop.

## M1: foundation (branch m1-foundation)
Read AGENTS.md, STATE.md, SPEC sections 2, 3, 8, 9, and the whole DATA_CONTRACT.
Build: (a) scaffold `dashboard/` (Vite vanilla, three, gsap, vitest, @fontsource-variable fonts, @playwright/test as devDependency). (b) `src/data/model.js` implementing the contract (pure) + Vitest tests that load `public/mock/cooked.json` and assert overall 75/158, mustAttend 174, state cooked, and that `doomed.json` yields overall state doomed; also tests for applyWhatIf. (c) `src/data/adapter.js` (extension storage or `?demo=`). (d) HUD only: hero number (odometer, variable font tied to mood), verdict line, overall %, state chip, settings drawer (threshold, term end), nav pills with three empty placeholder views on a plain dark background, `?dev=1` demo switcher. (e) `npm run shots`.
Done when: all four demos show correct state, hero text and copy; `npm test` and `npm run build` pass.
Do not build any 3D, shaders or slider yet.

## M2: background (branch m2-background)
Read AGENTS.md, STATE.md, SPEC sections 3, 7 (background, weather, quality tiers, reduced motion).
Build `core/renderer.js` (single WebGL context), `shaders/background.*`, weather layer, `core/quality.js` (frame-time sampling, tiers), reduced-motion handling, state crossfade (>= 1.2s). Drive everything from `mood`/`state`.
Done when: switching `?demo=` states shows four clearly different looks, quality tiers can be forced with `?q=low|medium|high`, and CPU/GPU idle drops when the tab is hidden.

## M3: system view (branch m3-system)
Read AGENTS.md, STATE.md, SPEC sections 3, 4.
Build `scenes/system.js`: black hole (disk, lensing, horizon scaling), planets and orbits per state incl. doomed behaviour, hover labels, click sets scope in the store, pointer parallax. Ignore the what-if slider.
Done when: cooked and doomed demos are visibly different and dramatic; safe looks calm; 60fps on high tier.

## M4: what-if (branch m4-whatif)
Read AGENTS.md, STATE.md, SPEC section 2 (slider, reactor), DATA_CONTRACT sections 3-4.
Build the signed slider (scoped, keyboard, double-click reset), reactor core cells, and wire the what-if result into hero, planets, background and verdict, all lerped. Add tests if model.js changes.
Done when: dragging from -30 to +30 smoothly morphs every element and states change at the right thresholds.

## M5: tanks + transitions (branch m5-tanks)
Read AGENTS.md, STATE.md, SPEC sections 1, 5.
Build `scenes/tanks.js` (glass vessels, real sloshing from pointer and device tilt, threshold line, bubbles) and the cinematic transitions between all three views (placeholder sky is fine).
Done when: sloshing feels physical and view switches are smooth, with inactive views not rendering.

## M6: sky + scrubber (branch m6-sky)
Read AGENTS.md, STATE.md, SPEC section 6, DATA_CONTRACT section 2 (classes, history).
Build `scenes/sky.js` and the time scrubber that drives hero number and background from `history`.
Done when: miss-streaks are visible as dark gaps, constellations connect attended stars, and scrubbing replays the term.

## M7: polish (branch m7-polish)
Read AGENTS.md, STATE.md, SPEC section 7 (everything except background/weather/quality).
Build intro, glass refraction cards, tilt/parallax, sound (off by default, synthesized), haptics. Tune quality tiers across all views.
Done when: intro is skippable and `?intro=0` works; sound is silent until enabled.

## M8: package as extension (branch m8-extension)
Read AGENTS.md, STATE.md, `extension/manifest.json`.
Add `npm run build:ext`: builds with a relative base into `extension/dashboard/`. Change `extension/popup.html` and `popup.js` into a tiny launcher with one button that opens `dashboard/index.html` in a new tab (no background script). Verify the build has no inline scripts, no eval, no remote URLs. Write `extension/README.md` with Firefox (about:debugging) and Chrome load steps. Keep hook.js and bridge.js unchanged.
Done when: the extension opens the dashboard with live data from storage.

## Review loop (use after any milestone)
"Read AGENTS.md and STATE.md. Problems I see in <view> / <state> (screenshots attached): 1) ... 2) ... Fix only these, touching as few files as possible. Do not add anything else."
