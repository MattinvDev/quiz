import { RefObject, useLayoutEffect } from 'react';

const MIN_SCALE = 0.6;
const STEP = 0.05;

/**
 * Last resort for very long texts: lowers the `--fit` CSS variable on the box (1 → 0.6) until its content no longer
 * overflows. Font sizes inside multiply by `var(--fit)`. Runs again when `contentKey` changes or the box resizes.
 */
const useFitText = (ref: RefObject<HTMLElement | null>, contentKey: string) => {
  useLayoutEffect(() => {
    const box = ref.current;

    if (!box) return;

    const fit = () => {
      let scale = 1;

      box.style.setProperty('--fit', '1');

      while (box.scrollHeight > box.clientHeight + 1 && scale > MIN_SCALE) {
        scale = Math.round((scale - STEP) * 100) / 100;
        box.style.setProperty('--fit', String(scale));
      }
    };

    fit();

    const observer = new ResizeObserver(fit);

    observer.observe(box);

    return () => observer.disconnect();
  }, [ref, contentKey]);
};

export default useFitText;
