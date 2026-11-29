// POST /api/review: save one clinician review to the D1 database (binding: DB).
const ROLES = ["nephrologist","transplant_surgeon","urologist","coordinator","nurse","dietitian","pharmacist","medical_officer","other"];
const MARKS = ["ok","factual","wording","unsure"];
const ENDORSE = ["yes","after_changes","no"];
const cut = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "not_configured" }, 503);
  let d;
  try { d = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  if (d.website) return json({ ok: true, ref: "REV-0000" }); // honeypot: bots fill hidden field

  const r = d.reviewer || {};
  const name = cut(r.name, 120), hospital = cut(r.hospital, 160), email = cut(r.email, 160).toLowerCase();
  const role = ROLES.includes(r.role) ? r.role : "";
  if (!name || !hospital || !role || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "missing_fields" }, 400);

  const items = (Array.isArray(d.items) ? d.items : []).slice(0, 300).map(i => ({
    id: cut(i.id, 32), no: Number.isInteger(i.no) ? i.no : null, text: cut(i.text, 600),
    mark: MARKS.includes(i.mark) ? i.mark : null, note: cut(i.note, 2000), sug: cut(i.suggestion, 2000)
  })).filter(i => i.id && (i.mark || i.note || i.sug));
  const ratings = Object.entries(d.ratings || {}).slice(0, 40)
    .map(([k, v]) => [cut(k, 8), Number(v)]).filter(([k, v]) => k && Number.isInteger(v) && v >= 1 && v <= 5);
  const general = cut(d.general, 5000);
  if (!items.length && !ratings.length && !general && !ENDORSE.includes(d.endorse)) return json({ error: "empty" }, 400);

  const ip = request.headers.get("cf-connecting-ip") || "";
  const ipHash = await sha("mykidney-review|" + ip);
  const recent = await env.DB.prepare("SELECT COUNT(*) n FROM reviews WHERE ip_hash=? AND created_at > datetime('now','-1 day')").bind(ipHash).first();
  if (recent && recent.n >= 5) return json({ error: "rate_limited" }, 429);

  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  const ins = await env.DB.prepare(`INSERT INTO reviews (created_at,content_version,lang,name,role,role_other,hospital,reg_no,email,consent_contact,consent_name,general,ip_hash,endorse,scope)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(now, cut(d.version, 16), d.lang === "ms" ? "ms" : "en", name, role,
    role === "other" ? cut(r.roleOther, 80) : null, hospital, cut(r.regNo, 40) || null, email,
    r.consentContact ? 1 : 0, r.consentName ? 1 : 0, general || null, ipHash,
    ENDORSE.includes(d.endorse) ? d.endorse : null, cut(Array.isArray(d.scope) ? d.scope.join(",") : "", 80) || null).run();
  const id = ins.meta.last_row_id, ref = "REV-" + String(id).padStart(4, "0");

  const stmts = [env.DB.prepare("UPDATE reviews SET ref=? WHERE id=?").bind(ref, id)];
  for (const i of items) stmts.push(env.DB.prepare("INSERT INTO review_items (review_id,claim_id,claim_no,claim_text,mark,note,suggestion) VALUES (?,?,?,?,?,?,?)")
    .bind(id, i.id, i.no, i.text, i.mark, i.note || null, i.sug || null));
  for (const [k, v] of ratings) stmts.push(env.DB.prepare("INSERT INTO stage_ratings (review_id,stage,rating) VALUES (?,?,?)").bind(id, k, v));
  await env.DB.batch(stmts);
  return json({ ok: true, ref, at: now });
}

export const onRequest = () => json({ error: "method_not_allowed" }, 405);
