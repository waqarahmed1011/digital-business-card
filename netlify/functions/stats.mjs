// simple private stats page: /stats?key=YOUR_STATS_KEY
// STATS_KEY is an env var set in the netlify project settings
import { getStore } from "@netlify/blobs";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export default async (req) => {
  const key = new URL(req.url).searchParams.get("key");
  if (!process.env.STATS_KEY || key !== process.env.STATS_KEY) {
    return new Response("Not found", { status: 404 });
  }

  const { blobs } = await getStore("taps").list();

  // tally per day and source
  const days = {};
  for (const b of blobs) {
    const [day, source, rest] = b.key.split("/");
    days[day] ??= { nfc: 0, qr: 0, direct: 0, health: 0 };
    if (source in days[day]) days[day][source]++;
    if (rest && rest.startsWith("health-")) days[day].health++;
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
  const sum = (d) => d.nfc + d.qr + d.direct;
  const sorted = Object.keys(days).sort().reverse();
  const daysAgo = (d) => (new Date(today) - new Date(d)) / 86400000;
  const within = (n) => sorted.filter((d) => daysAgo(d) < n).reduce((t, d) => t + sum(days[d]), 0);

  const rows = sorted
    .map((d) => `<tr><td>${esc(d)}</td><td>${days[d].nfc}</td><td>${days[d].qr}</td><td>${days[d].direct}</td><td>${days[d].health}</td><td><b>${sum(days[d])}</b></td></tr>`)
    .join("");

  // every exchange form lead (backup copy saved by /api/lead), newest first
  const leadStore = getStore("leads");
  const { blobs: leadKeys } = await leadStore.list();
  const newest = leadKeys.map((b) => b.key).sort().reverse().slice(0, 100);
  const leads = (await Promise.all(newest.map((k) => leadStore.get(k, { type: "json" }).catch(() => null)))).filter(Boolean);
  const when = (iso) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const leadRows = leads
    .map((l) => `<div class="lead"><div class="top"><b>${esc(l.name)}</b><span>${esc(when(l.at))}${l.form === "exchange-health" ? " · health" : ""}</span></div>`
      + (l.phone ? `<a href="tel:${esc(l.phone.replace(/[^0-9+]/g, ""))}">${esc(l.phone)}</a>` : "")
      + (l.email ? `<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>` : "")
      + (l.practice ? `<p>${esc(l.practice)}</p>` : "")
      + (l.message ? `<p>${esc(l.message)}</p>` : "")
      + `</div>`)
    .join("");

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Card stats</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:520px;margin:0 auto;padding:20px 16px;color:#121826;background:#eff1f4}
h1{font-size:22px;margin:0 0 12px}.k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.k div{background:#fff;border-radius:12px;padding:12px}.k b{display:block;font-size:24px}.k span{color:#5e6673;font-size:13px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}th,td{padding:8px 10px;text-align:right;border-bottom:1px solid #eee}
th:first-child,td:first-child{text-align:left}th{font-size:12px;color:#5e6673}
h2{font-size:18px;margin:24px 0 10px}.lead{background:#fff;border-radius:12px;padding:12px 14px;margin-bottom:8px}
.lead .top{display:flex;justify-content:space-between;gap:10px}.lead .top span{color:#5e6673;font-size:13px}
.lead a{display:block;color:#1b3566;text-decoration:none;margin-top:4px}.lead p{margin:6px 0 0;color:#3d4450}</style></head><body>
<h2 style="margin-top:0">Leads (${leads.length})</h2>
${leadRows || '<div class="lead">No leads yet</div>'}
<h1 style="margin-top:28px">Card opens</h1>
<div class="k"><div><b>${within(1)}</b><span>Today</span></div><div><b>${within(7)}</b><span>Last 7 days</span></div><div><b>${blobs.length}</b><span>All time</span></div></div>
<table><thead><tr><th>Day</th><th>NFC tap</th><th>QR scan</th><th>Link</th><th>Health page</th><th>Total</th></tr></thead><tbody>${rows || '<tr><td colspan="6">No opens yet</td></tr>'}</tbody></table>
</body></html>`;

  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
};

export const config = { path: "/stats" };
