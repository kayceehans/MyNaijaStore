"use client";
import Script from "next/script";
import { useState } from "react";
import type { User } from "firebase/auth";
import { PRICE, naira, Store } from "@/lib/shared";
declare global { interface Window { Alatpay?: { setup(o: Record<string, unknown>): { show(): void } } } }
export default function Paywall({ user, store }: { user: User; store: Store }) {
  const [ready, setReady] = useState(false), [note, setNote] = useState("");
  function pay() {
    const [firstName, ...rest] = store.accountName.split(" ");
    window.Alatpay?.setup({
      apiKey: process.env.NEXT_PUBLIC_ALATPAY_PUBLIC_KEY, businessId: process.env.NEXT_PUBLIC_ALATPAY_BUSINESS_ID,
      email: user.email, firstName, lastName: rest.join(" ") || firstName, phone: store.phone,
      currency: "NGN", amount: PRICE, metadata: { vendorId: user.uid },
      onTransaction: () => setNote("Payment received. Waiting for confirmation; this screen unlocks by itself."),
      onClose: () => {},
    }).show();
  }
  return <div className="fixed inset-0 z-50 grid place-content-center gap-4 bg-white p-6 text-center">
    <Script src={process.env.NEXT_PUBLIC_ALATPAY_SDK_URL || "https://web.alatpay.ng/js/alatpay.js"} onReady={() => setReady(true)} onError={() => setNote("Checkout failed to load. Refresh to retry.")} />
    <h1 className="text-2xl font-bold">Subscription Expired: Please pay to continue using your portal</h1>
    <button className="btn" disabled={!ready} onClick={pay}>Pay {naira(PRICE)} with ALATPay</button>
    <p role="status">{note}</p>
  </div>;
}
