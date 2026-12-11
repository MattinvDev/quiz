import { z } from 'zod';

/**
 * The plot twists a quiz can end with, in the order they are revealed. Each one changes scores after the podium;
 * Robin Hood goes last because it takes from whoever leads by then.
 */
export const PLOT_TWISTS = [
  'snoozers',
  'hotStreak',
  'loneWolf',
  'hardestQuestion',
  'doubleFinal',
  'finalWager',
  'speed',
  'sabotage',
  'robinHood',
] as const;

export const plotTwistKeySchema = z.enum(PLOT_TWISTS);

export type PlotTwistKey = z.infer<typeof plotTwistKeySchema>;

export const MIN_TWIST_POINTS = 1;
export const MAX_TWIST_POINTS = 10;

export const plotTwistSettingSchema = z.object({
  enabled: z.boolean(),
  /** What the twist is worth; for the final wager the highest bet. */
  points: z.number().int().min(MIN_TWIST_POINTS).max(MAX_TWIST_POINTS),
});

export type PlotTwistSetting = z.infer<typeof plotTwistSettingSchema>;

/** Per twist; a missing twist falls back to `PLOT_TWIST_DEFAULTS`. */
export const plotTwistSettingsSchema = z.partialRecord(plotTwistKeySchema, plotTwistSettingSchema);

export type PlotTwistSettings = z.infer<typeof plotTwistSettingsSchema>;

/** The speed awards are on by default: every quiz had them before twists could be chosen. */
export const PLOT_TWIST_DEFAULTS: Record<PlotTwistKey, PlotTwistSetting> = {
  snoozers: { enabled: false, points: 1 },
  hotStreak: { enabled: false, points: 2 },
  loneWolf: { enabled: false, points: 1 },
  hardestQuestion: { enabled: false, points: 2 },
  doubleFinal: { enabled: false, points: 1 },
  finalWager: { enabled: false, points: 3 },
  speed: { enabled: true, points: 2 },
  sabotage: { enabled: false, points: 2 },
  robinHood: { enabled: false, points: 2 },
};

/** Every twist with its setting, defaults filled in. */
export const resolvePlotTwists = (settings: PlotTwistSettings | undefined): Record<PlotTwistKey, PlotTwistSetting> =>
  Object.fromEntries(PLOT_TWISTS.map((key) => [key, settings?.[key] ?? PLOT_TWIST_DEFAULTS[key]])) as Record<
    PlotTwistKey,
    PlotTwistSetting
  >;

export const activePlotTwistSchema = z.object({ key: plotTwistKeySchema, points: z.number().int() });

/** A twist that is on in a game, as the game state sends it. */
export type ActivePlotTwist = z.infer<typeof activePlotTwistSchema>;

/** The twists that are on, in reveal order. */
export const activePlotTwists = (settings: PlotTwistSettings | undefined): ActivePlotTwist[] => {
  const resolved = resolvePlotTwists(settings);

  return PLOT_TWISTS.filter((key) => resolved[key].enabled).map((key) => ({ key, points: resolved[key].points }));
};

export const twistEffectSchema = z.object({
  teamId: z.string(),
  delta: z.number().int(),
  /** What earned it: missed questions, streak length, questions alone, votes, the bet. */
  count: z.number().int().optional(),
  before: z.number().int(),
  after: z.number().int(),
});

export type TwistEffect = z.infer<typeof twistEffectSchema>;

export const twistStatusSchema = z.enum(['pending', 'current', 'revealed', 'skipped']);

export type TwistStatus = z.infer<typeof twistStatusSchema>;

export const endingTwistSchema = z.object({
  key: plotTwistKeySchema,
  points: z.number().int(),
  status: twistStatusSchema,
  /** `null` until revealed, except for the host, who sees what is coming. */
  effects: z.array(twistEffectSchema).nullable(),
  /** Hardest question: its number. */
  questionNumber: z.number().int().optional(),
});

export type EndingTwist = z.infer<typeof endingTwistSchema>;

/** The end of a game: each twist and the scores with every revealed twist applied. */
export const endingSchema = z.object({
  twists: z.array(endingTwistSchema),
  /** Per team id. */
  totals: z.record(z.string(), z.number().int()),
  /** Teams that placed a bet (more than 0) on the last question. */
  wagersPlaced: z.number().int(),
  /** Teams that voted in the sabotage vote. */
  votesCast: z.number().int(),
});

export type Ending = z.infer<typeof endingSchema>;

export const wagerPayloadSchema = z.object({
  clientId: z.uuid(),
  amount: z.number().int().min(0).max(MAX_TWIST_POINTS),
});

export const votePayloadSchema = z.object({
  clientId: z.uuid(),
  targetId: z.uuid(),
});

/** A team's own bet and vote; only the team sees them (token required). */
export const teamChoicesSchema = z.object({
  wager: z.number().int().nullable(),
  voteTeamId: z.string().nullable(),
});

export type TeamChoices = z.infer<typeof teamChoicesSchema>;
