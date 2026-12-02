import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Today's date as a string that changes at local midnight and whenever the app comes
 * back to the foreground. Screens key their "what's active" calculations on it, so a
 * tab left open overnight (or an app reopened days later) doesn't keep showing
 * yesterday's windows.
 */
export function useDayKey(): string {
  const [key, setKey] = useState(() => new Date().toDateString());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => setKey(new Date().toDateString());
    const arm = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 1, 0);
      timer = setTimeout(() => {
        sync();
        arm();
      }, midnight.getTime() - now.getTime());
    };
    arm();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);

  return key;
}

/**
 * The current time, refreshed on the minute and on returning to the foreground — for
 * countdowns ("in 2 h 10 min") and the live sky. Pauses while the app is in the
 * background.
 */
export function useMinuteClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    const sub = AppState.addEventListener('change', (state) => {
      if (timer) clearTimeout(timer);
      timer = undefined;
      if (state === 'active') tick();
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, []);

  return now;
}
