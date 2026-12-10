import { z } from 'zod';

export const jellyfinStatusSchema = z.discriminatedUnion('connected', [
  z.object({ connected: z.literal(false) }),
  z.object({
    connected: z.literal(true),
    serverUrl: z.string(),
    /** Last 4 characters of the stored key. */
    keyHint: z.string(),
    serverName: z.string().optional(),
    version: z.string().nullable().optional(),
  }),
]);

export type JellyfinStatus = z.infer<typeof jellyfinStatusSchema>;
