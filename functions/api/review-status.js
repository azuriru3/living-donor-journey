// GET /api/review-status: public summary. Counts only reviews Azril has marked status='verified';
// if one person (same email) submitted more than once, only their newest verified review counts.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ verified: 0, endorsed: 0, pending: 0, roles: {}, named: [], claims: {}, ratings: {} });
  const rows = (await env.DB.prepare("SELECT id,email,role,name,hospital,consent_name,endorse,verified_at,created_at FROM reviews WHERE status='verified' ORDER BY id DESC").all()).results;
  const seen = new Set(), keep = [];
  for (const r of rows) if (!seen.has(r.email)) { seen.add(r.email); keep.push(r); }
  const pending = (await env.DB.prepare("SELECT COUNT(DISTINCT email) n FROM reviews WHERE status='pending'").first()).n;
  const out = { verified: keep.length, endorsed: keep.filter(r => r.endorse === "yes").length, pending, roles: {}, named: [], claims: {}, ratings: {} };
  for (const r of keep) {
    out.roles[r.role] = (out.roles[r.role] || 0) + 1;
    if (r.consent_name) out.named.push({ name: r.name, role: r.role, hospital: r.hospital, endorses: r.endorse === "yes", date: (r.verified_at || r.created_at).slice(0, 10) });
  }
  if (keep.length) {
    const ids = keep.map(r => r.id), q = ids.map(() => "?").join(",");
    const items = (await env.DB.prepare(`SELECT claim_id,mark FROM review_items WHERE mark IS NOT NULL AND review_id IN (${q})`).bind(...ids).all()).results;
    for (const i of items) { const c = out.claims[i.claim_id] ||= { ok: 0, factual: 0, wording: 0, unsure: 0 }; c[i.mark]++; }
    const rt = (await env.DB.prepare(`SELECT stage,AVG(rating) a,COUNT(*) n FROM stage_ratings WHERE review_id IN (${q}) GROUP BY stage`).bind(...ids).all()).results;
    for (const r of rt) out.ratings[r.stage] = { avg: Math.round(r.a * 10) / 10, n: r.n };
  }
  return json(out);
}
