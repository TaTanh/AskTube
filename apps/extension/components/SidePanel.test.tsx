// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SidePanel } from "./SidePanel";
import { useVideoContext } from "../lib/panel-context";

vi.mock("wxt/browser", () => ({
  browser: {
    storage: {
      onChanged: { addListener: vi.fn(), removeListener: vi.fn() },
      local: { get: vi.fn().mockResolvedValue({}) },
    },
  },
}));

afterEach(() => {
  cleanup();
  useVideoContext.setState({ context: null, failed: false });
});

it("switches views with the keyboard and collapses the video card", () => {
  useVideoContext.setState({ context: {
    tabId: 1,
    page: { kind: "watch", video: { id: "abcdefghijk", title: "A study video", channel: "The Channel", duration: 65 } },
  } });
  render(<SidePanel retry={vi.fn()} />);
  expect(screen.getByRole("heading", { name: "A study video" })).toBeTruthy();
  expect(screen.getByText("1:05")).toBeTruthy();
  const chat = screen.getByRole("tab", { name: "Chat" });
  fireEvent.keyDown(chat, { key: "ArrowRight" });
  expect(screen.getByRole("tab", { name: "Summary" }).getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Summary" }));

  fireEvent.click(screen.getByRole("button", { name: "Current video" }));
  expect(screen.queryByRole("heading", { name: "A study video" })).toBeNull();
});

it("offers retry when the content script cannot be reached", () => {
  useVideoContext.setState({ context: { tabId: 1, page: { kind: "connecting" } } });
  const retry = vi.fn();
  render(<SidePanel retry={retry} />);
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(retry).toHaveBeenCalledOnce();
});
