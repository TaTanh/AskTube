import {
  classifyVideoUrl, contextInvalidated, pageSchema, panelRequest, playbackResult, videoChanged, youtubeOrigin,
  type ActiveContext,
} from "@tubemind/shared";
import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";

async function sendToTopFrame(tabId: number, message: unknown) {
  try {
    return await browser.tabs.sendMessage(tabId, message, { frameId: 0 }) as unknown;
  } catch {
    return undefined;
  }
}

async function getContext(windowId: number): Promise<ActiveContext> {
  const [tab] = await browser.tabs.query({ active: true, windowId });
  const tabId = tab?.id ?? null;
  const expected = classifyVideoUrl(tab?.url);
  if (tabId === null || expected.kind !== "watch") return { tabId, page: { kind: expected.kind === "watch" ? "connecting" : expected.kind } };

  const response = pageSchema.safeParse(await sendToTopFrame(tabId, { type: "READ_PAGE" }));
  if (response.success && (response.data.kind === "live" ||
      (response.data.kind === "watch" && response.data.video.id === expected.id))) {
    return { tabId, page: response.data };
  }
  return { tabId, page: { kind: "connecting" } };
}

async function handleRequest(message: ReturnType<typeof panelRequest.parse>) {
  if (message.type === "GET_VIDEO_CONTEXT") return getContext(message.windowId);
  const [tab] = await browser.tabs.query({ active: true, windowId: message.windowId });
  const page = classifyVideoUrl(tab?.url);
  if (tab?.id == null || page.kind !== "watch" || page.id !== message.videoId) {
    return { ok: false, reason: "video-changed" };
  }
  const request = message.type === "SEEK_TO_TIMESTAMP"
    ? { type: "SEEK", videoId: message.videoId, seconds: message.seconds }
    : { type: "READ_PLAYBACK", videoId: message.videoId };
  const result = playbackResult.safeParse(await sendToTopFrame(tab.id, request));
  return result.success ? result.data : { ok: false, reason: "player-unavailable" };
}

export default defineBackground(() => {
  const configurePanel = () => {
    void browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.warn);
  };
  browser.runtime.onInstalled.addListener(configurePanel);
  browser.runtime.onStartup.addListener(configurePanel);

  browser.runtime.onMessage.addListener((raw, sender, reply) => {
    if (sender.id !== browser.runtime.id) return;
    const panel = panelRequest.safeParse(raw);
    if (panel.success && sender.url === browser.runtime.getURL("/sidepanel.html")) {
      void handleRequest(panel.data).then(reply, () => reply(null));
      return true;
    }

    const tab = sender.tab;
    if (tab?.id == null || !tab.active || sender.frameId !== 0 || sender.origin !== youtubeOrigin ||
        !videoChanged.safeParse(raw).success) return;
    const message = contextInvalidated.parse({ type: "CONTEXT_INVALIDATED", windowId: tab.windowId });
    void browser.runtime.sendMessage(message).catch(() => {});
  });
});
