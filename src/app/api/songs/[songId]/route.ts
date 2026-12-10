import { handle, readBody, uuidParam } from '@/lib/api/server';
import { deleteSong, updateSong } from '@/lib/music/songs';
import { updateSongPayloadSchema } from '@/types/music';

type Context = RouteContext<'/api/songs/[songId]'>;

const songId = async (ctx: Context) => uuidParam((await ctx.params).songId);

/** Renames a song or changes where it starts. */
export const PATCH = handle(async (request: Request, ctx: Context) =>
  Response.json(await updateSong(await songId(ctx), await readBody(request, updateSongPayloadSchema))),
);

/** Deletes the song, its uploaded file, and its place in every quiz. */
export const DELETE = handle(async (_request: Request, ctx: Context) => {
  await deleteSong(await songId(ctx));

  return Response.json({ ok: true });
});
