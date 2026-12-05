// counts card opens. one tiny blob per visit (append only, so no lost updates
// when two people open the card at the same time). key = day/source/page-unique
import { getStore } from "@netlify/blobs";

const SOURCES = ["nfc", "qr", "direct"];

export default async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });

  const q = new URL(req.url).searchParams;
  const source = SOURCES.includes(q.get("src")) ? q.get("src") : "direct";
  const page = q.get("page") === "health" ? "health" : "main";
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" }); // YYYY-MM-DD
  const key = `${day}/${source}/${page}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  try {
    await getStore("taps").set(key, "1");
  } catch (err) {
    console.error("could not record tap", err);
  }
  return new Response(null, { status: 204 });
};

export const config = { path: "/api/hit" };
