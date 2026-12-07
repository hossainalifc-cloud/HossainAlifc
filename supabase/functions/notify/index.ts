// Supabase Edge Function: sends owner alerts and client emails through Resend.
// Deploy:  supabase functions deploy notify --no-verify-jwt
// Secrets: supabase secrets set RESEND_API_KEY=re_xxx WEBHOOK_SECRET=long-random-string
// Settings (on/off, addresses, templates) are managed in Admin → Email Notifications.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const DEFAULTS: Record<string, { subject: string; body: string }> = {
  ownerInquiry: { subject: "New inquiry from {{name}}", body: "Name: {{name}}\nEmail: {{email}}\nService: {{service}}\nBudget: {{budget}}\n\n{{details}}" },
  ownerHire: { subject: "New hire request from {{name}}", body: "Name: {{name}}\nEmail: {{email}}\nService: {{service}}\nBudget: {{budget}}\n\n{{details}}" },
  ownerBooking: { subject: "New consultation request: {{date}} {{time}}", body: "Name: {{name}}\nEmail: {{email}}\nDate: {{date}}\nTime: {{time}} ({{timezone}})\n\n{{notes}}" },
  ownerReview: { subject: "New review submitted by {{name}}", body: "Client: {{name}}\nRating: {{rating}} / 5\n\n{{text}}" },
  clientAckInquiry: { subject: "We received your message", body: "Hi {{name}},\n\nThank you for contacting me. I will reply soon.\n\n{{site}}" },
  clientAckHire: { subject: "Your hire request was received", body: "Hi {{name}},\n\nThank you for your hire request. I will reply with next steps.\n\n{{site}}" },
  clientAckBooking: { subject: "Consultation request received", body: "Hi {{name}},\n\nI received your request for {{date}} at {{time}} ({{timezone}}). You will get another email once it is confirmed.\n\n{{site}}" },
  clientBookingConfirmed: { subject: "Your consultation is confirmed", body: "Hi {{name}},\n\nYour consultation is confirmed for {{date}} at {{time}} ({{timezone}}).\n\n{{site}}" },
};

function render(tpl: string, vars: Record<string, unknown>, html: boolean) {
  const out = tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (html ? esc(vars[k] ?? "") : String(vars[k] ?? "")));
  return html ? out.replace(/\n/g, "<br>") : out;
}

async function send(opts: { from: string; to: string; replyTo?: string; bcc?: string; subject: string; text: string; html: string }) {
  if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY secret is not set on the notify function.");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: opts.from, to: [opts.to], reply_to: opts.replyTo || undefined, bcc: opts.bcc ? [opts.bcc] : undefined, subject: opts.subject, text: opts.text, html: opts.html }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let payload: any;
  try { payload = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  // Caller must be the database webhook (shared secret) or a signed-in site administrator.
  const secretOk = WEBHOOK_SECRET && req.headers.get("x-webhook-secret") === WEBHOOK_SECRET;
  let adminOk = false;
  if (!secretOk) {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (token) {
      const { data } = await admin.auth.getUser(token);
      if (data?.user) {
        const { data: row } = await admin.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle();
        adminOk = !!row;
      }
    }
  }
  if (!secretOk && !adminOk) return json({ error: "Unauthorized" }, 401);

  const { data: settingsRow } = await admin.from("email_settings").select("settings").eq("id", "main").maybeSingle();
  const s = settingsRow?.settings ?? {};
  const tpl = (k: string) => ({ ...DEFAULTS[k], ...(s.templates?.[k] ?? {}) });
  const from = s.fromEmail || "Website <onboarding@resend.dev>";
  const siteName = s.siteName || "Website";

  try {
    // --- Test email (admin only; works even while notifications are switched off)
    if (payload.test) {
      if (!adminOk) return json({ error: "Only an administrator can send a test." }, 403);
      const to = String(payload.to || s.ownerEmail || "");
      if (!/^\S+@\S+\.\S+$/.test(to)) return json({ error: "No valid recipient email." }, 400);
      await send({ from, to, subject: `Test email from ${siteName}`, text: "Your email notifications are working.", html: "Your email notifications are working. ✅" });
      return json({ ok: true });
    }

    if (!s.enabled) return json({ skipped: "Email notifications are switched off in Admin." });
    const { type, table, record, old_record } = payload;
    if (!record) return json({ skipped: "No record." });

    // Work out which messages to send.
    type Job = { key: string; to: string; client: boolean };
    const jobs: Job[] = [];
    const owner = String(s.ownerEmail || "");
    let vars: Record<string, unknown> = { site: siteName };

    if (table === "leads" && type === "INSERT") {
      const hire = String(record.details || "").startsWith("[HIRE REQUEST]");
      vars = { ...vars, name: record.name, email: record.email, service: record.service || "—", budget: record.budget || "—", details: String(record.details || "").replace(/^\[HIRE REQUEST\]\s*/, "") };
      if (s.notifyOwner?.[hire ? "hire" : "inquiry"] && owner) jobs.push({ key: hire ? "ownerHire" : "ownerInquiry", to: owner, client: false });
      if (s.clientMail?.[hire ? "ackHire" : "ackInquiry"] && record.email) jobs.push({ key: hire ? "clientAckHire" : "clientAckInquiry", to: record.email, client: true });
    } else if (table === "bookings") {
      vars = { ...vars, name: record.name, email: record.email, date: record.booking_date, time: String(record.booking_time).slice(0, 5), timezone: record.timezone, duration: record.duration, notes: record.notes || "—" };
      if (type === "INSERT") {
        if (s.notifyOwner?.booking && owner) jobs.push({ key: "ownerBooking", to: owner, client: false });
        if (s.clientMail?.ackBooking && record.email) jobs.push({ key: "clientAckBooking", to: record.email, client: true });
      } else if (type === "UPDATE" && record.status === "confirmed" && old_record?.status !== "confirmed") {
        if (s.clientMail?.bookingConfirmed && record.email) jobs.push({ key: "clientBookingConfirmed", to: record.email, client: true });
      }
    } else if (table === "reviews" && type === "INSERT") {
      vars = { ...vars, name: record.client, project: record.project || "—", rating: record.rating, text: record.text };
      if (s.notifyOwner?.review && owner) jobs.push({ key: "ownerReview", to: owner, client: false });
    }

    const sent: string[] = [];
    for (const j of jobs) {
      const t = tpl(j.key);
      const text = render(t.body, vars, false);
      await send({
        from, to: j.to, subject: render(t.subject, vars, false), text, html: render(t.body, vars, true),
        replyTo: j.client ? (s.replyTo || owner || undefined) : String(record.email || ""),
        bcc: j.client && s.bccOwnerOnClientMail && owner && owner !== j.to ? owner : undefined,
      });
      sent.push(j.key);
    }
    return json({ ok: true, sent });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
