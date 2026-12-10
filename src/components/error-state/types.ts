export type ErrorStateProps = {
  /** Anything a request threw; normalised with `toApiError`. */
  error: unknown;
  /** Shows a retry button, unless the error is a 4xx (retrying gives the same answer). */
  onRetry?: () => void;
  className?: string;
  /** Smaller, inline variant without border, e.g. under a form or inside a card row. */
  compact?: boolean;
};
