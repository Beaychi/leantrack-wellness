import { useEffect, useState } from "react";

/** The current time, refreshed on a steady beat while `active`. */
export const useNow = (active = true, every = 1000): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const update = () => setNow(Date.now());
    update();
    const id = window.setInterval(update, every);
    return () => window.clearInterval(id);
  }, [active, every]);
  return now;
};
