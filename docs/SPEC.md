# SPEC: "Am I Cooked?" dashboard

One question: **how safe or cooked am I?** The logic is ~10 lines. Everything else is spectacle. No data entry, no extra features.

## 1. Concept
One scene: **a solar system orbiting a black hole.** Planet = course. Black hole = danger. Sky = your term history.
Three views share one model and one HUD: **System** (default), **Tanks**, **Sky**. Pill nav top-center, keys 1/2/3. Transitions are cinematic (camera move + dissolve, <= 900ms).

## 2. HUD (always visible)
- **Hero number** (top-left): odometer digits, counts up on load/change. Shows `bunksLeft` ("safe bunks") when >= 0, else `mustAttend` ("classes to attend"). Doomed: number dimmed + subline "Needs {mustAttend} of {remaining} remaining classes". Variable display font: `wght` and `wdth` follow `mood` (safe = light and wide, doomed = heavy and condensed). Slight 3D tilt toward the pointer.
- **Verdict line** under it, morphs between lines when state changes (copy in section 8).
- **Overall %** small, with a tick at the threshold.
- **What-if slider** (bottom-center): signed -30..+30. Left = "Attend next N", right = "Skip next N", 0 = now. Scope chip: "Overall" by default; clicking a planet/tank sets scope to that course. Everything updates continuously (lerped, never snapped). Double-click resets. Arrow keys work.
- **Reactor core** (beside the slider): up to 12 fuel cells = safe bunks. Cells drain/refill as the slider moves. Cooked: empty cells with a pulsing "need N" ring. Doomed: cracked and dark.
- **Settings** (gear, top-right): threshold % (default 75), term end date, sound toggle (off). Saved to storage key `settings`. Nothing else.

## 3. States
| state | palette | feel |
|---|---|---|
| safe | teal `#2ee6c8` | calm, slow aurora, stable glowing orbits, stars twinkle |
| borderline | amber `#ffb347` | tense swirl, orbits wobble slightly |
| cooked | red `#ff4d5e` + magenta | fast turbulence, embers/rain streaks, rare subtle lightning, orbits eccentric and decaying |
| doomed | void `#0a0010`, rim `#b3002d` | past the event horizon: near-black, red rim light, slow dying pulse, planet goes dark and red-shifted |
Overall state comes from `overall`. Each planet/tank uses its own state. Crossfade between states >= 1.2s.

## 4. System view
- **Black hole** centre. Radius grows with `1 - overall.pct`. Accretion disk (shader ring, hot inner edge), gravitational **lensing** of the background stars (screen-space distortion), dark event-horizon disc.
- **Planets**: one per course (<= 12). Orbit radius by `pct`: healthiest outermost, worst innermost. Size ~ sqrt(total). Glow colour by state.
  safe = circular, steady. borderline = slight wobble. cooked = eccentric, radius slowly oscillating inward. doomed = crossed the horizon: dark, red-shifted, trailing particles, spiralling slowly.
- Hover: label + `pct`, `bunksLeft`/`mustAttend`. Click: set what-if scope. Pointer gives a subtle camera parallax.

## 5. Tanks view
Grid of glass vessels, one per course. Fluid level = `pct`; a threshold line across each. Fluid has real sloshing: driven by pointer velocity and device tilt (DeviceOrientation when available). Colour by state; bubbles when safe; level tweens when what-if changes. Label + number under each.

## 6. Sky view
Every class is a star placed on a ring (angle = date across the term, radial jitter by period). Attended = bright; credited = gold; missed = dim void. Consecutive attended stars connect into constellations; streaks of misses appear as visible dark gaps. **Time scrubber** at the bottom: dragging replays the term; the hero number and background follow `history` at that date (display only).

## 7. Global effects
- **Background**: fullscreen WebGL shader (fbm aurora/fluid) with uniforms `mood`, `time`, state colours. **Weather layer** on top: embers/rain streaks and rare lightning in cooked/doomed.
- **Glass cards**: frosted + refraction (SVG/CSS displacement, chromatic fringe where supported, plain frost fallback). Cards tilt toward the pointer (max 6deg), 2-3 parallax layers.
- **Intro**: <= 3.5s: deep-space fly-in, system assembles, hero number resolves from particle dust. Skippable by click/key. `?intro=0` disables.
- **Sound**: off by default. Synthesized WebAudio drone (no files), pitch/tension follows `mood`. **Haptics**: `navigator.vibrate` short pulse on state change (mobile).
- **Quality tiers** (auto from sampled frame time): high / medium / low. Low: no lensing, fewer particles, DPR 1. `prefers-reduced-motion`: no camera moves, no lightning, shader speed <= 0.2, instant transitions.

## 8. Copy (src/copy.js; rotate when state changes)
- safe: "Comfortable. Touch grass." / "You're ahead. Spend it wisely." / "Plenty of runway."
- borderline: "Walk the line." / "One bad week from trouble." / "Thin ice, but it holds."
- cooked: "Attend everything." / "Recoverable. Barely." / "It's not over. It's close."
- doomed: "Past the event horizon." / "The math has left the chat." / "Mathematically cooked."

## 9. Design tokens
bg `#05060a`, ink `#eaf2ff`, muted `#8a97ad`, glass `rgba(255,255,255,.06)` with border `rgba(255,255,255,.14)`. Spacing: 8px scale. Radius 20-28px.
Fonts (self-hosted variable): one display font with `wght` + `wdth` axes (Bricolage Grotesque or Anybody) + tabular numerals. Desktop first; must stay usable at 390px width.

## 10. Non-goals
No attendance entry, accounts, social, network calls, analytics, notifications, extra pages.
