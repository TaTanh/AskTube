import { z } from "zod";

export const youtubeOrigin = "https://www.youtube.com";
export const videoIdSchema = z.string().regex(/^[\w-]{11}$/);
const seconds = z.number().finite().min(0);
const windowId = z.number().int().min(0);

export const videoSchema = z.object({
  id: videoIdSchema,
  title: z.string().max(300).nullable(),
  channel: z.string().max(200).nullable(),
  duration: seconds.nullable(),
});
export type Video = z.infer<typeof videoSchema>;

export const pageSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("watch"), video: videoSchema }),
  z.object({ kind: z.enum(["not-youtube", "no-video", "shorts", "live", "connecting"]) }),
]);
export type VideoPage = z.infer<typeof pageSchema>;

export const activeContextSchema = z.object({
  tabId: z.number().int().min(0).nullable(),
  page: pageSchema,
});
export type ActiveContext = z.infer<typeof activeContextSchema>;

export const panelRequest = z.discriminatedUnion("type", [
  z.object({ type: z.literal("GET_VIDEO_CONTEXT"), windowId }),
  z.object({ type: z.literal("GET_PLAYBACK_POSITION"), windowId, videoId: videoIdSchema }),
  z.object({ type: z.literal("SEEK_TO_TIMESTAMP"), windowId, videoId: videoIdSchema, seconds }),
]);

export const playbackResult = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), position: seconds }),
  z.object({ ok: z.literal(false), reason: z.enum(["video-changed", "player-unavailable", "invalid-time"]) }),
]);

export const videoChanged = z.object({ type: z.literal("VIDEO_CHANGED") });
export const contextInvalidated = z.object({
  type: z.literal("CONTEXT_INVALIDATED"),
  windowId,
});

export const contentRequest = z.discriminatedUnion("type", [
  z.object({ type: z.literal("READ_PAGE") }),
  z.object({ type: z.literal("READ_PLAYBACK"), videoId: videoIdSchema }),
  z.object({ type: z.literal("SEEK"), videoId: videoIdSchema, seconds }),
]);

export function classifyVideoUrl(href: string | undefined) {
  let url: URL;
  try {
    url = new URL(href ?? "");
  } catch {
    return { kind: "not-youtube" } as const;
  }
  if (!url || url.origin !== youtubeOrigin) return { kind: "not-youtube" } as const;
  if (url.pathname.startsWith("/shorts/")) return { kind: "shorts" } as const;
  if (url.pathname.startsWith("/live/")) return { kind: "live" } as const;
  const id = videoIdSchema.safeParse(url.searchParams.get("v"));
  if (url.pathname !== "/watch" || !id.success) return { kind: "no-video" } as const;
  return { kind: "watch", id: id.data } as const;
}

export function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const remainder = String(whole % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${remainder}` : `${minutes}:${remainder}`;
}
