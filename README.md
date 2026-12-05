# JBW Tech NFC business card

Tap-to-open digital business card for Waqar Ahmed. Hosted on Netlify (project `jbwtech-card`), meant to live at `https://card.jbwtech.co`.

## Layout
- `public/index.html` is the card (navy design, animated workflow banner).
- `public/assets/` holds the headshot, the QR code, `card.js` (copy, share, sheets, form, tap ping) and `waqar-ahmed.vcf` (photo embedded).
- `netlify/functions/hit.mjs` records one blob per card open in the `taps` store, tagged `nfc`, `qr` or `direct`.
- `netlify/functions/stats.mjs` serves a private stats page at `/stats?key=STATS_KEY`.

## URLs to write
- NFC tag: `https://card.jbwtech.co/?t=nfc`
- QR code (already baked into `qr.svg`): `https://jbwtech-card.netlify.app/?t=qr` (switch to card.jbwtech.co once DNS is live)

## Exchange form
Netlify Forms (form name `exchange`). Submissions live under Forms in the Netlify dashboard (CSV export there). Email alerts are set in Forms > Form notifications.

## Booking link
When you have a Calendly or Cal.com link, set the `href` on `#book` and remove its `hidden` attribute.

## Healthcare version (/health)
`public/health/index.html` is the conference version: healthcare banner, clinic services, "BAA available" line, its own vCard (`waqar-ahmed-health.vcf`), QR (`qr-health.svg`, opens `jbwtech-card.netlify.app/health?t=qr`) and its own form (`exchange-health`) so those leads stay separate.
- NFC tag for an event: `https://card.jbwtech.co/health?t=nfc`
