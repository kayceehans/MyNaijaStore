"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { BadgeCheck, MessageCircle } from "lucide-react";
import { db } from "@/lib/firebase";
import { Product, Store, naira, state } from "@/lib/shared";
export default function Storefront() {
  const { storeSlug } = useParams<{ storeSlug: string }>();
  const [data, set] = useState<{ store: Store; items: Product[] } | null | undefined>(undefined);
  useEffect(() => { (async () => {
    try {
      const slug = await getDoc(doc(db, "slugs", storeSlug));
      const snap = await getDoc(doc(db, "stores", slug.data()!.uid));
      const store = { ...snap.data(), id: snap.id } as Store;
      if (state(store) !== "active") return set(null);
      const q = await getDocs(query(collection(db, "products"), where("ownerId", "==", snap.id)));
      set({ store, items: q.docs.map(d => ({ ...d.data(), id: d.id }) as Product) });
    } catch { set(null); }
  })(); }, [storeSlug]);
  if (data === undefined) return <p className="p-8">Loading…</p>;
  if (!data) return <p className="p-16 text-center text-xl">Store Temporarily Unavailable</p>;
  const { store: s, items } = data;
  return <main className="mx-auto max-w-4xl p-4">
    <header className="flex items-center gap-3"><img src={s.logoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
      <div><h1 className="flex items-center gap-1 text-2xl font-bold">{s.name}<BadgeCheck className="text-leaf" aria-label="Verified" /></h1><p>{s.description}</p></div></header>
    <p className="my-4 rounded-md border-l-4 border-sun bg-slate-50 p-3">Pay by transfer: <b>{s.bankName}, {s.accountNumber}</b>, {s.accountName}</p>
    {!items.length && <p>No products yet.</p>}
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{items.map(p => <article key={p.id} className="flex flex-col gap-1">
      <div className="flex snap-x overflow-x-auto">{p.images.map(u => <img key={u} src={u} alt={p.name} className="aspect-square w-full shrink-0 snap-start rounded-md object-cover" />)}</div>
      <h2 className="font-semibold">{p.name}</h2><p className="text-lg font-bold text-leaf">{naira(p.price)}</p>
      <p className="text-xs text-slate-500">{p.category}</p><p className="flex-1 text-sm">{p.description}</p>
      {p.inStock ? <a className="btn text-sm" target="_blank" rel="noreferrer" href={`https://wa.me/${s.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello ${s.name}, I want to order ${p.name} (${naira(p.price)}).`)}`}><MessageCircle size={16} />Order on WhatsApp</a> : <p className="text-sm">Out of stock</p>}
    </article>)}</div>
  </main>;
}
