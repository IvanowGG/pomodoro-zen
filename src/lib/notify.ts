/** Ask for notification permission once (only when the browser supports it and the user hasn't decided). */
export async function requestPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/** Show a system notification; prefers the service worker so it also works on Android. */
export function notify(title: string, body: string): void {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const opts: NotificationOptions = { body, icon: `${import.meta.env.BASE_URL}icon-192.png`, tag: 'pomodoro-zen' };
  const fallback = () => {
    new Notification(title, opts);
  };
  if (!navigator.serviceWorker) return fallback();
  navigator.serviceWorker.getRegistration().then((reg) => (reg ? reg.showNotification(title, opts) : fallback()), fallback);
}
