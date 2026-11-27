// Olympic Park answer finder: BM25 over KSPO&CO open data, every hit carries its source row and date.
// Shared by the page (inlined at build) and check.mjs, so the score the check reports is the page's own ranking.
const WORD = /[a-z0-9]+/g;
const HANGUL = /[가-힣]+/g;

export function tokens(text) {
  const t = String(text || "").toLowerCase();
  const out = t.match(WORD) || [];
  for (const run of t.match(HANGUL) || []) {
    if (run.length < 2) out.push(run);
    else for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
  }
  return out;
}

// Question titles say what a row is about; weighting them twice keeps a long answer body from drowning them.
function docText(d) {
  return d.kind === "faq" ? `${d.title} ${d.title} ${d.body}` : `${d.title} ${d.title} ${d.place || ""}`;
}

export function buildIndex(docs, k1 = 1.5, b = 0.75) {
  const tf = docs.map((d) => {
    const m = new Map();
    for (const w of tokens(docText(d))) m.set(w, (m.get(w) || 0) + 1);
    return m;
  });
  const len = tf.map((m) => [...m.values()].reduce((a, c) => a + c, 0));
  const avg = len.reduce((a, c) => a + c, 0) / Math.max(1, len.length);
  const df = new Map();
  for (const m of tf) for (const w of m.keys()) df.set(w, (df.get(w) || 0) + 1);
  const n = docs.length;
  const idf = new Map([...df].map(([w, f]) => [w, Math.log(1 + (n - f + 0.5) / (f + 0.5))]));
  return { docs, tf, len, avg, idf, k1, b };
}

export function search(ix, query, k = 5) {
  const q = new Set(tokens(query));
  const scored = [];
  ix.tf.forEach((m, i) => {
    let s = 0;
    for (const w of q) {
      const f = m.get(w);
      if (f) s += ix.idf.get(w) * (f * (ix.k1 + 1)) / (f + ix.k1 * (1 - ix.b + (ix.b * ix.len[i]) / ix.avg));
    }
    if (s > 0) scored.push([s, i]);
  });
  scored.sort((a, c) => c[0] - a[0] || a[1] - c[1]);
  return scored.slice(0, k).map(([score, i]) => ({ score, doc: ix.docs[i] }));
}

// A notice whose end date has passed is still shown, but labelled, so nobody acts on a closed event.
export function status(doc, today) {
  if (!doc.end) return "always";
  return doc.end < today ? "ended" : doc.start && doc.start > today ? "upcoming" : "open";
}
