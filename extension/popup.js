const api = globalThis.browser || globalThis.chrome;
const out = document.getElementById("out");
const thrInput = document.getElementById("thr");

// ---- the actual logic -------------------------------------------------------
const bunksLeft = (att, tot, T) => Math.floor(att / T - tot + 1e-9);             // >= 0 means safe
const mustAttend = (att, tot, T) => Math.ceil((T * tot - att) / (1 - T) - 1e-9); // consecutive classes
// -----------------------------------------------------------------------------

const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
const verdict = (att, tot, T) => {
  const b = bunksLeft(att, tot, T);
  return b >= 0 ? { text: `safe, ${b} bunk${b === 1 ? "" : "s"}`, cls: b >= 3 ? "safe" : "warn" }
                : { text: `attend next ${mustAttend(att, tot, T)}`, cls: "bad" };
};
const span = arr => { const s = arr.filter(Boolean).map(x => String(x).slice(0, 10)).sort(); return s.length ? [s[0], s[s.length - 1]] : null; };

function render(s) {
  out.replaceChildren();
  const T = Math.min(Math.max(+thrInput.value || 75, 1), 99) / 100;
  const details = s.details || [], count = s.count || [];
  if (!details.length && !count.length) {
    out.append(el("p", "No data yet. Open the Attendance page on the portal, then reopen this popup.", "dim"));
    return;
  }
  const dSpan = span(details.map(r => r.attendanceDate)), cSpan = span(count.map(r => r.date));
  const rq = (s.detailsMeta && s.detailsMeta.request) || {};

  // Overall = the portal's formula, from the per-day totals
  if (count.length) {
    const sum = k => count.reduce((a, d) => a + (+d[k] || 0), 0);
    const p = sum("presentCount"), a = sum("absentCount"), co = sum("cocurricularCount"), med = sum("medicalLeaveCount");
    const att = p + co + med, sched = p + a + co + med, v = verdict(att, sched, T);
    out.append(el("div", `Overall: ${att}/${sched} = ${sched ? ((att / sched) * 100).toFixed(2) : "0.00"}%  (${v.text})`, "big " + v.cls));
    out.append(el("div", `present ${p} + co-curricular ${co} + medical ${med} attended; absent ${a}. Term data: ${cSpan ? cSpan[0] + " to " + cSpan[1] : "?"}`, "dim"));
  }

  out.append(el("div", `Per-class data: ${details.length} classes, ${dSpan ? dSpan[0] + " to " + dSpan[1] : "none"}`, "dim"));
  out.append(el("div", `Last details request: filterType=${rq.filterType}, startDate=${rq.startDate}, endDate=${rq.endDate}`, "dim"));
  if (dSpan && cSpan && dSpan[0] > cSpan[0])
    out.append(el("div", "Per-class data starts later than the term. In the portal console run __attvizRange() (or click back through the months), then reopen this popup.", "dim warn"));

  const by = {};
  for (const r of details) {
    const key = r.courseCode || r.attendanceType || "Other";
    const c = (by[key] ||= { label: r.courseCode ? `${r.courseCode} ${r.courseName || ""}` : (r.courseName || r.attendanceType || "Other"), p: 0, cr: 0, t: 0 });
    c.t++;
    if (r.isPresent) c.p++; else if (r.isMedical || r.isCocurricular) c.cr++;
  }
  const tbl = el("table");
  const head = el("tr"); ["Course", "Present", "Credited", "Total", "%", "Status"].forEach(h => head.append(el("th", h)));
  tbl.append(head);
  for (const c of Object.values(by)) {
    const att = c.p + c.cr, v = verdict(att, c.t, T);
    const tr = el("tr");
    tr.append(el("td", c.label), el("td", c.p), el("td", c.cr), el("td", c.t), el("td", (c.t ? (att / c.t) * 100 : 0).toFixed(2)), el("td", v.text, v.cls));
    tbl.append(tr);
  }
  out.append(tbl);
}

let state = {};
api.storage.local.get(["details", "detailsMeta", "count", "countMeta"], s => { state = s || {}; render(state); });
thrInput.addEventListener("input", () => render(state));
document.getElementById("clr").addEventListener("click", () => api.storage.local.clear(() => { state = {}; render(state); }));
