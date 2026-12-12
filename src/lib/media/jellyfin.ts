import 'server-only';
import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { integrations, type JellyfinConfig } from '@/db/schema';
import { HttpError } from '@/lib/api/server';
import { decryptSecret } from '@/lib/crypto/secrets';

import { assertAllowedServerUrl } from './safe-url';

const TIMEOUT_MS = 10_000;

/** Jellyfin item ids are 32 hex characters (sometimes written as a dashed uuid). */
export const JELLYFIN_ITEM_ID = /^[0-9a-f]{32}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getJellyfinIntegration = (userId: string) =>
  db.query.integrations.findFirst({
    where: and(eq(integrations.userId, userId), eq(integrations.provider, 'jellyfin')),
  });

/** Server URL and decrypted key of the user's Jellyfin, or a 404 when none is set up. */
export const requireJellyfinCredentials = async (userId: string) => {
  const integration = await getJellyfinIntegration(userId);

  if (!integration) throw new HttpError(404, 'No Jellyfin server is connected to this account.');

  return {
    serverUrl: (integration.config as JellyfinConfig).serverUrl,
    apiKey: decryptSecret(integration.secretEncrypted),
  };
};

/** Calls Jellyfin with the key in a header (not in the URL, so it stays out of logs). */
export const jellyfinFetch = async (serverUrl: string, apiKey: string, pathAndQuery: string, init?: RequestInit) => {
  // Re-checked on every call: the stored URL was validated when saved, but its DNS can change.
  const base = await assertAllowedServerUrl(serverUrl);

  return fetch(`${base}${pathAndQuery}`, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { ...init?.headers, Authorization: `MediaBrowser Token="${apiKey}"` },
  });
};

/** Checks the URL and key by asking Jellyfin for its system info; returns the server's name and version. */
export const testJellyfinConnection = async (serverUrl: string, apiKey: string) => {
  let response: Response;

  try {
    response = await jellyfinFetch(serverUrl, apiKey, '/System/Info');
  } catch (error) {
    if (error instanceof HttpError) throw error;

    throw new HttpError(422, 'Could not reach this Jellyfin server.');
  }

  if (response.status === 401 || response.status === 403)
    throw new HttpError(422, 'Jellyfin did not accept this API key.');
  if (!response.ok) throw new HttpError(422, `Jellyfin answered with status ${response.status}.`);

  const info = (await response.json().catch(() => ({}))) as { ServerName?: string; Version?: string };

  return { serverName: info.ServerName ?? 'Jellyfin', version: info.Version ?? null };
};

type JellyfinApiItem = {
  Id: string;
  Name?: string;
  Type?: string;
  ProductionYear?: number;
  SeriesName?: string;
  ParentIndexNumber?: number;
  IndexNumber?: number;
  RunTimeTicks?: number;
  ImageTags?: { Primary?: string };
  Album?: string;
  AlbumArtist?: string;
  Artists?: string[];
};

const TICKS_PER_SECOND = 10_000_000;
const PLAYABLE_TYPES = { video: 'Movie,Episode,Video,MusicVideo', audio: 'Audio' } as const;

export type JellyfinItemKind = keyof typeof PLAYABLE_TYPES;

const itemArtist = (item: JellyfinApiItem) => item.AlbumArtist || item.Artists?.[0] || null;

const itemDetail = (item: JellyfinApiItem) => {
  if (item.Type === 'Audio') return [itemArtist(item), item.Album].filter(Boolean).join(' · ') || null;

  if (item.Type === 'Episode') {
    const episode =
      item.ParentIndexNumber !== undefined && item.IndexNumber !== undefined
        ? ` · S${item.ParentIndexNumber}E${item.IndexNumber}`
        : '';

    return item.SeriesName ? `${item.SeriesName}${episode}` : null;
  }

  return item.ProductionYear ? String(item.ProductionYear) : null;
};

/**
 * Videos (clip picker) or songs (music library) on the user's Jellyfin: matching `search`, the given `ids`, or else
 * the newest ones. Only ids, names and durations come back; images go through
 * `/api/integrations/jellyfin/items/<id>/image`.
 */
export const listJellyfinItems = async (
  userId: string,
  { search, ids, kind = 'video' }: { search?: string; ids?: string[]; kind?: JellyfinItemKind },
) => {
  const { serverUrl, apiKey } = await requireJellyfinCredentials(userId);
  const query = new URLSearchParams({
    Recursive: 'true',
    IncludeItemTypes: PLAYABLE_TYPES[kind],
    Fields: 'ProductionYear',
    Limit: '30',
  });

  if (ids?.length) query.set('Ids', ids.join(','));
  else if (search) query.set('SearchTerm', search);
  else {
    query.set('SortBy', 'DateCreated');
    query.set('SortOrder', 'Descending');
  }

  let response: Response;

  try {
    response = await jellyfinFetch(serverUrl, apiKey, `/Items?${query}`);
  } catch (error) {
    if (error instanceof HttpError) throw error;

    throw new HttpError(502, 'Could not reach the Jellyfin server.');
  }

  if (!response.ok) throw new HttpError(502, `Jellyfin answered with status ${response.status}.`);

  const { Items = [] } = (await response.json()) as { Items?: JellyfinApiItem[] };

  return Items.filter((item) => JELLYFIN_ITEM_ID.test(item.Id)).map((item) => ({
    id: item.Id,
    name: item.Name ?? item.Id,
    type: item.Type ?? 'Video',
    detail: itemDetail(item),
    artist: item.Type === 'Audio' ? itemArtist(item) : null,
    durationSeconds: item.RunTimeTicks ? Math.round(item.RunTimeTicks / TICKS_PER_SECOND) : null,
    hasImage: !!item.ImageTags?.Primary,
  }));
};
