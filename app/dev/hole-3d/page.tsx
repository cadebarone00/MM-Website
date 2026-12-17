import type { Metadata } from "next";
import { Hole3dProof } from "@/components/dev/Hole3dProof";

export const metadata: Metadata = { title: "3D hole proof | Balata dev", robots: { index: false, follow: false } };

/** Throwaway proof (owner request 2026-12-17): Pebble Beach #18 in 3D from free data. See components/dev/Hole3dProof.tsx. */
export default function Hole3dProofPage() {
  return <Hole3dProof />;
}
