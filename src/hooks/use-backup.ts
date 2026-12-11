/** Backup Data / Restore Data actions (saved shabads, compiled banis and Sehaj Paaths). */
import { notify } from '@/lib/dialogs';
import { pickAndImportFavorites, shareFavoritesBackup } from '@/lib/favorites-file';
import { useAppData } from '@/providers/app-data';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong';
}

export function useBackup(onRestored?: () => void): { backup: () => void; restore: () => void } {
  const { user } = useAppData();
  const backup = () => {
    shareFavoritesBackup(user).catch((e: unknown) => notify('Could not back up', errorMessage(e)));
  };
  const restore = () => {
    pickAndImportFavorites(user).then(
      (count) => {
        if (count === null) return;
        notify('Restored', `${count} saved shabads restored, with your compiled banis and Sehaj Paaths.`);
        onRestored?.();
      },
      (e: unknown) => notify('Could not restore', errorMessage(e)),
    );
  };
  return { backup, restore };
}
