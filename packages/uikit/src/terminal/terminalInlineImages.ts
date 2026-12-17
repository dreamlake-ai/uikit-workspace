import type { Terminal } from "@xterm/xterm";

// iTerm2 OSC 1337. The parser selects its handler on the semicolon, so the
// batch containing that byte must wait for the addon's first load.
const ITERM_IMAGE_PREFIX = new Uint8Array([
  0x1b, 0x5d, 0x31, 0x33, 0x33, 0x37, 0x3b,
]);
const ITERM_FILE_HEADER = new Uint8Array([0x46, 0x69, 0x6c, 0x65, 0x3d]); // File=
const IMAGE_ADDON_LOAD_MS = 2000;
type Renderer = { pending?: Promise<void>; installing?: () => boolean };
const imageRenderers = new WeakMap<Terminal, Renderer>();

type Preview = (image: HTMLCanvasElement | null) => void;
const previews = new WeakMap<Terminal, Preview>();

// The addon writes cells and advances the cursor. An alternate-screen
// application owns the entire grid, so divert decoded bitmaps before either
// operation. Explicit Kitty placements have their own layout and lifetime.
export function routeAlternateImages(terminal: Terminal, addon: object) {
  type Bitmap = HTMLCanvasElement | ImageBitmap;
  const storage = (addon as { _storage?: { addImage(image: Bitmap): void } })
    ._storage;
  if (!storage) return;
  const inline = storage.addImage.bind(storage);
  storage.addImage = (image) => {
    const preview = previews.get(terminal);
    if (!preview || terminal.buffer.active.type !== "alternate")
      return inline(image);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0);
      preview(canvas);
    } finally {
      if ("close" in image) image.close();
    }
  };
}

function activateImages(terminal: Terminal, isCurrent: () => boolean) {
  const renderer: Renderer = { installing: isCurrent };
  imageRenderers.set(terminal, renderer);
  renderer.pending = new Promise<void>((resume) => {
    // A slow or stale chunk must not hold up terminal output. If it arrives
    // after this deadline it can still render subsequent images.
    const resumeOutput = () => {
      renderer.pending = undefined;
      resume();
    };
    const timer = setTimeout(resumeOutput, IMAGE_ADDON_LOAD_MS);
    void import("@xterm/addon-image")
      .then(({ ImageAddon }) => {
        if (!renderer.installing?.()) {
          imageRenderers.delete(terminal);
          return;
        }
        const addon = new ImageAddon({
          enableSizeReports: false,
          sixelSupport: true,
          sixelSizeLimit: 2 * 1024 * 1024,
          iipSizeLimit: 2 * 1024 * 1024,
          // ImageAddon counts the cache in decimal MB. One RGBA bitmap must
          // fit inside it even when the client explicitly requests its size.
          pixelLimit: 4_000_000,
          storageLimit: 16,
        });
        renderer.installing = undefined;
        terminal.loadAddon(addon);
        routeAlternateImages(terminal, addon);
        return guardDecoders(addon);
      })
      .catch(() => imageRenderers.delete(terminal))
      .finally(() => {
        clearTimeout(timer);
        resumeOutput();
      });
  });
  return renderer.pending;
}

/** Per PTY stream, so a partial escape sequence never carries across connections. */
export function terminalInlineImages(
  terminal: Terminal,
  isCurrent: () => boolean,
  preview?: Preview,
) {
  const show: Preview = (image) => {
    if (isCurrent()) preview?.(image);
  };
  if (preview) previews.set(terminal, show);
  // A reconnect can reuse xterm before the previous dynamic import settles.
  // Transfer the pending installation without retaining the old socket.
  const existing = imageRenderers.get(terminal);
  if (existing?.installing) existing.installing = isCurrent;
  let matched = 0;
  let sixel = false;
  const prepare = (data: Uint8Array): Promise<void> | undefined => {
    const renderer = imageRenderers.get(terminal);
    if (renderer) return renderer.pending;
    for (let cursor = 0; cursor < data.length; ) {
      // DCS [parameters] q. Only retain the state, even for an
      // unterminated parameter list. Ignore DECRQSS (DCS $ q).
      if (sixel) {
        const byte = data[cursor];
        if ((byte >= 48 && byte <= 57) || byte === 59) {
          cursor++;
          continue;
        }
        sixel = false;
        if (byte === 0x71) return activateImages(terminal, isCurrent);
      }
      if (matched === 0) {
        // Most bytes are ordinary text. Find the next escape without a JS
        // loop over those bytes, and keep only the partial prefix across writes.
        const escape = data.indexOf(ITERM_IMAGE_PREFIX[0], cursor);
        if (escape === -1) return undefined;
        cursor = escape + 1;
        matched = 1;
      } else if (matched === 1 && data[cursor] === 0x50) {
        matched = 0;
        sixel = true;
        cursor++;
      } else if (data[cursor] === ITERM_IMAGE_PREFIX[matched]) {
        cursor++;
        if (++matched === ITERM_IMAGE_PREFIX.length) {
          matched = 0;
          // Other OSC 1337 messages can appear during shell startup. Skip
          // them if the available bytes already rule out a file header.
          if (
            !ITERM_FILE_HEADER.every(
              (byte, i) =>
                cursor + i >= data.length || byte === data[cursor + i],
            )
          )
            continue;
          return activateImages(terminal, isCurrent);
        }
      } else {
        matched = 0;
      }
    }
    return undefined;
  };
  prepare.detach = () => {
    if (previews.get(terminal) === show) previews.delete(terminal);
  };
  return prepare;
}

// Compatibility boundary for the pinned addon-image 0.9.0. Its public API
// exposes neither decoder readiness nor a decode error callback. A rejected
// OSC handler stalls xterm's write queue, including the PTY consumption ACK.
async function guardDecoders(addon: object) {
  type Handler = {
    _dec?: { width: number; height: number };
    _resize(width: number, height: number): number[];
    end(success: boolean): boolean | Promise<boolean>;
    unhook(success: boolean): boolean;
  };
  const handlers = (addon as { _handlers?: Map<string, Handler> })._handlers;
  const iip = handlers?.get("iip");
  if (iip) {
    // A pixel count alone permits a 1 x 3,999,999 resize. Reject it
    // before bitmap allocation and the addon's per-row cursor advance.
    const resize = iip._resize.bind(iip);
    iip._resize = (width, height) => {
      if (width < 1 || height < 1 || width > 4096 || height > 4096)
        return [0, 0];
      const dims = resize(width, height);
      return dims.every((n) => n > 0 && n <= 4096) ? dims : [0, 0];
    };
    const end = iip.end.bind(iip);
    iip.end = (success) => {
      try {
        const result = end(success);
        return typeof result === "boolean" ? result : result.catch(() => true);
      } catch {
        return true;
      }
    };
  }
  const sixel = handlers?.get("sixel");
  if (!sixel) return;
  const finish = sixel.unhook.bind(sixel);
  sixel.unhook = (success) => {
    try {
      const decoder = sixel._dec;
      // Also bound very tall, narrow canvases and cursor-only line feeds.
      if (!decoder || decoder.width > 4096 || decoder.height > 4096)
        return true;
      return finish(success);
    } catch {
      return true;
    }
  };
  // The first DCS can fit in one write. Don't let it race async WASM
  // instantiation. Stop waiting on disposal or at the output deadline.
  const until = Date.now() + IMAGE_ADDON_LOAD_MS;
  while (!sixel._dec && handlers?.size && Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
