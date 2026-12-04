# JBW Tech NFC business card

Tap-to-open digital business card for Waqar Ahmed, served at `https://card.jbwtech.co`.

- `a/`, `b/`, `c/` are the three candidate designs (round 2: cobalt hub, navy checklist, forest dashboard). Root `index.html` is a temporary picker.
- `assets/` holds headshots, the QR code, the shared `card.js`, and `waqar-ahmed.vcf` (photo embedded).
- `api/lead.js` is a Vercel function that emails "exchange contact" submissions through Resend.

## Setup for the lead form
In Vercel project settings, add env vars:
- `RESEND_API_KEY` (from resend.com, sign up with the inbox you want leads in)
- `LEAD_TO` (that same inbox)

## Booking link
When you have a Calendly or Cal.com link, set the `href` on `#book` in the chosen design and remove its `hidden` attribute.
