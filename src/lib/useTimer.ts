import { useEffect, useRef, useState } from 'react';

/** Countdown timer with pause/reset. Calls onDone once when it reaches zero. */
export function useCountdown(totalSeconds: number, onDone?: () => void) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(false);
  const remainingRef = useRef(totalSeconds);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      remainingRef.current = Math.max(0, remainingRef.current - 1);
      setRemaining(remainingRef.current);
      if (remainingRef.current === 0) {
        setRunning(false);
        onDoneRef.current?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  return {
    remaining,
    running,
    start: () => {
      if (remainingRef.current > 0) setRunning(true);
    },
    pause: () => setRunning(false),
    reset: (seconds = totalSeconds) => {
      remainingRef.current = seconds;
      setRunning(false);
      setRemaining(seconds);
    },
  };
}

/** Seconds elapsed since a start time, updated every second. */
export function useElapsed(startMs: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startMs === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startMs]);
  return startMs === null ? 0 : Math.max(0, Math.floor((now - startMs) / 1000));
}
