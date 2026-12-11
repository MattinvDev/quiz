'use client';

import { useEffect, useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './glitch-word.scss';

const EVERY_MS = 5000;
const SCRAMBLE_MS = 450;
const HOLD_MS = 1000;
const STEP_MS = 40;
const SYMBOLS = '?!#%&*@$';

/** Keeps the case of the word it replaces: "Quizzy" becomes "Crazy", "quizzy" becomes "crazy". */
const matchCase = (word: string, like: string) =>
  like[0] === like[0]?.toUpperCase() ? word[0]!.toUpperCase() + word.slice(1) : word;

type GlitchWordProps = {
  /** The word in the text, read by screen readers and shown most of the time. */
  children: string;
  /** What it flashes into. */
  alt?: string;
};

/**
 * A word that, every few seconds, scrambles through random symbols into another word, holds it for a moment and
 * scrambles back (the home title: "quizzy" -> "crazy"). The space stays as wide as the word itself, so the text around
 * it doesn't move; screen readers only get the word; with reduced motion it never changes.
 */
const GlitchWord = ({ children, alt = 'crazy' }: GlitchWordProps) => {
  const { bemClassName } = useBem('glitch-word');
  const [shown, setShown] = useState(children);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const target = matchCase(alt, children);
    const timers: number[] = [];

    // A timer rather than requestAnimationFrame, so it also finishes in a background tab.
    const scramble = (from: string, to: string) => {
      const length = Math.max(from.length, to.length);
      const start = Date.now();
      const step = window.setInterval(() => {
        const progress = Math.min(1, (Date.now() - start) / SCRAMBLE_MS);
        let text = '';
        for (let index = 0; index < length; index++) {
          text += index / length < progress ? (to[index] ?? '') : SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
        }
        setShown(progress < 1 ? text : to);
        if (progress >= 1) window.clearInterval(step);
      }, STEP_MS);
      timers.push(step);
    };

    const interval = window.setInterval(() => {
      scramble(children, target);
      timers.push(window.setTimeout(() => scramble(target, children), SCRAMBLE_MS + HOLD_MS));
    }, EVERY_MS);

    return () => {
      window.clearInterval(interval);
      // clearTimeout and clearInterval share one id pool, so one call clears either kind.
      timers.forEach((id) => window.clearTimeout(id));
      setShown(children);
    };
  }, [children, alt]);

  return (
    <span className={bemClassName()}>
      <span className="sr-only">{children}</span>
      {/* Invisible copy of the word: it holds the width while the visible text changes. */}
      <span className={bemClassName('sizer')} aria-hidden="true">
        {children}
      </span>
      <span className={bemClassName('shown')} aria-hidden="true">
        {shown}
      </span>
    </span>
  );
};

export default GlitchWord;
