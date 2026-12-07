import { activeContextSchema, contextInvalidated, type ActiveContext } from "@tubemind/shared";
import { browser } from "wxt/browser";
import { create } from "zustand";

export const useVideoContext = create<{ context: ActiveContext | null; failed: boolean }>(() => ({
  context: null,
  failed: false,
}));

export function watchActiveVideo() {
  let revision = 0;
  let disposed = false;
  let windowId: number | undefined;
  const refresh = () => {
    if (disposed || windowId == null) return;
    const request = ++revision;
    void browser.runtime.sendMessage({ type: "GET_VIDEO_CONTEXT", windowId }).then((raw) => {
      if (request !== revision || disposed) return;
      const parsed = activeContextSchema.safeParse(raw);
      if (!parsed.success) throw new Error("Invalid video context");
      useVideoContext.setState({ context: parsed.data, failed: false });
    }).catch(() => {
      if (request === revision && !disposed) useVideoContext.setState({ context: null, failed: true });
    });
  };

  const onActive: Parameters<typeof browser.tabs.onActivated.addListener>[0] = (active) => {
    if (active.windowId !== windowId) return;
    useVideoContext.setState({ context: null, failed: false });
    refresh();
  };
  const onUpdated: Parameters<typeof browser.tabs.onUpdated.addListener>[0] = (_id, change, tab) => {
    if (!tab.active || tab.windowId !== windowId) return;
    if (change.url || change.status) refresh();
  };
  const onInvalidated = (raw: unknown) => {
    const message = contextInvalidated.safeParse(raw);
    if (message.success && message.data.windowId === windowId) refresh();
  };

  browser.tabs.onActivated.addListener(onActive);
  browser.tabs.onUpdated.addListener(onUpdated);
  browser.runtime.onMessage.addListener(onInvalidated);
  const connect = () => {
    if (windowId != null) {
      refresh();
      return;
    }
    void browser.windows.getCurrent().then((window) => {
      if (disposed) return;
      if (window.id == null) throw new Error("Browser window unavailable");
      windowId = window.id;
      refresh();
    }).catch(() => {
      if (!disposed) useVideoContext.setState({ context: null, failed: true });
    });
  };
  connect();

  return {
    refresh: connect,
    dispose() {
      disposed = true;
      browser.tabs.onActivated.removeListener(onActive);
      browser.tabs.onUpdated.removeListener(onUpdated);
      browser.runtime.onMessage.removeListener(onInvalidated);
    },
  };
}
