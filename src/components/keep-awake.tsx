import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useId } from 'react';

/**
 * Keeps the screen on while mounted. Failures are ignored: some browsers refuse the wake lock,
 * and leaving a screen before the lock is granted must not raise an error.
 */
export function KeepAwake() {
  const tag = useId();
  useEffect(() => {
    activateKeepAwakeAsync(tag).catch(() => undefined);
    return () => {
      deactivateKeepAwake(tag).catch(() => undefined);
    };
  }, [tag]);
  return null;
}
