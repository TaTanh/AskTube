import { contentRequest } from "@tubemind/shared";
import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { matchingWatch, readVideoPage } from "../lib/youtube";

export default defineContentScript({
  matches: ["https://www.youtube.com/*"],
  runAt: "document_idle",
  main(ctx) {
    let previous = "";
    let frame = 0;
    let settleTimer = 0;
    const publish = () => {
      const current = JSON.stringify(readVideoPage(location.href, document));
      if (current === previous) return;
      previous = current;
      void browser.runtime.sendMessage({ type: "VIDEO_CHANGED" }).catch(() => {});
    };
    const queuePublish = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        publish();
      });
    };
    const observer = new MutationObserver(queuePublish);
    const observeNavigation = () => {
      publish();
      observer.disconnect();
      window.clearTimeout(settleTimer);
      if (location.pathname !== "/watch") return;
      observer.observe(document.querySelector("ytd-page-manager") ?? document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["video-id", "is-live"],
      });
      settleTimer = window.setTimeout(() => observer.disconnect(), 12_000);
    };

    ctx.addEventListener(window, "wxt:locationchange", observeNavigation);
    ctx.addEventListener(document, "yt-navigate-finish", observeNavigation);
    ctx.addEventListener(document, "yt-page-data-updated", queuePublish);
    ctx.addEventListener(document, "loadedmetadata", queuePublish, true);
    ctx.addEventListener(document, "durationchange", queuePublish, true);

    const onMessage: Parameters<typeof browser.runtime.onMessage.addListener>[0] = (raw, sender, reply) => {
      const parsed = contentRequest.safeParse(raw);
      if (sender.id !== browser.runtime.id || !parsed.success) return;
      const message = parsed.data;
      const page = readVideoPage(location.href, document);
      if (message.type === "READ_PAGE") {
        reply(page);
        return;
      }
      if (page.kind !== "watch" || page.video.id !== message.videoId) {
        reply({ ok: false, reason: "video-changed" });
        return;
      }
      const player = matchingWatch(document, message.videoId)?.querySelector<HTMLVideoElement>("video.html5-main-video");
      if (!player || player.readyState < 1 || !Number.isFinite(player.duration)) {
        reply({ ok: false, reason: "player-unavailable" });
        return;
      }
      if (message.type === "SEEK") {
        if (message.seconds > player.duration) {
          reply({ ok: false, reason: "invalid-time" });
          return;
        }
        const settle = (settled: boolean) => {
          window.clearTimeout(timer);
          player.removeEventListener("seeked", onSeeked);
          const current = readVideoPage(location.href, document);
          if (current.kind !== "watch" || current.video.id !== message.videoId) {
            reply({ ok: false, reason: "video-changed" });
          } else if (!settled) {
            reply({ ok: false, reason: "player-unavailable" });
          } else {
            reply({ ok: true, position: player.currentTime });
          }
        };
        const onSeeked = () => settle(true);
        const timer = window.setTimeout(() => settle(false), 3500);
        player.addEventListener("seeked", onSeeked, { once: true });
        try {
          player.currentTime = message.seconds;
          if (!player.seeking) settle(true);
        } catch {
          settle(false);
        }
        return true;
      }
      reply({ ok: true, position: player.currentTime });
    };
    browser.runtime.onMessage.addListener(onMessage);
    ctx.onInvalidated(() => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      browser.runtime.onMessage.removeListener(onMessage);
    });
    observeNavigation();
  },
});
