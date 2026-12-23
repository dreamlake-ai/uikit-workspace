import type { Terminal } from "@xterm/xterm";
import { expect, it, vi } from "vitest";
import { terminalImages } from "../terminal";

vi.mock("@xterm/addon-image", () => ({ ImageAddon: class {} }));

const bytes = (s: string) => new TextEncoder().encode(s);
function fixture() {
  const handler = { dispose: vi.fn() };
  const write = vi.fn((_data: Uint8Array, done: () => void) => done());
  const loadAddon = vi.fn();
  const term = {
    parser: { registerOscHandler: () => handler },
    write,
    loadAddon,
  } as unknown as Terminal;
  return { term, handler, write, loadAddon };
}

it("passes plain text by identity and keeps ordered callbacks across loading", async () => {
  const { term, write, loadAddon } = fixture();
  const writer = terminalImages(term, () => true, vi.fn());
  const text = bytes("normal\x1b[32m text");
  const calls: number[] = [];
  writer.write(text, () => calls.push(1));
  expect(write.mock.calls[0][0]).toBe(text);
  expect(calls).toEqual([1]);
  writer.write(bytes("\x1bPq~\x1b\\"), () => calls.push(2));
  await new Promise<void>((resolve) =>
    writer.write(bytes("next"), () => {
      calls.push(3);
      resolve();
    }),
  );
  expect(calls).toEqual([1, 2, 3]);
  expect(loadAddon).toHaveBeenCalledOnce();
  writer.dispose();
});

it("drops a disposed writer's pending output while a new connection installs the addon once", async () => {
  const { term, handler, write, loadAddon } = fixture();
  const old = terminalImages(term, () => true, vi.fn());
  const consumed = vi.fn();
  old.write(bytes("\x1bPq~\x1b\\"), consumed);
  old.dispose();
  expect(handler.dispose).toHaveBeenCalledOnce();
  const next = terminalImages(term, () => true, vi.fn());
  const frame = bytes("\x1bPq#1~\x1b\\");
  await new Promise<void>((resolve) => next.write(frame, resolve));
  expect(loadAddon).toHaveBeenCalledOnce();
  expect(consumed).toHaveBeenCalledOnce();
  expect(write).toHaveBeenCalledOnce();
  expect(write.mock.calls[0][0]).toBe(frame);
  next.dispose();
});

it("only reports the compatibility identity on an enabled, active tmux connection", () => {
  const { term } = fixture();
  const dispose = vi.fn();
  const register = vi.fn(() => ({ dispose }));
  Object.assign(term.parser, { registerCsiHandler: register });
  const reply = vi.fn();
  const shell = terminalImages(term, () => true, reply);
  expect(register).not.toHaveBeenCalled();
  shell.dispose();
  let current = true;
  const writer = terminalImages(term, () => current, reply, undefined, true, {
    replyToKittyProbes: false,
  });
  expect(register).toHaveBeenCalledWith(
    { prefix: ">", final: "q" },
    expect.any(Function),
  );
  const answer = (
    register.mock.calls[0] as unknown as [
      unknown,
      (params: number[]) => boolean,
    ]
  )[1];
  vi.stubGlobal("createImageBitmap", vi.fn());
  try {
    answer([1]);
    answer([0]);
    current = false;
    answer([0]);
    expect(reply).toHaveBeenCalledExactlyOnceWith(
      "\x1bP>|kitty(DreamLake)\x1b\\",
    );
    writer.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("lets remote hosts consume repeated capability probes silently across connections", () => {
  const { term } = fixture();
  const handlers: ((data: string) => boolean | Promise<boolean>)[] = [];
  Object.assign(term.parser, {
    registerOscHandler: (_code: number, handle: (data: string) => boolean) => {
      handlers.push(handle);
      return { dispose: vi.fn() };
    },
  });
  const reply = vi.fn();
  vi.stubGlobal("createImageBitmap", vi.fn());
  try {
    for (let connection = 0; connection < 2; connection++) {
      const writer = terminalImages(term, () => true, reply, undefined, false, {
        replyToKittyProbes: false,
      });
      const handle = handlers.at(-1)!;
      expect(handle("i=31,s=1,v=1,a=q,t=d,f=24;AAAA")).toBe(true);
      expect(handle("i=31,s=1,v=1,a=q,t=d,f=24;AAAA")).toBe(true);
      expect(handle("i=42,s=1,v=1,a=q,t=d,f=24;AAAA")).toBe(true);
      writer.dispose();
      expect(handle("i=31,s=1,v=1,a=q,t=d,f=24;AAAA")).toBe(true);
    }
    expect(reply).not.toHaveBeenCalled();

    // Other consumers retain their existing explicit negotiation behavior.
    const legacy = terminalImages(term, () => true, reply);
    handlers.at(-1)!("i=31,s=1,v=1,a=q,t=d,f=24;AAAA");
    expect(reply).toHaveBeenCalledExactlyOnceWith("\x1b_Gi=31;OK\x1b\\");
    legacy.dispose();
  } finally {
    vi.unstubAllGlobals();
  }
});
