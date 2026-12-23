import { toDay } from '../data/dates';
import { isPhoneFromApple } from './reminders';

/** Gives the person a file with their data. On the iPhone it opens the share menu, because Home Screen apps cannot download. */
export async function downloadData(data: object) {
  const file = new File([JSON.stringify(data, null, 2)], `cacho-${toDay(new Date())}.json`, { type: 'application/json' });
  if (isPhoneFromApple() && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return; // Closed by the person.
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Safari still reads it after the tap.
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 60_000);
}
