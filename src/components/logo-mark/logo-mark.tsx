/** The rival fighter wears the site's dark ink, so two teams face each other. */
const RIVAL = '#2f3266';
/** On a dark background the rival turns light lavender, so both fighters stand out. */
const RIVAL_LIGHT = '#b9bcff';
/** The one colour outside the purple palette: the bolt is yellow so it pops on the gradient tile. */
const BOLT = '#ffd166';

type LogoMarkProps = {
  /**
   * `tile` (default) is drawn for the gradient tile, with a margin, eyes and a dark rival. `bare` stands straight on a
   * dark background: cropped tight, bolder lines to match the bold name next to it, no eyes, a lavender rival. On another
   * background, set `color` (the left fighter), `--logo-rival` and `--logo-bolt` on a parent.
   */
  variant?: 'tile' | 'bare';
  className?: string;
};

/**
 * The Quizzy Battles mark: two question marks squaring up, fists raised, under a yellow lightning bolt. The left fighter
 * is drawn in `currentColor`; the rival and the bolt keep fixed colours. The tile variant is centred in its 100 x 100
 * grid with a margin, so it sits in its gradient tile with some space; `src/app/apple-icon.png` is that scene. The
 * browser tab's `src/app/icon.svg` is the bare variant without a background, in the dashboard's colours; its own
 * `prefers-color-scheme` rule swaps them for dark mode.
 */
const LogoMark = ({ variant = 'tile', className }: LogoMarkProps) =>
  variant === 'bare' ? (
    <svg
      viewBox="17 10 66 75"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path
        d="M20.18 39.12 C25.08 33.73 35.86 33.24 38.80 39.12 C41.74 45.00 36.84 50.39 31.45 48.92 C27.53 47.94 25.57 44.51 25.08 42.06 M31.94 50.49 L28.94 66 M28.94 66 C26.44 70 24.44 74 23.94 79 M28.94 66 C31.94 70 33.94 74 34.44 79"
        strokeWidth="7.5"
      />
      <path d="M30.80 56.38 L36.80 60.38 L40.80 52.88" strokeWidth="6.75" />
      <path
        d="M58.18 39.12 C63.08 33.73 73.86 33.24 76.80 39.12 C79.74 45.00 74.84 50.39 69.45 48.92 C65.53 47.94 63.57 44.51 63.08 42.06 M69.94 50.49 L72.94 66 M72.94 66 C70.44 70 68.44 74 67.94 79 M72.94 66 C75.94 70 77.94 74 78.44 79"
        style={{ stroke: `var(--logo-rival, ${RIVAL_LIGHT})` }}
        strokeWidth="7.5"
      />
      <path
        d="M71.08 56.38 L65.08 60.38 L61.08 52.88"
        style={{ stroke: `var(--logo-rival, ${RIVAL_LIGHT})` }}
        strokeWidth="6.75"
      />
      <path d="M56.5 15 L43.5 25.5 L58 25 L47.5 37" style={{ stroke: `var(--logo-bolt, ${BOLT})` }} strokeWidth="8" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <g transform="translate(50 50) scale(0.94) translate(-49.2 -47)">
        <path
          d="M20.18 39.12 C25.08 33.73 35.86 33.24 38.80 39.12 C41.74 45.00 36.84 50.39 31.45 48.92 C27.53 47.94 25.57 44.51 25.08 42.06 M31.94 50.49 L28.94 66 M28.94 66 C26.44 70 24.44 74 23.94 79 M28.94 66 C31.94 70 33.94 74 34.44 79"
          strokeWidth="5.3"
        />
        <path d="M30.80 56.38 L36.80 60.38 L40.80 52.88" strokeWidth="4.77" />
        <path
          d="M58.18 39.12 C63.08 33.73 73.86 33.24 76.80 39.12 C79.74 45.00 74.84 50.39 69.45 48.92 C65.53 47.94 63.57 44.51 63.08 42.06 M69.94 50.49 L72.94 66 M72.94 66 C70.44 70 68.44 74 67.94 79 M72.94 66 C75.94 70 77.94 74 78.44 79"
          stroke={RIVAL}
          strokeWidth="5.3"
        />
        <path d="M71.08 56.38 L65.08 60.38 L61.08 52.88" stroke={RIVAL} strokeWidth="4.77" />
        <path d="M56.5 15 L43.5 25.5 L58 25 L47.5 37" stroke={BOLT} strokeWidth="5.6" />
        <circle cx="32.92" cy="41.67" r="2.01" fill="currentColor" stroke="none" />
        <circle cx="68.18" cy="41.67" r="2.01" fill={RIVAL} stroke="none" />
      </g>
    </svg>
  );

export default LogoMark;
