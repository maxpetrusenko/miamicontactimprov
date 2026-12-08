"""/tourist: signup for the one-time "second class free" code.

New people who arrive from Tourist get one code each. The form posts to the Pages Function
at /api/tourist (functions/api/tourist.js), which stores the row in D1 and emails the code.
The page is noindex and unlisted (seo_variants.PRIVATE_ROUTES).
"""

from shell import page
import schema

TITLE = "Second class free | Miami Contact Improv"
DESC = "Sign up to get a one-time code for a free second class at Miami Contact Improv."

SCRIPT = r"""<script>
(function () {
  var form = document.getElementById('tourist-form');
  if (!form) return;
  var status = form.querySelector('.tourist-status');
  var btn = form.querySelector('button[type="submit"]');
  var done = document.getElementById('tourist-done');
  var MSG = {
    created: 'Check your email. Your code is on its way.',
    already: 'A code was already issued to you. We sent it again.',
    recent: 'We already sent your code a few minutes ago. Check your inbox and spam folder.'
  };
  function say(t) { status.textContent = t; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    say('');
    var data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      first_time: form.elements.first_time.checked,
      website: form.elements.website.value
    };
    if (!data.name || !data.email || !data.phone) { say('Please fill in your name, email and phone.'); return; }
    if (!data.first_time) { say('This offer is for people who are new to Miami Contact Improv.'); return; }
    btn.disabled = true;
    fetch('/api/tourist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (res) {
        if (res.s === 200 && res.d && res.d.ok) {
          form.hidden = true;
          done.querySelector('p').textContent = (res.d.status === 'already' && res.d.resent === false ? MSG.recent : MSG[res.d.status]) || MSG.created;
          done.hidden = false;
          return;
        }
        say((res.d && res.d.message) || 'That did not go through. Try again, or email hello@miamicontactimprov.com.');
        btn.disabled = false;
      })
      .catch(function () {
        say('That did not go through. Try again, or email hello@miamicontactimprov.com.');
        btn.disabled = false;
      });
  });
})();
</script>"""


def tourist():
    body = f"""
<div class="mci-view">
<p class="mci-eyebrow">Welcome</p>
<h1 class="mci-h">YOUR SECOND CLASS IS FREE</h1>

<div class="mci-contact-grid">
  <div class="intro">
    <p>Sign up and we will email you a one-time code. Bring it to any Friday class, 7 to 9 PM, and your second class is free.</p>
  </div>

  <form class="mci-form" id="tourist-form" novalidate>
    <input type="text" name="name" placeholder="Your name" autocomplete="name" aria-label="Your name" required>
    <input type="email" name="email" placeholder="Email address" autocomplete="email" inputmode="email" aria-label="Email address" required>
    <input type="tel" name="phone" placeholder="Phone number" autocomplete="tel" inputmode="tel" aria-label="Phone number" required>
    <label class="tourist-check"><input type="checkbox" name="first_time" value="yes" required> <span>First time at Miami Contact Improv</span></label>
    <div style="position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden" aria-hidden="true">
      <label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
    </div>
    <button type="submit">Get my code</button>
    <p class="note tourist-status" role="status" aria-live="polite"></p>
  </form>

  <div class="mci-form" id="tourist-done" hidden>
    <p class="title mci-h">THANK YOU</p>
    <p></p>
  </div>
</div>
</div>
<style>
.tourist-check {{ display: flex; align-items: center; gap: 10px; font-size: 15px; color: var(--ink); }}
.tourist-check input {{ width: 20px; height: 20px; flex: none; accent-color: var(--terracotta); }}
@media (max-width: 640px) {{ .mci-form input[type="text"], .mci-form input[type="email"], .mci-form input[type="tel"] {{ font-size: 16px; }} }}
</style>
{SCRIPT}
"""
    jsonld = schema.render(
        schema.organisation(),
        schema.website(),
        schema.webpage("/tourist", TITLE, DESC),
    )
    return page(TITLE, DESC, "/tourist", body, jsonld=jsonld)
