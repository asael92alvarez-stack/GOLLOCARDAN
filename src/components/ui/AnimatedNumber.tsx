import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  format?: (v: number) => string;
  duration?: number;
}

export function AnimatedNumber({
  value,
  format = (v) => String(Math.round(v)),
  duration = 320,
}: AnimatedNumberProps) {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(numericTarget);
  const prevRef = useRef(numericTarget);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = numericTarget;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    let rafId: number | null = null;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (endVal - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = endVal;
        setDisplay(endVal);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      prevRef.current = endVal;
    };
  }, [numericTarget, duration]);

  return <>{format(display)}</>;
}
