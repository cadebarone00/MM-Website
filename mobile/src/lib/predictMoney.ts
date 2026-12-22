import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

/**
 * Predict's % or × switch (owner 2026-12-21): one choice for the whole app, kept on this phone until it's switched
 * back. Logging out, changing pages or opening another trip never resets it. Every open Predict page shares it, so a
 * switch on one shows everywhere at once.
 */
export type PredictMoney = "price" | "multiple";

const KEY = "predict-money";
let current: PredictMoney = "price";
let picked = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

// Read once when the app starts. A tap that came first wins over the saved choice.
void AsyncStorage.getItem(KEY).then((v) => {
  if (!picked && (v === "price" || v === "multiple") && v !== current) { current = v; tell(); }
}).catch(() => { /* not read: % */ });

export function setPredictMoney(v: PredictMoney) {
  picked = true;
  if (v === current) return;
  current = v;
  tell();
  void AsyncStorage.setItem(KEY, v).catch(() => { /* not saved: back to the old choice next time */ });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const read = () => current;

export function usePredictMoney(): [PredictMoney, (v: PredictMoney) => void] {
  return [useSyncExternalStore(subscribe, read, read), setPredictMoney];
}
