/** Website version of the favorites backup: downloads a file, and reads one picked by the user. */
import * as DocumentPicker from 'expo-document-picker';

import type { Db } from './db/types';
import { exportFavorites, importFavorites } from './db/user';

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export async function shareFavoritesBackup(user: Db): Promise<void> {
  const backup = await exportFavorites(user);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `gurbani-khoj-favorites-${new Date().toISOString().slice(0, 10)}.json`;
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
