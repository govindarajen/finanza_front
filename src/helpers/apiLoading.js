import { useSyncExternalStore } from 'react';

let pendingCount = 0;
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener());
}

export function startApiLoading() {
  pendingCount += 1;
  emit();
}

export function stopApiLoading() {
  pendingCount = Math.max(0, pendingCount - 1);
  emit();
}

export function getApiPendingCount() {
  return pendingCount;
}

export function subscribeApiLoading(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useApiLoadingCount() {
  return useSyncExternalStore(subscribeApiLoading, getApiPendingCount, () => 0);
}
