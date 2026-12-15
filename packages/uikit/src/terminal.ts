import type { Terminal } from "@xterm/xterm";
import { terminalInlineImages } from "./terminal/terminalInlineImages";
import { terminalKittyStream } from "./terminal/terminalKittyStream";

/** One writer per PTY connection. xterm owns the shared image addon. */
export function terminalImages(
  terminal: Terminal,
  isCurrent: () => boolean,
  reply: (data: string) => void,
) {
  let disposed = false;
  const active = () => !disposed && isCurrent();
  const prepare = terminalInlineImages(terminal, active);
  const kitty = terminalKittyStream(terminal, active, reply);
  return {
    write(data: Uint8Array, consumed: () => void) {
      if (!active()) return consumed();
      const pending = prepare(data);
      if (!pending) return terminal.write(kitty.transform(data), consumed);
      void pending.then(() => {
        if (active()) terminal.write(kitty.transform(data), consumed);
        else consumed();
      });
    },
    dispose() {
      disposed = true;
      kitty.dispose();
    },
  };
}
