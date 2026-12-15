import type { Terminal } from "@xterm/xterm";
import { expect, it, vi } from "vitest";
import { terminalInlineImages } from "./terminalInlineImages";

vi.mock("@xterm/addon-image", () => ({
  ImageAddon: class {
    constructor(readonly options: object) {}
  },
}));

const bytes = (value: string) => new TextEncoder().encode(value);

it("loads images only at the iTerm introducer, including when split across batches", async () => {
  const loadAddon = vi.fn();
  const terminal = { loadAddon } as unknown as Terminal;
  const prepare = terminalInlineImages(terminal, () => true);

  expect(
    prepare(bytes("\x1b[32mplain output\x1b[0m\x1b]0;title\x07")),
  ).toBeUndefined();
  expect(prepare(bytes("\x1b]1337;CurrentDir=/home/user\x07"))).toBeUndefined();
  expect(prepare(bytes("\x1b]133"))).toBeUndefined();
  expect(loadAddon).not.toHaveBeenCalled();

  const loading = prepare(bytes("7;File="));
  expect(loading).toBeInstanceOf(Promise);
  expect(prepare(bytes("later output"))).toBe(loading);
  await loading;

  expect(loadAddon).toHaveBeenCalledTimes(1);
  expect(loadAddon).toHaveBeenCalledWith(
    expect.objectContaining({
      options: expect.objectContaining({
        iipSizeLimit: 2 * 1024 * 1024,
        pixelLimit: 4_000_000,
        storageLimit: 16,
      }),
    }),
  );
  const prepareAfterReconnect = terminalInlineImages(terminal, () => true);
  expect(prepareAfterReconnect(bytes("\x1b]1337;File="))).toBeUndefined();
  expect(loadAddon).toHaveBeenCalledTimes(1);
});

it("does not install an image renderer on a departed terminal", async () => {
  const loadAddon = vi.fn();
  let current = true;
  const prepare = terminalInlineImages(
    { loadAddon } as unknown as Terminal,
    () => current,
  );
  const loading = prepare(bytes("\x1b]1337;"));
  current = false;
  await loading;
  expect(loadAddon).not.toHaveBeenCalled();
});

it("recognizes SIXEL with and without parameters at every boundary", async () => {
  for (const prefix of ["\x1bPq", "\x1bP0;1;0q"]) {
    for (let i = 0; i < prefix.length; i++) {
      const loadAddon = vi.fn();
      const prepare = terminalInlineImages(
        { loadAddon } as unknown as Terminal,
        () => true,
      );
      expect(
        prepare(bytes("\x1bP$qm\x1b\\" + prefix.slice(0, i))),
      ).toBeUndefined();
      await prepare(bytes(prefix.slice(i) + "#1!8~\x1b\\"));
      expect(loadAddon).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            sixelSupport: true,
            sixelSizeLimit: 2097152,
            enableSizeReports: false,
          }),
        }),
      );
    }
  }
});
