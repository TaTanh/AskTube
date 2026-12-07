import { chromium, expect, test, type BrowserContext, type Worker } from "@playwright/test";
import { resolve } from "node:path";

const extensionPath = resolve("apps/extension/.output/chrome-mv3");
const youtube = "https://www.youtube.com";
const firstId = "abcdefghijk";
const secondId = "lmnopqrstuv";

function silentAudio(seconds: number) {
  const sampleRate = 8000;
  const samples = seconds * sampleRate;
  const wave = Buffer.alloc(44 + samples, 128);
  wave.write("RIFF", 0);
  wave.writeUInt32LE(36 + samples, 4);
  wave.write("WAVEfmt ", 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(sampleRate, 24);
  wave.writeUInt32LE(sampleRate, 28);
  wave.writeUInt16LE(1, 32);
  wave.writeUInt16LE(8, 34);
  wave.write("data", 36);
  wave.writeUInt32LE(samples, 40);
  return wave;
}

const markup = (id: string, title: string) => `
<!doctype html><html><body><ytd-page-manager>
  <ytd-watch-flexy video-id="${id}">
    <ytd-watch-metadata><h1>${title}</h1></ytd-watch-metadata>
    <ytd-video-owner-renderer><ytd-channel-name><a>Study channel</a></ytd-channel-name></ytd-video-owner-renderer>
    <video class="html5-main-video" src="/fixture.wav" preload="auto"></video>
  </ytd-watch-flexy>
</ytd-page-manager>
</body></html>`;

test.describe("MV3 extension on deterministic YouTube fixtures", () => {
  let context: BrowserContext;
  let worker: Worker;
  let extensionOrigin: string;

  test.beforeEach(async () => {
    context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    await context.route(`${youtube}/**`, async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/fixture.wav") {
        const wave = silentAudio(95);
        const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? "");
        const headers: Record<string, string> = { "content-type": "audio/wav", "accept-ranges": "bytes" };
        if (!range) {
          await route.fulfill({ headers, body: wave });
          return;
        }
        const start = Number(range[1]);
        const end = range[2] ? Math.min(Number(range[2]), wave.length - 1) : wave.length - 1;
        headers["content-range"] = `bytes ${start}-${end}/${wave.length}`;
        await route.fulfill({ status: 206, headers, body: wave.subarray(start, end + 1) });
        return;
      }
      const id = url.searchParams.get("v") ?? firstId;
      await route.fulfill({ contentType: "text/html", body: markup(id, id === firstId ? "First lesson" : "Second lesson") });
    });
    await context.route("https://i.ytimg.com/**", (route) => route.abort());
    worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
    extensionOrigin = `chrome-extension://${new URL(worker.url()).host}`;
  });

  test.afterEach(async () => { await context?.close(); });

  test("opens the registered native side panel", async () => {
    const options = await worker.evaluate(async () => ({
      options: await chrome.sidePanel.getOptions({}),
      behavior: await chrome.sidePanel.getPanelBehavior(),
    }));
    expect(options.options.path).toBe("sidepanel.html");
    expect(options.behavior.openPanelOnActionClick).toBe(true);

    const control = await context.newPage();
    await control.goto(`${extensionOrigin}/sidepanel.html`);
    const session = await context.newCDPSession(control);
    const result = await session.send("Runtime.evaluate", {
      expression: "chrome.windows.getCurrent().then(({id}) => chrome.sidePanel.open({windowId: id}))",
      userGesture: true,
      awaitPromise: true,
    });
    expect(result.exceptionDetails).toBeUndefined();
    await expect.poll(() => worker.evaluate(async () =>
      (await chrome.runtime.getContexts({ contextTypes: ["SIDE_PANEL"] })).map(({ documentUrl }) => documentUrl),
    )).toContain(`${extensionOrigin}/sidepanel.html`);
  });

  test("routes watch-page metadata, SPA navigation, playback, and tab switches", async () => {
    const first = await context.newPage();
    await first.goto(`${youtube}/watch?v=${firstId}`);
    const second = await context.newPage();
    await second.goto(`${youtube}/watch?v=${secondId}`);
    const panel = await context.newPage();
    await panel.goto(`${extensionOrigin}/sidepanel.html`);
    await first.bringToFront();
    await expect(panel.getByRole("heading", { name: "First lesson" })).toBeVisible();
    await expect(panel.getByText("Study channel")).toBeVisible();
    await expect(panel.getByText("1:35")).toBeVisible();

    const seek = (videoId: string, seconds: number) => panel.evaluate(async ({ videoId, seconds }) => {
      const { id: windowId } = await chrome.windows.getCurrent();
      return chrome.runtime.sendMessage({ type: "SEEK_TO_TIMESTAMP", windowId, videoId, seconds });
    }, { videoId, seconds });

    const view = panel.getByRole("tab", { name: "Summary" });
    await view.click();
    await first.bringToFront();
    await expect(view).toHaveAttribute("aria-selected", "true");

    await first.evaluate((id) => {
      history.pushState(null, "", `/watch?v=${id}`);
      // YouTube updates the watch renderer after the URL.
      setTimeout(() => {
        document.querySelector("ytd-watch-flexy")!.setAttribute("video-id", id);
        document.querySelector("h1")!.textContent = "Updated through SPA";
      }, 150);
    }, secondId);
    await expect(panel.getByRole("heading", { name: "Updated through SPA" })).toBeVisible();
    await expect(panel.getByRole("tab", { name: "Chat" })).toHaveAttribute("aria-selected", "true");
    expect(await seek(firstId, 15)).toEqual({ ok: false, reason: "video-changed" });
    expect(await seek(secondId, 15)).toEqual({ ok: true, position: 15 });
    expect(await seek(secondId, 200)).toEqual({ ok: false, reason: "invalid-time" });
    expect(await first.locator("video").evaluate((video) => video.paused)).toBe(true);
    expect(await panel.evaluate(async (videoId) => {
      const { id: windowId } = await chrome.windows.getCurrent();
      return chrome.runtime.sendMessage({ type: "GET_PLAYBACK_POSITION", windowId, videoId });
    }, secondId)).toEqual({ ok: true, position: 15 });

    await second.bringToFront();
    await expect(panel.getByRole("heading", { name: "Second lesson" })).toBeVisible();

    await second.evaluate(() => history.pushState(null, "", "/shorts/abcdefghijk"));
    await expect(panel.getByRole("heading", { name: "Shorts are unsupported" })).toBeVisible();
    await second.evaluate(() => history.pushState(null, "", "/"));
    await expect(panel.getByRole("heading", { name: "Choose a video" })).toBeVisible();
    await first.bringToFront();
    await expect(panel.getByRole("heading", { name: "Updated through SPA" })).toBeVisible();
  });

  test("persists the theme in Chrome storage", async () => {
    const panel = await context.newPage();
    await panel.goto(`${extensionOrigin}/sidepanel.html`);
    await panel.getByRole("button", { name: "Settings" }).click();
    await panel.getByRole("radio", { name: "dark" }).check();
    await expect(panel.locator("html")).toHaveAttribute("data-theme", "dark");
    await panel.reload();
    await expect(panel.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
