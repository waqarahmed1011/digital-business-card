// backup copy of every exchange form submission. netlify forms runs a spam filter
// that can silently drop a real lead, so the card also posts here and we keep our own copy.
// leads show up on the private /stats page
import { getStore } from "@netlify/blobs";

export default async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });

  let p;
  try {
    p = new URLSearchParams(await req.text());
  } catch (err) {
    return new Response(null, { status: 400 });
  }

  // honeypot filled in = a bot, pretend it worked
  if (p.get("company_site")) return new Response(null, { status: 204 });

  const clip = (k, n) => (p.get(k) || "").trim().slice(0, n);
  const lead = {
    name: clip("name", 100),
    phone: clip("phone", 40),
    email: clip("email", 120),
    practice: clip("practice", 120),
    message: clip("message", 500),
    form: clip("form-name", 40),
    at: new Date().toISOString(),
  };
  if (!lead.name || (!lead.phone && !lead.email)) return new Response(null, { status: 400 });

  try {
    await getStore("leads").setJSON(`${lead.at}-${Math.random().toString(36).slice(2, 8)}`, lead);
  } catch (err) {
    console.error("could not save lead", err);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 204 });
};

export const config = { path: "/api/lead" };
