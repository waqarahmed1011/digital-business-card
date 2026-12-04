// Vercel serverless function: receives the "exchange contact" form and emails it to Waqar.
// Uses Resend's free tier. Needs two env vars in Vercel:
//   RESEND_API_KEY  - from resend.com (sign up with the same email you want leads sent to)
//   LEAD_TO         - where leads go, e.g. your gmail
// Until you verify jbwtech.co in Resend, the sender has to be onboarding@resend.dev,
// and Resend only lets that sender email the address you signed up with. That's fine here.

const clean = (v, max) => String(v || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST only' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  if (body.company_site) return res.status(200).json({ ok: true }); // honeypot

  const name = clean(body.name, 100);
  const phone = clean(body.phone, 40);
  const email = clean(body.email, 120);
  const message = String(body.message || '').trim().slice(0, 1000);
  const source = clean(body.source, 10);

  if (!name || (!phone && !email)) {
    return res.status(400).json({ error: 'Name and a phone or email are required' });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'That email looks off' });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_TO;
  if (!key || !to) {
    console.error('lead form: RESEND_API_KEY or LEAD_TO not set');
    return res.status(500).json({ error: 'Form not configured yet' });
  }

  const lines = [
    ['Name', name],
    ['Phone', phone || '-'],
    ['Email', email || '-'],
    ['Message', message || '-'],
    ['Card design', source || '-'],
    ['When', new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })],
  ];
  const html = '<h2>New contact from your card</h2><table cellpadding="6">' +
    lines.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('') +
    '</table>';

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.LEAD_FROM || 'Card Leads <onboarding@resend.dev>',
        to: [to],
        reply_to: email || undefined,
        subject: `New card contact: ${name}`,
        html,
        text: lines.map(([k, v]) => `${k}: ${v}`).join('\n'),
      }),
    });
    if (!r.ok) {
      console.error('resend failed', r.status, await r.text());
      return res.status(502).json({ error: 'Could not send' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('resend error', err);
    return res.status(502).json({ error: 'Could not send' });
  }
};
