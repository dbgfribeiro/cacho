import { useEffect, useState } from 'react';
import { timeNow } from '../data/dates';

/** The time as "13:05". Changes while the screen is open, and as soon as the app comes back. */
export function useNow() {
  const [now, setNow] = useState(timeNow);
  useEffect(() => {
    const update = () => {
      setNow(timeNow());
    };
    const timer = setInterval(update, 5000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return now;
}
