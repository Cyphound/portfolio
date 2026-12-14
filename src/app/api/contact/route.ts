/**
 * Contact form endpoint. Sends the message through Resend (https://resend.com)
 * so the destination email never appears in the page.
 *
 * Required env vars (set them in Vercel > Settings > Environment Variables):
 *   RESEND_API_KEY     API key from Resend
 *   CONTACT_TO_EMAIL   where messages should arrive
 * Optional:
 *   CONTACT_FROM_EMAIL sender on a verified domain (defaults to Resend's test sender)
 */

const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().slice(0, 200);
  const email = String(body.email ?? "").trim().slice(0, 200);
  const message = String(body.message ?? "").trim().slice(0, 3000);

  // bots fill the hidden field; pretend it worked
  if (body.company) return Response.json({ ok: true });

  if (!name || !/^\S+@\S+\.\S+$/.test(email) || message.length < 5) {
    return Response.json({ ok: false, error: "invalid" }, { status: 422 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return Response.json({ ok: false, error: "rate" }, { status: 429 });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return Response.json({ ok: false, error: "not-configured" }, { status: 503 });

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL ?? "Portafolio <onboarding@resend.dev>",
      to: [to],
      reply_to: email,
      subject: `Portafolio: mensaje de ${name}`,
      html: `<p><b>${esc(name)}</b> &lt;${esc(email)}&gt;</p><p>${esc(message).replace(/\n/g, "<br>")}</p>`,
      text: `${name} <${email}>\n\n${message}`,
    }),
  });

  if (!res.ok) return Response.json({ ok: false, error: "send" }, { status: 502 });
  return Response.json({ ok: true });
}
