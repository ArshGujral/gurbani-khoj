/**
 * Room the floating tab bar takes at the bottom of a tab screen (website only; the native tab bar
 * sits below the screen, so there it is 0). Tab screens add it to their list's bottom padding so the
 * last row can scroll clear of the bar while the content still runs behind its glass.
 */
import { createContext, useContext } from 'react';

export const TabBarSpaceContext = createContext(0);

export function useTabBarSpace(): number {
  return useContext(TabBarSpaceContext);
}
