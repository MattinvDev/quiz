import { handle, readBody } from '@/lib/api/server';
import { createSong, getSongLibrary } from '@/lib/music/songs';
import { createSongPayloadSchema } from '@/types/music';

/** The signed-in user's music library, with storage use. */
export const GET = handle(async () => Response.json(await getSongLibrary()));

/** Adds a song: a finished upload (see `./upload`), a link or a Jellyfin audio item. */
export const POST = handle(async (request: Request) =>
  Response.json(await createSong(await readBody(request, createSongPayloadSchema)), { status: 201 }),
);
