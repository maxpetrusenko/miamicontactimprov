// POST /api/tourist-admin  { action: "lookup" | "redeem", code }
// Bearer token = TOURIST_ADMIN_TOKEN (Pages secret, kept in Doppler). Used by /admin/tourist.
import { normEmail, normPhone, json } from "../_lib/tourist.js";

function safeEqual(a, b) {
  const x = new TextEncoder().encode(String(a)), y = new TextEncoder().encode(String(b));
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

const COLS = "code, name, email_raw AS email, phone_raw AS phone, created_at, redeemed, redeemed_at, is_test";

export async function onRequestPost({ request, env }) {
  const auth = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!env.TOURIST_ADMIN_TOKEN || !auth || !safeEqual(auth, env.TOURIST_ADMIN_TOKEN)) return json({ ok: false, error: "unauthorized" }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "bad_request" }, 400); }
  const q = String(body.code || "").trim();
  if (!q) return json({ ok: false, error: "bad_request" }, 400);

  const code = q.toUpperCase().replace(/^MCI-?/, "MCI-");
  const row = await env.DB.prepare(`SELECT ${COLS} FROM tourist_codes WHERE code = ?1 OR email = ?2 OR phone = ?3 LIMIT 1`)
    .bind(code, normEmail(q) || "-", normPhone(q) || "-").first();
  if (!row) return json({ ok: false, error: "not_found" }, 404);

  if (body.action === "redeem") {
    const res = await env.DB.prepare("UPDATE tourist_codes SET redeemed = 1, redeemed_at = ?1 WHERE code = ?2 AND redeemed = 0")
      .bind(new Date().toISOString(), row.code).run();
    const fresh = await env.DB.prepare(`SELECT ${COLS} FROM tourist_codes WHERE code = ?1`).bind(row.code).first();
    return json({ ok: true, row: fresh, just_redeemed: res.meta.changes === 1 });
  }
  return json({ ok: true, row });
}
