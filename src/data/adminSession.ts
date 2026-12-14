/**
 * Admin key storage.
 *
 * "Remember this device" keeps the key in localStorage for 30 days so the PIN
 * is typed once per device, not once per tab. Otherwise the key lives in
 * sessionStorage and disappears when the tab closes. Lock clears both.
 */
const REMEMBERED_KEY = 'merqato-admin-key';
const REMEMBERED_UNTIL = 'merqato-admin-key-expires';
const SESSION_KEY = 'merqato-admin-session-key';
const REMEMBER_DAYS = 30;

export const adminRememberDays = REMEMBER_DAYS;

export function readAdminKey(): string {
  try {
    const until = Number(localStorage.getItem(REMEMBERED_UNTIL) ?? 0);
    const remembered = localStorage.getItem(REMEMBERED_KEY) ?? '';
    if (remembered && until > Date.now()) return remembered;
    if (remembered) forgetAdminKey();
    return sessionStorage.getItem(SESSION_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveAdminKey(key: string, remember: boolean): void {
  try {
    if (remember) {
      localStorage.setItem(REMEMBERED_KEY, key);
      localStorage.setItem(REMEMBERED_UNTIL, String(Date.now() + REMEMBER_DAYS * 86_400_000));
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.removeItem(REMEMBERED_KEY);
      localStorage.removeItem(REMEMBERED_UNTIL);
      sessionStorage.setItem(SESSION_KEY, key);
    }
  } catch {
    /* Storage can be unavailable in private modes; the key stays in memory. */
  }
}

export function forgetAdminKey(): void {
  try {
    localStorage.removeItem(REMEMBERED_KEY);
    localStorage.removeItem(REMEMBERED_UNTIL);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* Nothing to clear. */
  }
}
