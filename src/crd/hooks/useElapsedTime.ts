import { useEffect, useState } from 'react';

/** The time since `startedAt` (epoch ms) as a ticking `mm:ss`, or `h:mm:ss` from an hour on; empty when unknown. */
export function useElapsedTime(startedAt: number | undefined): string {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    // Also while the start is unknown: one that turns up later is then measured from the present, not from mounting.
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (startedAt === undefined) {
    return '';
  }
  const total = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hours = Math.floor(total / 3600);
  const minutesAndSeconds = `${String(Math.floor((total % 3600) / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  return hours > 0 ? `${hours}:${minutesAndSeconds}` : minutesAndSeconds;
}
