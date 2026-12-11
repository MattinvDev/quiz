import React from 'react';

import './confetti.scss';

/** Colours of the night-blue screens: white, the lilac of the logo, and the green and pink of right and wrong. */
const COLORS = ['#ffffff', '#9da2ff', '#5fe0ab', '#ff8fa0', '#c3c6ff'];

const PIECES = Array.from({ length: 14 }, (_, index) => ({
  left: 4 + ((index * 37) % 92),
  delay: `${((index * 0.23) % 1.6).toFixed(2)}s`,
  duration: `${(2 + ((index * 0.17) % 0.9)).toFixed(2)}s`,
  color: COLORS[index % COLORS.length],
}));

/** Falling confetti over its parent (which needs `position: relative`). Hidden with reduced motion. */
const Confetti = () => (
  <span className="quiz-confetti" aria-hidden="true">
    {PIECES.map(({ left, delay, duration, color }) => (
      <span
        key={`${left}-${delay}`}
        className="quiz-confetti__piece"
        style={{ left: `${left}%`, animationDelay: delay, animationDuration: duration, backgroundColor: color }}
      />
    ))}
  </span>
);

export default Confetti;
