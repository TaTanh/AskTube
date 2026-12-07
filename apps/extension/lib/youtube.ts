import { classifyVideoUrl, type VideoPage } from "@tubemind/shared";

export function matchingWatch(doc: Document, id: string) {
  return doc.querySelector(`ytd-watch-flexy[video-id="${CSS.escape(id)}"]`);
}

export function readVideoPage(href: string, doc: Document): VideoPage {
  const page = classifyVideoUrl(href);
  if (page.kind !== "watch") return page;

  const watch = matchingWatch(doc, page.id);
  const player = watch?.querySelector<HTMLVideoElement>("video.html5-main-video");
  if (watch?.hasAttribute("is-live") || watch?.querySelector(".ytp-live") || player?.duration === Infinity) {
    return { kind: "live" };
  }
  const title = watch?.querySelector("ytd-watch-metadata h1, #title h1")?.textContent?.trim();
  const channel = watch?.querySelector("ytd-video-owner-renderer ytd-channel-name a, #channel-name a")?.textContent?.trim();
  const duration = player?.duration;

  return {
    kind: "watch",
    video: {
      id: page.id,
      title: title?.slice(0, 300) || null,
      channel: channel?.slice(0, 200) || null,
      duration: typeof duration === "number" && Number.isFinite(duration) && duration > 0 ? duration : null,
    },
  };
}
