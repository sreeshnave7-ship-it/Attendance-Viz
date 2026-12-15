# AGENTS.md: rules for every task

DATA NOTE: This app is manual-input only (no portal, no extension, no storage adapter). Ignore extension/ and DATA_CONTRACT sections 1 and 5. Inputs: held, attended, cocurricular, medical, semesterTotal, requiredPct. counted attended = attended + cocurricular + medical; remaining = semesterTotal - held. The formulas in DATA_CONTRACT section 3 still apply.

## Project
Visual-first attendance dashboard ("Attendance."). Data comes from a browser extension in `extension/` (DONE, do not edit unless a task says so). You build `dashboard/`.
Spec: `docs/SPEC.md`. Data shapes and formulas: `docs/DATA_CONTRACT.md`. Progress: `STATE.md`.

## Stack (fixed)
Vite + vanilla JS (ES modules). Three.js (WebGL) + GSAP. Vitest for logic. No React/Vue, no TypeScript, no CSS framework, no UI library.
Everything is bundled locally: NO CDNs, NO remote fonts or images, NO eval or inline scripts, NO network requests of any kind (it runs as a browser-extension page with a strict CSP). Fonts come from `@fontsource-variable/*` packages imported in JS.

## Data rule
The UI never reads storage or files directly. Everything goes through `src/data/adapter.js` -> `getModel()`, which returns the model defined in `docs/DATA_CONTRACT.md`.
Source: extension storage (`browser`/`chrome`.storage.local) when available, otherwise `public/mock/<demo>.json` chosen by `?demo=safe|borderline|cooked|doomed` (default `cooked`). Live-update on `storage.onChanged`.
Pure logic lives in `src/data/model.js` with Vitest tests. Do NOT open `public/mock/*.json` (large; they match the contract).

## Structure
`dashboard/src/{core,data,hud,scenes,shaders,styles}/`, one module per visual.
Scenes export `init(ctx)`, `update(model, dt)`, `setActive(bool)`, `dispose()`.
Shared: `core/renderer.js` (ONE WebGL context for all scenes), `core/store.js` (model, whatIf, view, quality), `core/tokens.js`.

## Quality bar
60fps target on a mid laptop. DPR capped at 2. Pause rendering when the tab is hidden or a view is inactive. Quality tiers per SPEC. Honour `prefers-reduced-motion`. WebGL failure => static CSS fallback, never a crash. No console errors. Slider and nav are keyboard-operable. Text contrast AA.

## Scope discipline
Build only what SPEC.md lists for the current task. No attendance entry, accounts, analytics, notifications, extra pages, or "nice extras". If something is ambiguous, choose the simplest reading and note it in STATE.md. Do not ask questions.

## Token discipline
Read only AGENTS.md, STATE.md, and the SPEC/CONTRACT sections the task names.
Edit files in place; never rewrite a file wholesale to change a few lines. Do not paste code in your final message.
Final message: 8 lines max (what changed, how to run, what to check).

## Git
One branch per milestone (name given in the task). Small commits. Update STATE.md (tick tasks, list decisions, known issues). Open a PR with the same summary.

## Checks
`cd dashboard && npm test && npm run build` must pass. After visual changes run `npm run shots` if available (Playwright -> `dashboard/shots/<view>-<state>.png`). If the sandbox cannot run a browser, say so in STATE.md and carry on; never block on it.
