import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toKey } from './dates';

/** Bugünün anahtarı; gece yarısında ve uygulama öne gelince yenilenir. */
export function useToday(): string {
  const [today, setToday] = useState(() => toKey(new Date()));

  useEffect(() => {
    const refresh = () => setToday(toKey(new Date()));
    const timer = setInterval(refresh, 15_000);
    const subscription = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return today;
}
