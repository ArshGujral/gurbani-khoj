/** Simple dialogs that work the same on phones and on the website (see dialogs.web.ts). */
import { Alert } from 'react-native';

/** Shows a message with an OK button. */
export function notify(title: string, message?: string): void {
  Alert.alert(title, message);
}

/** Asks before a destructive action; resolves true when the user confirms. */
export function confirmAction(title: string, message: string, actionLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: actionLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

/** Asks for a line of text; resolves null when cancelled. */
export function askText(title: string, message: string, initial = ''): Promise<string | null> {
  return new Promise((resolve) => {
    Alert.prompt(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      { text: 'OK', onPress: (value?: string) => resolve(value ?? '') },
    ], 'plain-text', initial);
  });
}
