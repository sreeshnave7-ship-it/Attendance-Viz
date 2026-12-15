const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const lerp = (a, b, t) => a + (b - a) * t;

/** Map attendance metrics to scene parameters. Distances are in horizon radii. */
export function sceneParams(model = {}) {
  const m = typeof model === 'string' ? { state: model } : (model.overall || model);
  const state = m.state === 'danger' ? 'cooked' : (m.state || 'safe');
  const remaining = m.remaining;
  const needed = Math.max(0, Number(m.mustAttend ?? m.needed ?? 0));
  const ratio = remaining == null ? null : remaining <= 0 ? (needed > 0 ? 1 : 0) : clamp(needed / remaining);
  const skips = Math.max(0, Number(m.bunksLeft ?? m.skips ?? 3));
  switch (state) {
    case 'safe': {
      // Normalize the unrounded surplus against the available headroom.
      // The linear part keeps every class distinct. The curve gives the
      // last few percentage points more room on screen.
      const threshold = m.threshold ?? .75;
      const margin = clamp(((m.pct ?? threshold) - threshold) / (1 - threshold));
      const zoom = .18 * margin + .82 * margin ** 6;
      return { shipDistance: lerp(8, 12, zoom), gradeColor: [0.12, 0.72, 0.58], turbulence: 0.28, diskSpeed: 0.55, timeScale: 1 };
    }
    case 'borderline': return { shipDistance: lerp(5, 7, clamp(skips / 2)), gradeColor: [1, 0.58, 0.18], turbulence: 0.46, diskSpeed: 0.7, timeScale: 1 };
    case 'cooked': return { shipDistance: ratio == null ? 3.5 : lerp(4.5, 2.5, ratio), gradeColor: [1, 0.24, 0.16], turbulence: 0.75, diskSpeed: 0.9, timeScale: 1 };
    case 'doomed': { const depth = remaining == null ? 0.5 : clamp((needed - remaining) / Math.max(needed, 1)); return { shipDistance: lerp(2, 1.2, depth), gradeColor: [0.69, 0.06, 0.24], turbulence: 0.92, diskSpeed: 0.7, timeScale: 0.35 }; }
    default: return { shipDistance: 12, gradeColor: [0.12, 0.72, 0.58], turbulence: 0.2, diskSpeed: 0.5, timeScale: 1 };
  }
}

// The app's calculated verdict is authoritative. Demo URLs may preview the
// background before entry, but must never replace the user's flight signal.
export function flightSignal(model) {
  if (!model || model.state === 'empty') return 'empty';
  if (model.needed > 0) {
    return model.remaining != null && model.needed > model.remaining ? 'doomed' : 'cooked';
  }
  return model.skips >= 3 ? 'safe' : 'borderline';
}

export const signalWords = {
  safe: 'ALL CLEAR',
  borderline: 'CLOSE TO THE LINE',
  cooked: 'RECOVERY POSSIBLE',
  doomed: 'PAST THE HORIZON',
  empty: 'AWAITING FLIGHT DATA'
};

// The ruler controls radial travel, not just yaw. Leave room on both sides
// of Now even when attendance is already at an extreme.
export function flightPosition(distance, simulation = 0, range = 30) {
  const inside = distance < 2.5;
  // Keep the safe range wide enough to see changes even at high attendance.
  let rest;
  if (inside) rest = lerp(.882, .945, clamp((2-distance)/.8));
  else if (distance >= 8) rest = lerp(.16, .416, clamp((12-distance)/4));
  else rest = lerp(.416, .52, clamp((8-distance)/5.5));
  const limit = simulation < 0 ? (inside ? .84 : 0) : (inside ? 1 : .68);
  const amount = Math.abs(simulation)/Math.max(1,range);
  // Keep the first steps noticeable and reserve a short tail for the
  // precise input when it extends beyond the ruler.
  const progress = amount <= 1 ? .89 * (1.45*amount-.45*amount*amount)
    : 1-.11/amount;
  return lerp(rest,limit,progress);
}

export function projection(travel) {
  // Interpolate through the rim only while the verdict itself changes.
  const crossing = clamp((travel-.68)/.16);
  const inside = clamp((travel-.84)/.16);
  return {
    radius: .083 + .174*travel + .038*crossing,
    separation: .665 - .325*clamp(travel/.68) - .15*crossing - .15*inside,
    shipScale: .069 - .009*travel - .014*crossing
  };
}

/** Signal brightness in [0,1]. Time is in seconds; reduced motion is steady. */
export function beacon(t, state, reducedMotion = false) {
  if (reducedMotion) return 1;
  const s = state === 'danger' ? 'cooked' : state;
  const phase = (period) => ((t % period) + period) % period;
  if (s === 'borderline') { const p = phase(1.4); return (p < .14 || (p >= .34 && p < .48)) ? 1 : .12; }
  if (s === 'cooked') return phase(1 / 1.8) < .19 ? 1 : .08;
  if (s === 'doomed') {
    // SOS: 180ms dots, 540ms dashes, with one unit between marks and three between letters.
    const p = phase(8.64);
    const marks = [[0,.18],[.36,.54],[.72,.9],[1.44,1.98],[2.16,2.7],[2.88,3.42],[3.96,4.14],[4.32,4.5],[4.68,4.86]];
    return marks.some(([start,end]) => p >= start && p < end) ? 1 : .06;
  }
  const p = phase(2); return .25 + .75 * Math.pow(Math.max(0, Math.cos(p * Math.PI)), 8);
}
export const signalColors = { safe: '#3dff9a', borderline: '#ffb347', cooked: '#ff9952', doomed: '#ff375f', empty: '#c084fc' };
