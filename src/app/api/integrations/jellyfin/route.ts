import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/db';
import { integrations, type JellyfinConfig } from '@/db/schema';
import { HttpError, handle, readBody } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { encryptSecret } from '@/lib/crypto/secrets';
import { getJellyfinIntegration, testJellyfinConnection } from '@/lib/media/jellyfin';
import { assertAllowedServerUrl } from '@/lib/media/safe-url';
import { jellyfinStatusSchema } from '@/types/integrations';

const requireUserId = async () => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in first.');

  return session.user.id;
};

/** Whether a Jellyfin server is connected; never returns the key itself. */
export const GET = handle(async () => {
  const integration = await getJellyfinIntegration(await requireUserId());

  return Response.json(
    jellyfinStatusSchema.parse(
      integration
        ? {
            connected: true,
            serverUrl: (integration.config as JellyfinConfig).serverUrl,
            keyHint: integration.secretHint,
          }
        : { connected: false },
    ),
  );
});

/** Saves (or replaces) the server URL and key, after checking that Jellyfin accepts them. */
export const PUT = handle(async (request: Request) => {
  const userId = await requireUserId();
  const body = await readBody(
    request,
    z.object({ serverUrl: z.string().trim().min(1).max(500), apiKey: z.string().trim().min(16).max(200) }),
  );
  const serverUrl = await assertAllowedServerUrl(body.serverUrl);
  const { serverName, version } = await testJellyfinConnection(serverUrl, body.apiKey);
  const values = {
    config: { serverUrl },
    secretEncrypted: encryptSecret(body.apiKey),
    secretHint: body.apiKey.slice(-4),
  };

  await db
    .insert(integrations)
    .values({ userId, provider: 'jellyfin', ...values })
    .onConflictDoUpdate({ target: [integrations.userId, integrations.provider], set: values });

  return Response.json({ connected: true, serverUrl, keyHint: values.secretHint, serverName, version });
});

export const DELETE = handle(async () => {
  const userId = await requireUserId();

  await db.delete(integrations).where(and(eq(integrations.userId, userId), eq(integrations.provider, 'jellyfin')));

  return Response.json({ connected: false });
});
