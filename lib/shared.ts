"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import type { Timestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, storage } from "./firebase";

export const ADMIN_EMAIL = "kazeem.hassan@outlook.com";
export const PRICE = Number(process.env.NEXT_PUBLIC_MONTHLY_PRICE || 5000);
export const DAY = 864e5;
export const naira = (n: number) => "₦" + n.toLocaleString("en-NG");
export interface Store {
  id: string; slug: string; name: string; description: string; logoUrl: string; phone: string;
  bankName: string; accountNumber: string; accountName: string;
  isApproved: boolean; isSuspended: boolean; subscriptionStatus: "pending" | "trial" | "active";
  trialEndDate: Timestamp | null; subscriptionEndDate: Timestamp | null;
}
export interface Product { id: string; ownerId: string; name: string; price: number; category: string; description: string; inStock: boolean; images: string[] }
export const state = (s: Store) =>
  s.isSuspended ? "suspended" : !s.isApproved ? "pending"
  : (s.subscriptionEndDate?.toMillis() ?? 0) < Date.now() ? "expired" : "active";
export function useUser() {
  const [user, set] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, set), []);
  return user;
}
export async function upload(path: string, file: File) {
  if (!file.type.startsWith("image/") || file.size > 5e6) throw new Error("Use an image under 5 MB.");
  return uploadBytes(ref(storage, path), file);
}
export const publicUpload = async (uid: string, file: File) =>
  getDownloadURL((await upload(`public/${uid}/${crypto.randomUUID()}`, file)).ref);
