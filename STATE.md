# STATE

## Current direction
Manual-entry, shareable attendance dashboard with one spacecraft and black hole. See `docs/PRODUCT_PLAN.md`. This supersedes the extension and course-based milestone plan.

## Progress
- [x] Manual input, local persistence, calculation and simulation model.
- [x] Editorial dashboard, flight-data panel, responsive layout, and WebGL scene with fallback.
- [x] Validate visual presentation in browsers and refine the ship, black hole, and motion.
- [ ] Complete accessibility, device performance, and deployment checks.

## Decisions
- Default semester total is 430; threshold is 75%. Both are editable.
- Remaining classes and the event-horizon verdict are estimates based on the entered semester total.
- Existing extension files are retained but are not part of the new product flow.

## Known issues
- The linked Sketchfab Ranger is marked non-downloadable. The active craft is an original procedural shuttle.

## M3b ship and signal
- Added procedural 3D ship, signal timing, responsive signal frame, and ruler controls.
- Chrome for Testing is available for local screenshot checks. Hardware GPU performance is unmeasured.

## Fluid flight
- [x] Interpolate curved rays at the disk plane, filter fine detail and animate orbiting gas.
- [x] Launch from the input dialog with foreground banking, camera motion and layered parallax. Signed simulation changes steer the craft even within one state.
- [x] Reviewed WebGL screenshots in Chrome for Testing on desktop and at 390px. Checked keyboard and button submission, slider travel, reset and edit/cancel. Reduced motion skips the camera flight.
- Demo URLs preview the scene before data entry only. The signal, ship and scene follow calculated attendance once entered.

## Orbit framing
- [x] Center the optical axis in the available scene above the simulator. Stack the UI through 900px to keep the flight panel clear.
- [x] Share one projected approach between ship and horizon. The ship clears the rim while recovery is possible and crosses it when the estimate rules recovery out.
- [x] Render foreground disk crossings, adjust the inclination and beaming, and filter gas detail by the pixel footprint.
- Verified all four previews in Chrome for Testing, including low-quality phone and tablet layouts, and exercised the live simulation through an event-horizon crossing. 16 unit tests and the production build passed. No hardware FPS measurement.

## Final flight
- [x] Increase radial travel for both directions on the ruler and keep the projected path responsive within each signal.
- [x] Show orange Recovery possible at equality. Red Past the horizon requires strictly more classes needed than remain.
- Chrome verified the cutoff on a demo=doomed URL with 75 attended of 158, a semester total of 432 and a 75% threshold. Skipping 25 gives 249 needed of 249 remaining. Skipping 26 gives 252 needed of 248 remaining.
- 18 tests and production build passed. Local motion capture in dashboard/shots/final-flight.webp.

## High attendance and disk taper
- [x] Use the unrounded counted attendance rate and the selected threshold for safe flight distance. Give the last few percentage points more screen space and reserve the furthest resting position for perfect attendance.
- [x] Fade the projected gas disk and its halo just past the lensed spiral. Preserve the rim and background nebula.
- Chrome verified 400/420 to 420/420 at 75% with 430 total. The ship moved from 262 to 301 px from centre at 1440×900 and from 133 to 153 px at 390×844 with reduced motion. Both stayed All clear. Local screenshots are in dashboard/shots/orbit-*.png.
- Regression tests check every attendance increment in that range, the editable threshold and counted credits.

## Dashboard name
- [x] Renamed the dashboard to “Attendance.” in the header, browser title, accessible home link and project documentation. The private npm package uses `attendance`. Saved attendance data keeps its existing storage key.
