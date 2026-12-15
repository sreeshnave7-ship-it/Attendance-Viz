# Product direction: Am I Cooked?

A shareable, static, visual-first attendance dashboard. Users enter classes held, classes attended, credited co-curricular and medical hours, an estimated semester total (default 430), and a required percentage (default 75). Data stays in browser local storage. No account, portal integration, extension setup, or course breakdown is required.

The interface follows the supplied reference: sparse editorial information on the left, a vivid realistic black hole and a small spacecraft in the center, and flight data on the right. The ship approaches the event horizon as risk rises; crossing it means recovery requires more consecutive classes than the estimated remaining classes. Labels and numbers communicate the result independently of the visualization. The palette uses black, purple, violet, and restrained cyan, with state-specific accents.

A simulation lets users explore attending or skipping upcoming classes without changing their saved inputs. Reduced motion, keyboard access, responsive layout, contrast, and a non-WebGL fallback are requirements. The previous course-based and extension milestones are superseded by this direction.

## Calculations
Counted attendance is attended + co-curricular + medical, without double counting. Remaining is semester total minus held. At or above threshold T, skips = floor(counted / T - held). Below T, recovery requires ceil((T * held - counted) / (1 - T)) consecutive classes. Recovery is impossible within the estimate when this exceeds remaining. Zero held is a neutral state. Simulations add to held, add to attendance only when attending, and reduce remaining.
