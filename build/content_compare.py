"""H008 (seo_h008): one honest "options compared" page for contact improv in Miami.

Only built while the seo_h008 flag is enabled (see build.py and locales.py). Every fact here
is already on the site's own listings and Friday jam pages; nothing new is claimed about a
third party. The organiser of the Friday jam maintains this site and the page says so.
"""

import schema
from shell import answer, band, cite_block, facts, page

SLUG = "contact-improv-miami-alternatives"
ROUTE = "/contact-improv-miami-alternatives"

TITLE = "Contact Improv Miami Options | Miami Contact Improv"
DESC = ("Where to dance Contact Improvisation in Miami, compared side by side: the Friday jam, "
        "the Tuesday class at Dance Arts Miami, and the ecstatic dance nights people confuse with it.")

ANSWER = ("Two recurring Contact Improvisation sessions could be verified in Miami-Dade and Broward: "
          "the Friday jam at Inner Motion Dance Studio in Hallandale Beach, and a Tuesday class at Dance Arts "
          "Miami. Ecstatic dance nights are a different dance. Which fits depends on whether you want a "
          "taught hour, an open jam, or something that is not Contact Improvisation at all. This site "
          "runs the Friday jam, so read that row with that in mind.")


def build():
    body = f"""
<div class="mci-view">
<p class="mci-eyebrow">Compare</p>
<h1 class="mci-h">CONTACT IMPROV IN MIAMI: YOUR OPTIONS, SIDE BY SIDE</h1>
{answer(ANSWER)}
<div class="prose">
<p><strong>Disclosure.</strong> The maintainer of this site, Max Petrusenko, hosts the Friday jam. It is listed here on the same terms as the others. The Tuesday class is verified through its Eventbrite, Meetup and SweatPals listings, not the studio's own site, so check the current week with the organisers before you travel.</p>
<h2>Friday jam or Tuesday class?</h2>
{facts([
    ("", "<strong>Friday jam</strong> (this site)"),
    ("What", "Open, all-levels Contact Improvisation jam; no partner or booking"),
    ("Where", "Inner Motion Dance Studio, 216 NE 1st Ave, Hallandale Beach, FL 33009"),
    ("When", "Fridays 7:00 to 9:00 PM"),
    ("Price", "$20 at the door, sliding scale $20 to $50"),
    ("Pick it if", "You want to dance for two hours and be free to sit out or leave"),
])}
{facts([
    ("", "<strong>Contact Improv: ALL LEVELS</strong> (Dance Arts Miami)"),
    ("What", "Weekly class: connection, weight sharing, momentum, spontaneous partnering; no partner needed"),
    ("Where", "Dance Arts Miami, 250 NE 61st Street, Miami, FL 33137"),
    ("When", "Tuesdays 6:00 to 7:00 PM"),
    ("Price", "$22 first class on Eventbrite, $30 on Meetup and SweatPals; the listings disagree"),
    ("Pick it if", "You live closer to Miami proper, or want a one-hour taught session"),
])}
<p>If you have not danced it before, the <a href="/fundamentals">Fundamentals series</a> and the <a href="/your-first-jam">first-jam walkthrough</a> cover what happens on arrival. Dates and the full list sit on the <a href="/miami-jams">verified sessions page</a>.</p>
<h2>Is ecstatic dance an alternative?</h2>
<p>Not for the same thing. Ecstatic dance nights in Miami and Broward are mostly solo, music-led and run by their own organisers. Contact Improvisation is partnered, usually without music, and built on shared weight. People overlap between the two, and some listings mention both, but a ticket to one is not a ticket to the other. Our <a href="/miami-jams">sessions page</a> labels these nights as contact-adjacent for that reason.</p>
<h2>What if neither fits?</h2>
<p>Annual and one-off events, such as Camp Contact at Love Burn, are listed on the sessions page with their own caveats. If you run or teach something we have missed, the <a href="/directory">directory</a> explains how to be added; an entry needs a public page we can open.</p>
</div>
{band("Still deciding?", "Read what a jam is like before you pick a night.", [("What is a jam?", "/jams", "primary"), ("Verified sessions", "/miami-jams", "secondary")])}
{cite_block("Miami Contact Improv (2026). <em>Contact improv in Miami: your options, side by side</em>. miamicontactimprov.com. https://miamicontactimprov.com" + ROUTE)}
</div>
"""
    jsonld = schema.render(
        schema.organisation(),
        schema.website(),
        schema.webpage(ROUTE, TITLE, DESC),
        schema.breadcrumb(ROUTE, "Contact improv in Miami: your options"),
    )
    return page(TITLE, DESC, ROUTE, body, jsonld=jsonld)
