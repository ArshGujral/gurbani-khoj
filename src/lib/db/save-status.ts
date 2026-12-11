/**
 * Whether the user's data (favorites, settings, history) is being saved safely on this device.
 * The website reports here when the browser refuses a save, and whether it agreed to keep the
 * site's storage from being cleared; the phone app keeps its data in its own files, so it is 'kept'.
 */
import { Platform } from 'react-native';

export type StorageProtection = 'kept' | 'may-be-cleared' | 'unknown';

export interface SaveStatus {
  failed: boolean;
  protection: StorageProtection;
}

type Listener = (status: SaveStatus) => void;

let status: SaveStatus = { failed: false, protection: Platform.OS === 'web' ? 'unknown' : 'kept' };
const listeners = new Set<Listener>();

function publish(next: SaveStatus): void {
  if (next.failed === status.failed && next.protection === status.protection) return;
  status = next;
  listeners.forEach((listener) => listener(status));
}

export function reportSaveFailure(failed: boolean): void {
  publish({ ...status, failed });
}

export function reportProtection(protection: StorageProtection): void {
  publish({ ...status, protection });
}

export function getSaveStatus(): SaveStatus {
  return status;
}

/** Calls the listener whenever the status changes; returns the unsubscribe. */
export function onSaveStatus(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
