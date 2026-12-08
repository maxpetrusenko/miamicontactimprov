// POST /api/tourist: issue one one-time code per person and email it.
// One code per email and per phone (UNIQUE columns in D1). A repeat signup gets "already"
// and the existing code is emailed again, always to the address on file, at most once per
// cooldown. Inside the cooldown the response says resent:false and nothing is sent.
import { makeCode, validate, sendCodeEmail, json } from "../_lib/tourist.js";

const RESEND_COOLDOWN_MS = 5 * 60 * 1000;

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, message: "Bad request." }, 400); }

  // Honeypot: a bot fills the hidden field. Answer as if it worked, store nothing.
  if (body.website) return json({ ok: true, status: "created" });

  const v = validate(body);
  if (v.error) return json({ ok: false, message: v.error }, 400);

  const existing = await env.DB.prepare(
    "SELECT id, code, name, email_raw, email_sent_at FROM tourist_codes WHERE email = ?1 OR phone = ?2 LIMIT 1"
  ).bind(v.email, v.phone).first();

  if (existing) {
    const last = existing.email_sent_at ? Date.parse(existing.email_sent_at) : 0;
    if (Date.now() - last > RESEND_COOLDOWN_MS) {
      const ok = await sendCodeEmail(env, { to: existing.email_raw, name: existing.name, code: existing.code, again: true });
      if (!ok) return json({ ok: false, message: "We could not send the email. Please try again in a minute." }, 502);
      await env.DB.prepare("UPDATE tourist_codes SET email_sent_at = ?1 WHERE id = ?2").bind(new Date().toISOString(), existing.id).run();
      return json({ ok: true, status: "already", resent: true });
    }
    // Inside the cooldown nothing is sent; say so.
    return json({ ok: true, status: "already", resent: false });
  }

  const now = new Date().toISOString();
  let code = null;
  for (let attempt = 0; attempt < 5 && !code; attempt++) {
    const c = makeCode();
    try {
      await env.DB.prepare(
        "INSERT INTO tourist_codes (code, name, email, email_raw, phone, phone_raw, first_time, source, redeemed, created_at) VALUES (?1,?2,?3,?4,?5,?6,1,'tourist',0,?7)"
      ).bind(c, v.name, v.email, v.emailRaw, v.phone, String(body.phone).trim().slice(0, 40), now).run();
      code = c;
    } catch (e) {
      const msg = String(e && e.message);
      if (/tourist_codes\.code/.test(msg)) continue; // code collision: draw again
      if (/UNIQUE/.test(msg)) return json({ ok: true, status: "already" }); // concurrent duplicate
      throw e;
    }
  }
  if (!code) return json({ ok: false, message: "Something went wrong. Please try again." }, 500);

  const sent = await sendCodeEmail(env, { to: v.emailRaw, name: v.name, code, again: false });
  if (!sent) {
    // The row stays; submitting again resends the same code.
    return json({ ok: false, message: "We could not send the email. Please try again in a minute." }, 502);
  }
  await env.DB.prepare("UPDATE tourist_codes SET email_sent_at = ?1 WHERE code = ?2").bind(new Date().toISOString(), code).run();
  return json({ ok: true, status: "created" });
}
