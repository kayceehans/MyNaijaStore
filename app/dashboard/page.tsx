"use client";
import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { Copy, LogOut } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import Paywall from "@/components/Paywall";
import { DAY, Product, Store, naira, publicUpload, state, useUser } from "@/lib/shared";
export default function Dashboard() {
  const user = useUser();
  const [store, setStore] = useState<Store | null | undefined>(undefined);
  const [items, setItems] = useState<Product[]>([]), [edit, setEdit] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!user) return;
    const fail = (e: Error) => setErr(e.message);
    const a = onSnapshot(doc(db, "stores", user.uid), s => setStore(s.exists() ? ({ ...s.data(), id: s.id } as Store) : null), fail);
    const b = onSnapshot(query(collection(db, "products"), where("ownerId", "==", user.uid)), s => setItems(s.docs.map(d => ({ ...d.data(), id: d.id }) as Product)), fail);
    return () => { a(); b(); };
  }, [user]);
  if (user === null) return <p className="p-8"><a href="/login">Log in to continue</a></p>;
  if (!user || store === undefined) return <p className="p-8">{err || "Loading…"}</p>;
  if (!store) return <p className="p-8"><a href="/onboarding">Finish setting up your store</a></p>;
  const s = state(store);
  if (s === "expired") return <Paywall user={user} store={store} />;
  if (s === "suspended") return <p className="p-8 text-xl">Your store is suspended. Contact the administrator.</p>;
  const url = `${location.origin}/store/${store.slug}`;
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setErr(""); try { await f(); } catch (e) { setErr((e as Error).message); } setBusy(false); };
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form);
    run(async () => {
      const files = (f.getAll("images") as File[]).filter(x => x.size).slice(0, 5);
      const images = files.length ? await Promise.all(files.map(x => publicUpload(user!.uid, x))) : edit?.images ?? [];
      const data = { ownerId: user!.uid, name: String(f.get("name")), price: Number(f.get("price")), category: String(f.get("category")), description: String(f.get("description")), inStock: f.has("inStock"), images };
      await (edit ? updateDoc(doc(db, "products", edit.id), data) : addDoc(collection(db, "products"), data));
      setEdit(null); form.reset();
    });
  }
  return <main className="mx-auto max-w-3xl space-y-6 p-5">
    <header className="flex justify-between"><h1 className="text-2xl font-bold">{store.name}</h1><button className="alt" onClick={() => signOut(auth)} aria-label="Log out"><LogOut size={16} /></button></header>
    {s === "pending" ? <p className="rounded-md bg-sun p-3 font-semibold">Pending Admin Verification</p> : <>
      <p>{store.subscriptionStatus === "trial" ? "Free trial" : "Subscription"}: <b>{Math.ceil((store.subscriptionEndDate!.toMillis() - Date.now()) / DAY)} days left</b></p>
      <button className="alt" onClick={() => navigator.clipboard.writeText(url)}><Copy size={14} className="mr-1 inline" />Copy store link</button>
      <form key={edit?.id ?? "new"} onSubmit={save} className="space-y-2">
        <h2 className="font-semibold">{edit ? "Edit product" : "Add product"}</h2>
        <input className="in" name="name" placeholder="Name" required defaultValue={edit?.name} />
        <input className="in" name="price" type="number" min="1" placeholder="Price (₦)" required defaultValue={edit?.price} />
        <input className="in" name="category" placeholder="Category" required defaultValue={edit?.category} />
        <textarea className="in" name="description" placeholder="Description" defaultValue={edit?.description} />
        <input className="in" name="images" type="file" accept="image/*" multiple />
        <label className="block"><input type="checkbox" name="inStock" defaultChecked={edit?.inStock ?? true} /> In stock</label>
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
        {edit && <button type="button" className="alt ml-2" onClick={() => setEdit(null)}>Cancel</button>}
      </form>
      {!items.length && <p>No products yet. Add your first one above.</p>}
      {items.map(p => <div key={p.id} className="flex items-center gap-2 border-b py-2">
        <span className="flex-1">{p.name} ({naira(p.price)}){!p.inStock && ", out of stock"}</span>
        <button className="alt" onClick={() => setEdit(p)}>Edit</button>
        <button className="alt" onClick={() => { if (confirm(`Delete ${p.name}?`)) run(() => deleteDoc(doc(db, "products", p.id))); }}>Delete</button>
      </div>)}
    </>}
    <p role="alert" className="text-red-700">{err}</p>
  </main>;
}
