/** Opens the databases on iOS and Android (see open.web.ts for the website). */
import { importDatabaseFromAssetAsync, openDatabaseAsync } from 'expo-sqlite';

import { parseSettings, type Settings } from '../settings';
import { fromExpo } from './expo-adapter';
import type { Db } from './types';
import { loadSettingsJson, migrateUserDb, saveSetting } from './user';

/** Bump whenever assets/db/gurbani.db is rebuilt so installed apps refresh their copy. */
const CONTENT_DB_VERSION = 2;
const CONTENT_DB_NAME = 'gurbani.db';
const USER_DB_NAME = 'user.db';
const CONTENT_VERSION_KEY = 'contentDbVersion';

export interface OpenedDatabases {
  content: Db;
  user: Db;
  settings: Settings;
}

export async function openDatabases(): Promise<OpenedDatabases> {
  const user = fromExpo(await openDatabaseAsync(USER_DB_NAME));
  await migrateUserDb(user);
  const stored = await loadSettingsJson(user);

  const needsRefresh = stored[CONTENT_VERSION_KEY] !== CONTENT_DB_VERSION;
  await importDatabaseFromAssetAsync(CONTENT_DB_NAME, {
    assetId: require('../../../assets/db/gurbani.db'),
    forceOverwrite: needsRefresh,
  });
  const content = fromExpo(await openDatabaseAsync(CONTENT_DB_NAME, { useNewConnection: true }));
  if (needsRefresh) await saveSetting(user, CONTENT_VERSION_KEY, CONTENT_DB_VERSION);

  return { content, user, settings: parseSettings(stored) };
}
