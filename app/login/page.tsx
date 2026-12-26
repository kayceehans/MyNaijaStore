"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { ADMIN_EMAIL } from "@/lib/shared";
export default function Login() {
  const router = useRouter();
  const [isNew, setNew] = useState(false), [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const { user } = await (isNew ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email, pw);
      if (isNew) await sendEmailVerification(user);
      router.push(user.email === ADMIN_EMAIL ? "/admin" : isNew ? "/onboarding" : "/dashboard");
    } catch (x) { setMsg((x as Error).message); setBusy(false); }
  }
  return <form onSubmit={go} className="mx-auto max-w-sm space-y-3 p-5 pt-20">
    <h1 className="text-2xl font-bold">{isNew ? "Create vendor account" : "Log in"}</h1>
    <input className="in" type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
    <input className="in" type="password" required minLength={6} placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} />
    <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : isNew ? "Create account" : "Log in"}</button>
    <p role="status" className="text-sm text-red-700">{msg}</p>
    <button type="button" className="alt" onClick={() => setNew(!isNew)}>{isNew ? "I have an account" : "New vendor? Register"}</button>{" "}
    <button type="button" className="alt" onClick={() => sendPasswordResetEmail(auth, email).then(() => setMsg("Reset email sent."), x => setMsg(x.message))}>Reset password</button>
  </form>;
}
