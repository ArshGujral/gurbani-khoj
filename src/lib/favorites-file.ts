/** Saving favorites to a file the user can share, and reading one back. */
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { Db } from './db/types';
import { exportFavorites, importFavorites } from './db/user';

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export async function shareFavoritesBackup(user: Db): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device');
  const backup = await exportFavorites(user);
  const file = new File(Paths.cache, `gurbani-khoj-favorites-${new Date().toISOString().slice(0, 10)}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(backup, null, 2));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save favorites backup' });
}

/** Returns the number imported, or null when the user cancelled the picker. */
export async function pickAndImportFavorites(user: Db): Promise<number | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset.size !== undefined && asset.size > MAX_BACKUP_BYTES) throw new Error('That file is too large to be a favorites backup');
  const text = await new File(asset.uri).text();
  return importFavorites(user, text);
}
