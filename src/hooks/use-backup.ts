/** Backup Data / Restore Data actions (saved shabads, compiled banis, Sehaj Paaths and settings). */
import { notify } from '@/lib/dialogs';
import { pickAndImportFavorites, shareFavoritesBackup } from '@/lib/favorites-file';
import { useAppData } from '@/providers/app-data';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong';
}

export function useBackup(onRestored?: () => void): { backup: () => void; restore: () => void } {
  const { user, reloadSettings } = useAppData();
  const backup = () => {
    shareFavoritesBackup(user).catch((e: unknown) => notify('Could not back up', errorMessage(e)));
  };
  const restore = () => {
    pickAndImportFavorites(user).then(
      (count) => {
        if (count === null) return;
        notify('Restored', `${count} saved shabads restored, with your compiled banis, Sehaj Paaths and settings.`);
        reloadSettings().catch(() => {
          // the restored settings apply on the next launch
        });
        onRestored?.();
      },
      (e: unknown) => notify('Could not restore', errorMessage(e)),
    );
  };
  return { backup, restore };
}
