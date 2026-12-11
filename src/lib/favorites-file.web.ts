/**
 * Website version of the backup: hands the file to the phone's share sheet where it can (so on an
 * iPhone it can go to Files or iCloud Drive), otherwise downloads it; and reads one picked by the user.
 */
import * as DocumentPicker from 'expo-document-picker';

import type { Db } from './db/types';
import { exportFavorites, importFavorites } from './db/user';

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export async function shareFavoritesBackup(user: Db): Promise<void> {
  const backup = await exportFavorites(user);
  const name = `gurbani-khoj-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Gurbani Khoj backup' });
      return;
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') return; // the user closed the sheet
      // sharing failed: fall back to a download below
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Returns the number imported, or null when the user cancelled the picker. */
export async function pickAndImportFavorites(user: Db): Promise<number | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'] });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset.size !== undefined && asset.size > MAX_BACKUP_BYTES) throw new Error('That file is too large to be a favorites backup');
  const text = asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text();
  return importFavorites(user, text);
}
