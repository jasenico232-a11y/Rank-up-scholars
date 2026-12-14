"use client";

import { useEffect, useState } from "react";

/** Counts from 0 to `value`. Shows the number at once under reduced motion. */
export function CountUp({ value, duration = 900, delay = 0, className }: { value: number; duration?: number; delay?: number; className?: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const timer = setTimeout(() => {
      if (reduce) {
        setShown(value);
        return;
      }
      const start = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / duration);
        setShown(Math.round(value * (1 - (1 - k) ** 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [value, duration, delay]);
  return <span className={className}>{shown}</span>;
}
