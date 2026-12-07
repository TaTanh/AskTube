import { describe, expect, it } from "vitest";
import { classifyVideoUrl, formatTime, panelRequest } from "@tubemind/shared";

describe("YouTube URLs", () => {
  const origin = "https://www.youtube.com";
  it("reads the video ID independent of playlist or playback query parameters", () => {
    expect(classifyVideoUrl(`${origin}/watch?list=playlist&v=abcdefghijk&t=27`)).toEqual({ kind: "watch", id: "abcdefghijk" });
  });
  it.each([
    [`${origin}/watch?v=short`, "no-video"],
    [`${origin}/`, "no-video"],
    [`${origin}/shorts/abcdefghijk`, "shorts"],
    [`${origin}/live/abcdefghijk`, "live"],
    ["https://www.youtube.com.example/watch?v=abcdefghijk", "not-youtube"],
    ["http://www.youtube.com/watch?v=abcdefghijk", "not-youtube"],
    [undefined, "not-youtube"],
  ])("classifies %s as %s", (url, kind) => {
    expect(classifyVideoUrl(url)).toEqual({ kind });
  });
});

it.each([[0, "0:00"], [65.9, "1:05"], [3661, "1:01:01"]])("formats %s seconds", (input, display) => {
  expect(formatTime(input)).toBe(display);
});

it.each([-1, Infinity, NaN, "20"])("rejects invalid seek position %s", (seconds) => {
  expect(panelRequest.safeParse({ type: "SEEK_TO_TIMESTAMP", windowId: 2, videoId: "abcdefghijk", seconds }).success).toBe(false);
});
