// @vitest-environment jsdom
import { act, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ChatAttachment,
  ChatOutput,
  ChatPlayback,
  type ChatPlaybackProps,
} from "./legacy";

let root: Root, host: HTMLDivElement;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});
const click = async (el: HTMLElement) => act(async () => el.click());
const button = (name: string) =>
  Array.from(host.querySelectorAll("button")).find(
    (el) => el.getAttribute("aria-label") === name || el.textContent === name,
  )!;
const key = async (el: HTMLElement, key: string) =>
  act(async () => {
    el.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  });

it("mounts an attachment preview only on request and keeps remove separate from opening", async () => {
  const mounted = vi.fn(),
    remove = vi.fn(),
    onOpenChange = vi.fn();
  function Preview() {
    useEffect(() => {
      mounted();
    }, []);
    return <a href="#report">Keyboard checks passed.</a>;
  }
  const outside = vi.fn();
  const show = (readOnly = false) => (
    <div onKeyDown={outside}>
      <ChatAttachment
        label="Run 14"
        kind="Memo"
        onRemove={remove}
        readOnly={readOnly}
        onOpenChange={onOpenChange}
      >
        <Preview />
      </ChatAttachment>
    </div>
  );
  await act(async () => root.render(show()));
  const trigger = button("Preview Run 14");
  expect(mounted).not.toHaveBeenCalled();
  trigger.focus();
  await click(trigger);
  expect(mounted).toHaveBeenCalledOnce();
  expect(onOpenChange).toHaveBeenCalledWith(true);
  expect(
    host.querySelector('section[aria-label="Run 14 preview"]')?.textContent,
  ).toContain("Keyboard checks passed.");
  expect(document.activeElement).toBe(trigger);
  expect(button("Back from Run 14 preview")).toBeUndefined();
  const preview = document.getElementById(
    trigger.getAttribute("aria-controls")!,
  )!;
  expect(preview).toBe(host.querySelector("section"));
  await click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
  await click(trigger);
  const report = host.querySelector("section a") as HTMLAnchorElement;
  report.focus();
  await key(report, "Escape");
  expect(outside).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger);
  expect(host.querySelector("section")).toBeNull();
  await click(button("Remove Run 14"));
  expect(remove).toHaveBeenCalledOnce();
  await act(async () => root.render(show(true)));
  expect(button("Remove Run 14")).toBeUndefined();
  expect(document.querySelector('[role="dialog"]')).toBeNull();
});

it("renders approved literal output, keeps tab panels mounted, and follows only at the bottom", async () => {
  const onChange = vi.fn();
  const show = (source: string) => (
    <ChatOutput
      title="Unit tests"
      status="Complete"
      source={source}
      follow
      onValueChange={onChange}
      sourceLabel="JSON"
    >
      <p>31 checks passed.</p>
    </ChatOutput>
  );
  await act(async () => root.render(show("<img src=x>")));
  const result = button("Result");
  const tab = button("JSON");
  await key(result, "ArrowRight");
  expect(onChange).toHaveBeenCalledWith("source");
  expect(tab.getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement).toBe(tab);
  const pre = host.querySelector("pre")!;
  expect(pre.textContent).toBe("<img src=x>");
  expect(host.querySelector("img")).toBeNull();
  Object.defineProperties(pre, {
    scrollHeight: { configurable: true, value: 220 },
    clientHeight: { configurable: true, value: 60 },
  });
  pre.scrollTop = 32;
  await act(async () => {
    pre.dispatchEvent(new Event("scroll"));
  });
  await act(async () => root.render(show("more data")));
  expect(pre.scrollTop).toBe(32);
  pre.scrollTop = 160;
  await act(async () => {
    pre.dispatchEvent(new Event("scroll"));
  });
  await act(async () => root.render(show("final result")));
  expect(pre.scrollTop).toBe(220);
  await key(tab, "Home");
  expect(document.activeElement).toBe(result);
  expect(host.querySelector("pre")).toBe(pre);
  expect(pre.closest("[hidden]")).not.toBeNull();
});

it("passes transport and settings actions to the host and stops playback when returning to the message", async () => {
  const play = vi.fn(),
    pause = vi.fn(),
    resume = vi.fn(),
    stop = vi.fn(),
    cycle = vi.fn(),
    volume = vi.fn(),
    retry = vi.fn();
  function Example() {
    const [status, setStatus] = useState<ChatPlaybackProps["status"]>("idle");
    return (
      <ChatPlayback
        status={status}
        onPlay={() => {
          play();
          setStatus("waiting");
        }}
        onPause={() => {
          pause();
          setStatus("paused");
        }}
        onResume={() => {
          resume();
          setStatus("playing");
        }}
        onStop={() => {
          stop();
          setStatus("idle");
        }}
        speed={1}
        onCycleSpeed={cycle}
        volume={0.5}
        onVolumeChange={volume}
        optionsError="Voice list unavailable."
        onRetryOptions={retry}
      />
    );
  }
  await act(async () => root.render(<Example />));
  const trigger = button("Read reply aloud");
  await click(trigger);
  expect(play).toHaveBeenCalledOnce();
  expect(host.textContent).toContain("Waiting for the next paragraph…");
  await click(button("Pause reading reply"));
  expect(pause).toHaveBeenCalledOnce();
  await click(button("Play or resume reply"));
  expect(resume).toHaveBeenCalledOnce();
  await click(button("Playback speed 1 times"));
  expect(cycle).toHaveBeenCalledOnce();
  const vol = button("Adjust reply volume");
  await click(vol);
  const slider = host.querySelector<HTMLElement>('[role="slider"]')!;
  await key(slider, "ArrowRight");
  expect(volume).toHaveBeenCalledWith(0.55);
  await key(slider, "Escape");
  expect(document.activeElement).toBe(vol);
  expect(
    host.querySelector('[aria-label="Reply playback options"]'),
  ).not.toBeNull();
  await click(button("Retry options"));
  expect(retry).toHaveBeenCalledOnce();
  await key(vol, "Escape");
  expect(stop).toHaveBeenCalledOnce();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});
