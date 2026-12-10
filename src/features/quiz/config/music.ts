/**
 * Music for the big screen. Empty by default: the app ships without audio files, and the wedding quiz's tracks are not
 * licensed for redistribution. Put licensed files in `public/music/` and list them here (or, later, per quiz).
 */
export const QUIZ_MUSIC = {
  /** One is picked at random for every question's countdown. */
  questionTracks: [] as string[],
  teamOverview: null as string | null,
  podium: null as string | null,
  speedPodium: null as string | null,
  corrections: null as string | null,
  ultimateWinner: null as string | null,
};
