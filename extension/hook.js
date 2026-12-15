// Runs inside the portal page (MAIN world). Watches the portal's own attendance requests
// and passes the RESPONSES to bridge.js. The auth token stays in this closure:
// it is never stored, logged or sent anywhere.
(() => {
  if (window.__attviz) return;
  window.__attviz = true;

  const realFetch = window.fetch;
  const RE = /getPerDayAttendance(Count|Details)/i;
  const templates = {}; // kind -> { url, auth, ct, body }
  let termStart = null; // earliest date seen in the per-day totals

  const maskBody = b =>
    Object.fromEntries(Object.entries(b || {}).map(([k, v]) => [k, typeof v === "number" ? "#" : v]));
  const emit = (kind, data, meta) =>
    window.postMessage({ src: "attviz", kind, data, meta }, location.origin);
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  const toText = async b => {
    if (b == null) return null;
    if (typeof b === "string") return b;
    if (b instanceof URLSearchParams) return b.toString();
    if (b instanceof Blob) return b.text();
    if (b instanceof ArrayBuffer || ArrayBuffer.isView(b)) return new TextDecoder().decode(b);
    return null;
  };

  const capture = async (probe, init, copy) => {
    const hdr = new Headers((init && init.headers) || (probe.req ? probe.req.headers : undefined));
    let text = await toText(init && init.body);
    if (text == null && probe.req) text = await probe.req.text();
    let body = null;
    try { body = JSON.parse(text); } catch {}
    templates[probe.kind] = {
      url: new URL(probe.url, location.href).href,
      auth: hdr.get("authorization"),
      ct: hdr.get("content-type") || "application/json",
      body
    };
    const data = await copy.json();
    if (!Array.isArray(data)) return;
    if (probe.kind === "count") {
      const ds = data.map(d => String((d && d.date) || "").slice(0, 10)).filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s)).sort();
      if (ds[0] && (!termStart || ds[0] < termStart)) termStart = ds[0];
    }
    emit(probe.kind, data, { request: maskBody(body) });
  };

  window.fetch = async function (input, init) {
    let probe = null;
    try {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const m = RE.exec(url);
      if (m) probe = { kind: m[1].toLowerCase(), url, req: input instanceof Request ? input.clone() : null };
    } catch {}
    const res = await realFetch.apply(this, arguments);
    try {
      if (probe && res.ok) capture(probe, init, res.clone()).catch(() => {});
    } catch {}
    return res;
  };

  // Console helper: ask the portal for a wider date range (default: whole term up to today).
  //   __attvizRange()                      or      __attvizRange("2026-10-01", "2026-12-15")
  window.__attvizRange = async (start, end) => {
    start = start || termStart;
    end = end || iso(new Date());
    if (!start) { console.warn("[attviz] pass a start date, e.g. __attvizRange('2026-10-01')"); return; }
    for (const kind of ["details", "count"]) {
      const t = templates[kind];
      if (!t || !t.body) { console.warn(`[attviz] no usable ${kind} request captured yet: reload the Attendance page, then retry`); continue; }
      const fit = (d, sample) => /^\d{4}-\d{2}-\d{2}$/.test(d) && /^\d{4}-\d{2}-\d{2}/.test(String(sample)) ? d + String(sample).slice(10) : d;
      const body = { ...t.body, startDate: fit(start, t.body.startDate), endDate: fit(end, t.body.endDate) };
      const r = await realFetch.call(window, t.url, {
        method: "POST",
        headers: { authorization: t.auth, "content-type": t.ct },
        body: JSON.stringify(body)
      });
      if (!r.ok) { console.warn(`[attviz] ${kind}: HTTP ${r.status} (token expired? reload the page and retry)`); continue; }
      const data = await r.json();
      if (Array.isArray(data)) { emit(kind, data, { request: maskBody(body) }); console.log(`[attviz] ${kind}: ${data.length} rows, ${body.startDate} to ${body.endDate}`); }
      else console.warn(`[attviz] ${kind}: unexpected response`);
    }
  };
})();
