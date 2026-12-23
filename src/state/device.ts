/** Choices that stay on this phone, so they also work before signing in. */
type Choice = 'language' | 'theme' | 'reminderTip';

export function readChoice(choice: Choice) {
  try {
    return localStorage.getItem(choice);
  } catch {
    return null; // Storage can be blocked. The app then uses the phone's settings.
  }
}

export function saveChoice(choice: Choice, value: string) {
  try {
    localStorage.setItem(choice, value);
  } catch {
    // The choice lasts until the app closes.
  }
}
