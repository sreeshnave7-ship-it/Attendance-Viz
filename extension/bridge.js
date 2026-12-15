// Isolated content script: receives data from hook.js and MERGES it into extension storage,
// so browsing several months in the portal builds up the whole term.
const api = globalThis.browser || globalThis.chrome;
const get = k => new Promise(r => api.storage.local.get(k, r));
const set = o => new Promise(r => api.storage.local.set(o, r));
const keyOf = {
  details: r => [r.attendanceDate, r.periodStartTime, r.periodName, r.courseCode, r.attendanceType].join("|"),
  count: r => String(r.date)
};
let queue = Promise.resolve();

window.addEventListener("message", e => {
  const d = e.data;
  if (e.source !== window || !d || d.src !== "attviz" || !keyOf[d.kind] || !Array.isArray(d.data)) return;
  queue = queue.then(async () => {
    const s = await get([d.kind]);
    const map = new Map((s[d.kind] || []).map(r => [keyOf[d.kind](r), r]));
    for (const r of d.data) if (r && typeof r === "object") map.set(keyOf[d.kind](r), r);
    await set({ [d.kind]: [...map.values()], [d.kind + "Meta"]: { request: d.meta && d.meta.request, savedAt: Date.now() } });
  }).catch(() => {});
});
