/** Browser versions of the dialogs: React Native's Alert does nothing on the web. */

export function notify(title: string, message?: string): void {
  window.alert(message ? `${title}\n\n${message}` : title);
}

export function confirmAction(title: string, message: string, _actionLabel: string): Promise<boolean> {
  return Promise.resolve(window.confirm(`${title}\n\n${message}`));
}

export function askText(title: string, message: string, initial = ''): Promise<string | null> {
  return Promise.resolve(window.prompt(`${title}\n\n${message}`, initial));
}
