"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { doc, getDoc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useUser, upload, publicUpload } from "@/lib/shared";
const fields = [["name","Store name"],["slug","Store link name (e.g. ada-fashion)"],["description","Business description"],["phone","WhatsApp number (+234…)"],["bankName","Bank name"],["accountNumber","Account number (10 digits)"],["accountName","Account name"],["legalName","Full legal name"],["idNumber","ID number"]];
export default function Onboarding() {
  const user = useUser(), router = useRouter();
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  if (user === null) return <p className="p-8"><a href="/login">Log in to continue</a></p>;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!user) return; setBusy(true); setErr("");
    try {
      const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k)).trim();
      const slug = v("slug").toLowerCase();
      if (!/^[a-z0-9-]{3,40}$/.test(slug)) throw new Error("Link name: 3–40 letters, numbers or hyphens.");
      if (!/^\+\d{10,15}$/.test(v("phone"))) throw new Error("Enter the phone number like +2348012345678.");
      if (!/^\d{10}$/.test(v("accountNumber"))) throw new Error("Account number must be 10 digits.");
      if ((await getDoc(doc(db, "slugs", slug))).exists()) throw new Error("That link name is taken.");
      const idPath = `ids/${user.uid}/id-card`;
      await upload(idPath, f.get("idImage") as File);
      const logoUrl = await publicUpload(user.uid, f.get("logo") as File);
      const b = writeBatch(db);
      b.set(doc(db, "slugs", slug), { uid: user.uid });
      b.set(doc(db, "stores", user.uid), { slug, name: v("name"), description: v("description"), logoUrl, phone: v("phone"),
        bankName: v("bankName"), accountNumber: v("accountNumber"), accountName: v("accountName"),
        isApproved: false, isSuspended: false, subscriptionStatus: "pending", trialEndDate: null, subscriptionEndDate: null });
      b.set(doc(db, "vendors", user.uid), { email: user.email, legalName: v("legalName"), idType: v("idType"), idNumber: v("idNumber"), idPath, createdAt: serverTimestamp() });
      await b.commit();
      router.push("/dashboard");
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  return <form onSubmit={submit} className="mx-auto max-w-lg space-y-3 p-5">
    <h1 className="text-2xl font-bold">Set up your store</h1>
    {fields.map(([k, label]) => <label key={k} className="block text-sm">{label}<input name={k} className="in" required maxLength={300} /></label>)}
    <label className="block text-sm">ID type<select name="idType" className="in">{["NIN","Voter's Card","Driver's License","International Passport"].map(x => <option key={x}>{x}</option>)}</select></label>
    <label className="block text-sm">Store logo<input name="logo" type="file" accept="image/*" required className="in" /></label>
    <label className="block text-sm">Photo of your ID card<input name="idImage" type="file" accept="image/*" required className="in" /></label>
    <p role="alert" className="text-red-700">{err}</p>
    <button className="btn w-full" disabled={busy || !user}>{busy ? "Submitting…" : "Submit for verification"}</button>
  </form>;
}
