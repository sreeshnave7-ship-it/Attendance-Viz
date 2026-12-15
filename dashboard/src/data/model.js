export const defaults = { held: '', attended: '', cocurricular: 0, medical: 0, semesterTotal: 430, threshold: 75 };
export function validate(d) {
  const e = {};
  for (const key of ['held','attended','cocurricular','medical','semesterTotal']) {
    if (d[key] === '' || !Number.isInteger(Number(d[key])) || Number(d[key]) < 0) e[key] = 'Enter a whole number of 0 or more.';
  }
  if (!e.held && !e.attended && !e.cocurricular && !e.medical && +d.attended + +d.cocurricular + +d.medical > +d.held) e.attended = 'Counted attendance cannot exceed classes held.';
  if (!e.semesterTotal && !e.held && +d.semesterTotal < +d.held) e.semesterTotal = 'Semester total cannot be less than classes held.';
  if (d.threshold === '' || !Number.isFinite(+d.threshold) || +d.threshold < 1 || +d.threshold > 99) e.threshold = 'Enter a percentage between 1 and 99.';
  return e;
}
export function calculate(d, simulation = 0) {
  const held = +d.held + Math.abs(simulation), attended = +d.attended + +d.cocurricular + +d.medical + Math.max(0, -simulation);
  const remaining = Math.max(0, +d.semesterTotal - held), threshold = +d.threshold / 100;
  if (!held) return { held, attended, remaining, threshold, pct: 0, state: 'empty', skips: 0, needed: 0 };
  const pct = attended / held;
  const skips = Math.floor(attended / threshold - held + 1e-9);
  const needed = skips >= 0 ? 0 : Math.ceil((threshold * held - attended) / (1 - threshold) - 1e-9);
  const state = skips >= 0 ? (skips >= 3 ? 'safe' : 'borderline') : needed > remaining ? 'doomed' : 'danger';
  return { held, attended, remaining, threshold, pct, skips: Math.max(0, skips), needed, state };
}
