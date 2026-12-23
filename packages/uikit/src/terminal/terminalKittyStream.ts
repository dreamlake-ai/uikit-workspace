import type { Terminal } from "@xterm/xterm";
import type { KittyImages } from "./terminalKittyImages";

// xterm 6.0 discards APCs. Route the Kitty APC through an internal OSC so
// xterm consumes cursor moves and graphics in their original order.
const KITTY_OSC = 13370;
const ESC = 0x1b;
const APC = 0x5f;
const GRAPHICS = 0x47;
const OSC_PREFIX = new TextEncoder().encode(`\x1b]${KITTY_OSC};`);
const EMPTY = new Uint8Array();

export function kittyStream() {
  let tail = EMPTY;
  return (bytes: Uint8Array) => {
    let data = bytes;
    if (tail.length) {
      data = new Uint8Array(tail.length + bytes.length);
      data.set(tail);
      data.set(bytes, tail.length);
      tail = EMPTY;
    }
    let start = 0;
    let end = data.length;
    let parts: Uint8Array[] | undefined;
    for (let cursor = 0; cursor < end; ) {
      const escape = data.indexOf(ESC, cursor);
      if (escape < 0) break;
      if (
        escape + 1 === end ||
        (data[escape + 1] === APC && escape + 2 === end)
      ) {
        tail = data.slice(escape);
        end = escape;
        break;
      }
      cursor = escape + 1;
      if (data[cursor] !== APC || data[cursor + 1] !== GRAPHICS) continue;
      parts ??= [];
      parts.push(data.subarray(start, escape), OSC_PREFIX);
      start = cursor += 2;
    }
    if (!parts) return end === data.length ? data : data.subarray(0, end);
    parts.push(data.subarray(start, end));
    const output = new Uint8Array(
      parts.reduce((length, part) => length + part.length, 0),
    );
    let offset = 0;
    for (const part of parts) {
      output.set(part, offset);
      offset += part.length;
    }
    return output;
  };
}

// The client probes with one inline 24-bit pixel. Answer synchronously, without
// putting the renderer import on the startup probe's 250 ms deadline.
function probeId(data: string) {
  if (data.length > 128) return undefined;
  const match = /^i=([1-9]\d{0,9}),s=1,v=1,a=q,t=d,f=24;AAAA$/.exec(data);
  return match?.[1];
}

export function terminalKittyStream(
  term: Terminal,
  isCurrent: () => boolean,
  reply: (data: string) => void,
  tmuxGraphics = false,
  replyToProbes = true,
) {
  let renderer: KittyImages | undefined;
  let disposed = false;
  let loading: Promise<KittyImages | undefined> | undefined;
  const active = () => !disposed && isCurrent();
  // tmux queries XTVERSION on attach. Its clients use client_termtype to
  // decide whether RGB placeholder cells can carry pane-local graphics.
  const version =
    tmuxGraphics &&
    term.parser.registerCsiHandler({ prefix: ">", final: "q" }, (params) => {
      if (
        active() &&
        typeof createImageBitmap === "function" &&
        params.length === 1 &&
        params[0] === 0
      )
        reply("\x1bP>|kitty(DreamLake)\x1b\\");
      return true;
    });
  const handler = term.parser.registerOscHandler(KITTY_OSC, (data) => {
    if (!active() || typeof createImageBitmap !== "function") return true;
    const id = probeId(data);
    if (id) {
      // Remote transports may deliver a query after the application's probe
      // reader has exited. Such hosts can consume it without injecting a late
      // answer into the application's ordinary input. Image rendering remains
      // independent of capability negotiation.
      if (replyToProbes) reply(`\x1b_Gi=${id};OK\x1b\\`);
      return true;
    }
    if (data.length > 4352) return true;
    if (renderer) return renderer.accept(data);
    if (!data.startsWith("a=T,t=d,f=100,")) return true;
    const pending = (loading ??= import("./terminalKittyImages")
      .then(({ KittyImages }) => {
        if (active()) renderer = new KittyImages(term, active);
        return renderer;
      })
      .catch(() => undefined));
    // Terminal text must recover if a deferred chunk stalls.
    return new Promise<boolean>((resolve) => {
      let expired = false;
      const deadline = setTimeout(() => {
        expired = true;
        resolve(true);
      }, 2000);
      void pending.then((ready) => {
        clearTimeout(deadline);
        resolve(ready && !expired && active() ? ready.accept(data) : true);
      });
    });
  });
  return {
    transform: kittyStream(),
    dispose() {
      disposed = true;
      if (version) version.dispose();
      handler.dispose();
      renderer?.dispose();
    },
  };
}
