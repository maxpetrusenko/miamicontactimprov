import test from "node:test";
import assert from "node:assert/strict";
import { makeCode, normEmail, normPhone, validate, buildEmail } from "../functions/_lib/tourist.js";
import { onRequestPost as signup } from "../functions/api/tourist.js";
import { onRequestPost as admin } from "../functions/api/tourist-admin.js";

test("code format", () => {
  for (let i = 0; i < 200; i++) assert.match(makeCode(), /^MCI-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
});
test("email normalisation collapses gmail tricks only", () => {
  assert.equal(normEmail("Max.Pet+x@Gmail.com"), "maxpet@gmail.com");
  assert.equal(normEmail("a+b@example.com"), "a+b@example.com");
  assert.equal(normEmail("nope"), null);
});
test("phone normalisation", () => {
  assert.equal(normPhone("+1 (305) 555-0123"), "3055550123");
  assert.equal(normPhone("123"), null);
});
test("validate requires first_time", () => {
  assert.ok(validate({ name: "A", email: "a@b.co", phone: "3055550123", first_time: false }).error);
  assert.equal(validate({ name: "A", email: "a@b.co", phone: "3055550123", first_time: true }).phone, "3055550123");
});
test("email wording", () => {
  const m = buildEmail({ name: "Ana Ruiz", code: "MCI-ABC234", again: false });
  assert.match(m.text, /Your second Contact Improv class is free\. Show this code at the door: MCI-ABC234\./);
  assert.match(m.text, /luma\.com\/miamicontactimprov/);
  assert.match(m.text, /Friday, 7–9 PM/);
});

// Minimal in-memory D1 stand-in for the three statements the handlers use.
function fakeDb() {
  const rows = [];
  const stmt = (sql) => ({
    bind(...a) {
      return {
        async first() {
          if (/WHERE email = \?1 OR phone/.test(sql)) return rows.find((r) => r.email === a[0] || r.phone === a[1]) || null;
          if (/WHERE code = \?1 OR email/.test(sql)) return rows.find((r) => r.code === a[0] || r.email === a[1] || r.phone === a[2]) || null;
          if (/WHERE code = \?1$/.test(sql)) return rows.find((r) => r.code === a[0]) || null;
          return null;
        },
        async run() {
          if (/^INSERT/.test(sql)) {
            if (rows.some((r) => r.email === a[2] || r.phone === a[4])) throw new Error("UNIQUE constraint failed: tourist_codes.email");
            rows.push({ code: a[0], name: a[1], email: a[2], email_raw: a[3], phone: a[4], phone_raw: a[5], created_at: a[6], redeemed: 0 });
            return { meta: { changes: 1 } };
          }
          if (/SET email_sent_at/.test(sql)) { const r = rows.find((x) => x.code === a[1] || x.id === a[1]); if (r) r.email_sent_at = a[0]; return { meta: { changes: 1 } }; }
          if (/SET redeemed = 1/.test(sql)) { const r = rows.find((x) => x.code === a[1] && !x.redeemed); if (r) { r.redeemed = 1; r.redeemed_at = a[0]; } return { meta: { changes: r ? 1 : 0 } }; }
          return { meta: { changes: 0 } };
        },
      };
    },
  });
  return { prepare: stmt, rows };
}

test("signup, repeat, redeem", async () => {
  const sent = [];
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return { ok: true }; };
  const env = { DB: fakeDb(), RESEND_API_KEY: "x", TOURIST_ADMIN_TOKEN: "tok" };
  const req = (b) => ({ json: async () => b });
  const good = { name: "Ana", email: "ana@example.com", phone: "305-555-0123", first_time: true };

  let res = await signup({ request: req(good), env });
  assert.deepEqual(await res.json(), { ok: true, status: "created" });
  assert.equal(sent.length, 1);
  const code = env.DB.rows[0].code;

  res = await signup({ request: req({ ...good, email: "other@example.com" }), env }); // same phone
  const again = await res.json();
  assert.equal(again.status, "already");
  assert.equal(again.resent, false); // inside the cooldown: nothing sent, and the reply says so
  assert.equal(sent.length, 1);
  assert.equal(env.DB.rows.length, 1);

  res = await signup({ request: req({ ...good, website: "spam" }), env });
  assert.equal(env.DB.rows.length, 1);

  const areq = (action, auth) => ({ headers: { get: () => auth }, json: async () => ({ action, code }) });
  res = await admin({ request: areq("lookup", "Bearer bad"), env });
  assert.equal(res.status, 401);
  res = await admin({ request: areq("redeem", "Bearer tok"), env });
  assert.equal((await res.json()).just_redeemed, true);
  res = await admin({ request: areq("redeem", "Bearer tok"), env });
  assert.equal((await res.json()).just_redeemed, false);
});
