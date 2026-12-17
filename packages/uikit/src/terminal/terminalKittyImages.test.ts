// @vitest-environment jsdom
import type { Terminal } from "@xterm/xterm";
import { expect, it, vi } from "vitest";
import { KittyImages } from "./terminalKittyImages";

it("paints a burst of scrolls once at xterm render time and reuses the canvas", async () => {
  const element = document.createElement("div");
  element.innerHTML = '<div class="xterm-screen"></div>';
  const active = { viewportY: 0, getLine: vi.fn() };
  const subscription = { dispose: vi.fn() };
  const onScroll = vi.fn((_callback: (y: number) => void) => subscription);
  const onRender = vi.fn(
    (_callback: (rows: { start: number; end: number }) => void) => subscription,
  );
  const term = {
    element,
    cols: 80,
    rows: 24,
    options: {},
    buffer: { active, onBufferChange: () => subscription },
    onRender,
    onScroll,
    onResize: () => subscription,
  } as unknown as Terminal;
  const context = { drawImage: vi.fn(), clearRect: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(480);
  vi.stubGlobal("createImageBitmap", async () => ({
    width: 1,
    height: 1,
    close: vi.fn(),
  }));
  const images = new KittyImages(term, () => true);
  try {
    const png =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";
    await images.accept("a=T,t=d,f=100,c=1,r=1,q=2,i=7,U=1,m=0,C=1;" + png);
    const surface = element.querySelector<HTMLCanvasElement>(
      "[data-kitty-virtual]",
    )!;
    const resize = vi.spyOn(surface, "width", "set");
    context.clearRect.mockClear();
    active.getLine.mockClear();
    for (let i = 1; i <= 1_000; i++) {
      active.viewportY = i;
      for (const [scroll] of onScroll.mock.calls) scroll(i);
    }
    expect(context.clearRect).not.toHaveBeenCalled();
    const render = onRender.mock.calls[0][0];
    render({ start: 23, end: 23 });
    expect(context.clearRect).toHaveBeenCalledExactlyOnceWith(0, 0, 800, 480);
    expect(active.getLine).toHaveBeenCalledTimes(24);
    expect(active.getLine).toHaveBeenLastCalledWith(1023);
    expect(resize).not.toHaveBeenCalled();

    render({ start: 23, end: 23 });
    expect(context.clearRect).toHaveBeenLastCalledWith(0, 460, 800, 20);
  } finally {
    images.dispose();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
