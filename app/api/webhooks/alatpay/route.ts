import crypto from "crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.ALATPAY_WEBHOOK_SECRET;
  if (!secret) return new Response("Not configured", { status: 500 });
  const raw = await req.text();
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(raw).digest("base64"));
  const got = Buffer.from(req.headers.get("x-signature") ?? "");
  if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) return new Response("Bad signature", { status: 401 });

  // Payload shape is assumed. Check it against a real sandbox webhook.
  let d: any, meta: any;
  try {
    const body = JSON.parse(raw);
    d = body.Value?.Data ?? body.data ?? body;
    meta = d.Customer?.Metadata ?? d.customer?.metadata ?? d.metadata;
    if (typeof meta === "string") meta = JSON.parse(meta);
  } catch { return new Response("Bad payload", { status: 400 }); }
  const id = String(d.Id ?? d.id ?? ""), vendorId = meta?.vendorId;
  const amount = Number(d.Amount ?? d.amount), status = String(d.Status ?? d.status).toLowerCase();
  const currency = d.Currency ?? d.currency;
  const price = Number(process.env.NEXT_PUBLIC_MONTHLY_PRICE || 5000);
  if (!id || !vendorId || currency !== "NGN" || !(amount >= price) || !["completed", "successful", "success"].includes(status)) {
    console.warn("ALATPay webhook ignored", { id, vendorId, amount, currency, status });
    return Response.json({ ignored: true });
  }

  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY!)) });
  const db = getFirestore();
  const store = db.doc(`stores/${vendorId}`), payment = db.doc(`payments/${encodeURIComponent(id)}`);
  await db.runTransaction(async t => {
    const [s, p] = await Promise.all([t.get(store), t.get(payment)]);
    if (p.exists || !s.exists) return; // already processed, or unknown vendor
    const from = Math.max(Date.now(), s.data()!.subscriptionEndDate?.toMillis() ?? 0);
    t.update(store, { subscriptionStatus: "active", subscriptionEndDate: Timestamp.fromMillis(from + 30 * 864e5) });
    t.set(payment, { vendorId, amount, currency, createdAt: Timestamp.now() });
  });
  return Response.json({ received: true });
}
