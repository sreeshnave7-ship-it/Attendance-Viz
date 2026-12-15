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
- The preview query selects a visual state only. Entered data still controls attendance totals.
