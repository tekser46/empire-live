/** Server state lives outside React; 3D code reads it per frame, the HUD subscribes. */
import type { Fx, Snapshot } from '@empire/shared';
import { useSyncExternalStore } from 'react';
import { io } from 'socket.io-client';

export const live = { snapshot: null as Snapshot | null, clockOffset: 0 };

type GiftFx = Extract<Fx, { kind: 'gift' }>;
let spotlight: GiftFx | null = null;

const listeners = new Set<() => void>();
const fxListeners = new Set<(fx: Fx) => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const socket = io();
socket.on('snapshot', (snapshot: Snapshot) => {
  live.snapshot = snapshot;
  live.clockOffset = snapshot.serverTime - Date.now();
  notify();
});
socket.on('fx', (fx: Fx) => fxListeners.forEach((l) => l(fx)));

export const serverNow = () => Date.now() + live.clockOffset;

export function onFx(listener: (fx: Fx) => void): () => void {
  fxListeners.add(listener);
  return () => void fxListeners.delete(listener);
}

/** `select` must return a primitive or a reference taken from the snapshot. */
export function useSnapshot<T>(select: (s: Snapshot | null) => T): T {
  return useSyncExternalStore(subscribe, () => select(live.snapshot));
}

/** The gift currently being animated, so the banner and the 3D effect stay in step. */
export function setSpotlight(gift: GiftFx | null): void {
  spotlight = gift;
  notify();
}

export function useSpotlight(): GiftFx | null {
  return useSyncExternalStore(subscribe, () => spotlight);
}
