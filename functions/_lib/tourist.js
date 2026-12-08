// Shared helpers for the /tourist signup: validation, normalisation, code generation, email.

// No 0/O/1/I/L: a code read aloud or squinted at on a phone must not be ambiguous.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function makeCode(rand = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const bytes = rand(6);
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return "MCI-" + out;
}

export function normEmail(raw) {
  const e = String(raw || "").trim().toLowerCase();
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return null;
  let [local, domain] = e.split("@");
  // Gmail ignores dots and +tags, so they are one mailbox. Collapse them or one person
  // gets unlimited codes from a single inbox.
  if (domain === "gmail.com" || domain === "googlemail.com") {
    local = local.split("+")[0].replace(/\./g, "");
    domain = "gmail.com";
  }
  if (!local) return null;
  return local + "@" + domain;
}

export function normPhone(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length < 10 || d.length > 15) return null;
  return d;
}

export function validate(body) {
  const name = String(body.name || "").trim().replace(/\s+/g, " ");
  const emailRaw = String(body.email || "").trim();
  const email = normEmail(emailRaw);
  const phone = normPhone(body.phone);
  if (!name || name.length > 100) return { error: "Please enter your name." };
  if (!email) return { error: "That email address does not look right." };
  if (!phone) return { error: "That phone number does not look right." };
  if (body.first_time !== true && body.first_time !== "yes") {
    return { error: "This offer is for people who are new to Miami Contact Improv." };
  }
  return { name, emailRaw: emailRaw.toLowerCase(), email, phone };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function buildEmail({ name, code, again }) {
  const first = String(name).split(" ")[0];
  const lead = again ? "Here is your code again." : "Welcome.";
  const subject = "Your free second class";
  const text = [
    `Hi ${first},`,
    "",
    `${lead} Your second Contact Improv class is free. Show this code at the door: ${code}.`,
    "",
    "The code works once. Class is every Friday, 7–9 PM, at Inner Motion Dance Studio, 216 NE 1st Ave, Hallandale Beach.",
    "See the next date and save your spot: https://luma.com/miamicontactimprov",
    "",
    "See you on the floor,",
    "Miami Contact Improv",
  ].join("\n");
  const html = `<div style="font-family:Georgia,serif;color:#171512;background:#F3EDE1;padding:24px;max-width:520px">
<p>Hi ${esc(first)},</p>
<p>${lead} Your second Contact Improv class is free. Show this code at the door:</p>
<p style="font-size:28px;letter-spacing:2px;font-weight:bold;margin:16px 0">${esc(code)}</p>
<p>The code works once. Class is every Friday, 7&ndash;9 PM, at Inner Motion Dance Studio, 216 NE 1st Ave, Hallandale Beach.</p>
<p>See the next date and save your spot: <a href="https://luma.com/miamicontactimprov" style="color:#9C5A38">luma.com/miamicontactimprov</a></p>
<p>See you on the floor,<br>Miami Contact Improv</p>
</div>`;
  return { subject, text, html };
}

export async function sendCodeEmail(env, { to, name, code, again }) {
  const { subject, text, html } = buildEmail({ name, code, again });
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Miami Contact Improv <hello@miamicontactimprov.com>",
      to: [to],
      reply_to: "hello@miamicontactimprov.com",
      subject, text, html,
    }),
  });
  return r.ok;
}

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
