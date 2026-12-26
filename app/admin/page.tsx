"use client";
import { useEffect, useState } from "react";
import { collection, doc, getDoc, onSnapshot, updateDoc, Timestamp } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { ADMIN_EMAIL, DAY, Store, state, useUser } from "@/lib/shared";
export default function Admin() {
  const user = useUser();
  const [ok, setOk] = useState<boolean>(), [stores, set] = useState<Store[]>([]), [filter, setFilter] = useState("all");
  const [kyc, setKyc] = useState<Record<string, string> | null>(null), [err, setErr] = useState("");
  const fail = (e: Error) => setErr(e.message);
  useEffect(() => {
    if (user === undefined) return;
    if (user?.email !== ADMIN_EMAIL || !user.emailVerified) return setOk(false);
    getDoc(doc(db, "users", user.uid)).then(d => setOk(d.data()?.isAdmin === true), fail);
  }, [user]);
  useEffect(() => { if (ok) return onSnapshot(collection(db, "stores"), s => set(s.docs.map(d => ({ ...d.data(), id: d.id }) as Store)), fail); }, [ok]);
  if (ok === undefined) return <p className="p-8">{err || "Checking access…"}</p>;
  if (!ok) return <p className="p-8">Admins only. Log in with the verified admin email.</p>;
  const change = (s: Store, data: object) => updateDoc(doc(db, "stores", s.id), data).catch(fail);
  const later = (s: Store) => Timestamp.fromMillis(Math.max(Date.now(), s.subscriptionEndDate?.toMillis() ?? 0) + 30 * DAY);
  async function inspect(s: Store) {
    try {
      const v = (await getDoc(doc(db, "vendors", s.id))).data() as Record<string, string>;
      setKyc({ ...v, image: await getDownloadURL(ref(storage, v.idPath)) });
    } catch (e) { fail(e as Error); }
  }
  const count = (x: string) => stores.filter(s => state(s) === x).length;
  return <main className="mx-auto max-w-5xl space-y-4 p-5">
    <h1 className="text-2xl font-bold">Admin</h1>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["Total vendors", stores.length], ["Active stores", count("active")], ["Pending approvals", count("pending")], ["Expired or suspended", count("expired") + count("suspended")]].map(([l, n]) => <div key={l} className="border-t-4 border-leaf bg-slate-50 p-3"><p className="text-3xl font-bold">{n}</p>{l}</div>)}</div>
    <select className="in max-w-xs" aria-label="Filter" value={filter} onChange={e => setFilter(e.target.value)}>{["all","pending","active","expired","suspended"].map(x => <option key={x}>{x}</option>)}</select>
    <p role="alert" className="text-red-700">{err}</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><tbody>
      {stores.filter(s => filter === "all" || state(s) === filter).map(s => <tr key={s.id} className="border-b">
        <td className="py-2">{s.name}<br /><span className="text-slate-500">/{s.slug}</span></td><td>{state(s)}</td>
        <td>{s.subscriptionEndDate?.toDate().toLocaleDateString("en-NG")}</td>
        <td className="space-x-1 whitespace-nowrap">
          <button className="alt" onClick={() => inspect(s)}>Inspect ID</button>
          <button className="alt" disabled={s.isApproved} onClick={() => { const end = Timestamp.fromMillis(Date.now() + 30 * DAY); change(s, { isApproved: true, subscriptionStatus: "trial", trialEndDate: end, subscriptionEndDate: end }); }}>Approve</button>
          <button className="alt" onClick={() => change(s, { isSuspended: !s.isSuspended })}>{s.isSuspended ? "Unsuspend" : "Suspend"}</button>
          <button className="alt" disabled={!s.isApproved} onClick={() => { if (confirm(`Add 30 days to ${s.name}?`)) change(s, { subscriptionEndDate: later(s), subscriptionStatus: "active" }); }}>+30 days</button>
        </td></tr>)}
    </tbody></table></div>
    {kyc && <div role="dialog" aria-modal className="fixed inset-0 overflow-auto bg-white p-6">
      <button className="alt" onClick={() => setKyc(null)}>Close</button>
      <p className="my-3">{kyc.legalName}<br />{kyc.idType}: {kyc.idNumber}<br />{kyc.email}</p>
      <img src={kyc.image} alt="Uploaded ID card" className="max-w-full" />
    </div>}
  </main>;
}
