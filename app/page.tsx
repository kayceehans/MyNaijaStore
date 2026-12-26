import Link from "next/link";
export default function Home() {
  return <main className="mx-auto max-w-xl px-5 py-24">
    <h1 className="text-4xl font-bold text-leaf">MyNaijaStore</h1>
    <p className="my-6 text-lg">Open your online shop, share one link, and take orders on WhatsApp. Your first 30 days are free.</p>
    <Link className="btn" href="/login">Open your store</Link>
  </main>;
}
