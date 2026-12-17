import type { IMarker, Terminal } from "@xterm/xterm";

import { VirtualImages } from "./terminalKittyVirtual";

// These are the direct, inline PNG commands used by sidebar previews.
const TRANSMIT =
  /^a=T,t=d,f=100,c=([1-9]\d{0,3}),r=([1-9]\d{0,3}),q=2,i=([1-9]\d{0,9})(,U=1)?,m=([01]),C=1$/;
const CONTINUE = /^m=([01]),q=2$/;
const PLACE =
  /^a=p,i=([1-9]\d{0,9}),c=([1-9]\d{0,3}),r=([1-9]\d{0,3}),C=1,q=2$/;
const DELETE = /^a=d,d=([iI]),i=([1-9]\d{0,9}),q=2$/;
const MAX_PNG_BYTES = 2 * 1024 * 1024;
const MAX_ENCODED_BYTES = Math.ceil(MAX_PNG_BYTES / 3) * 4;
const MAX_PIXELS = 1024 * 1024;
const CACHE_PIXELS = 2 * MAX_PIXELS;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

type Transmission = {
  id: string;
  columns: number;
  rows: number;
  virtual: boolean;
  chunks: string[];
  size: number;
};

type Placement = {
  marker: IMarker;
  column: number;
  columns: number;
  rows: number;
  buffer: "normal" | "alternate";
  layout?: string;
};

type ImageEntry = {
  canvas: HTMLCanvasElement;
  placement?: Placement;
};

function pngBytes(encoded: string) {
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    const decoded = atob(encoded);
    if (decoded.length < 33 || decoded.length > MAX_PNG_BYTES) return undefined;
    bytes = new Uint8Array(decoded.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(i);
  } catch {
    return undefined;
  }
  if (PNG_SIGNATURE.some((byte, i) => bytes[i] !== byte)) return undefined;
  const header = new DataView(bytes.buffer);
  const width = header.getUint32(16);
  const height = header.getUint32(20);
  if (header.getUint32(8) !== 13 || header.getUint32(12) !== 0x49484452)
    return undefined;
  if (!width || !height || width * height > MAX_PIXELS) return undefined;
  return bytes;
}

export class KittyImages {
  private virtual = new VirtualImages();
  private pending?: Transmission;
  private images = new Map<string, ImageEntry>();
  private pixels = 0;
  private layer?: HTMLDivElement;
  private subscriptions;

  constructor(
    private term: Terminal,
    private active: () => boolean,
  ) {
    this.subscriptions = [
      // xterm emits onScroll synchronously for every line of output.
      // Both output and scrollback navigation paint in a batched onRender.
      term.onRender(({ start, end }) => this.refresh(start, end)),
      term.onResize(() => this.refresh()),
      term.buffer.onBufferChange(() => {
        this.virtual.clear();
        for (const id of this.images.keys()) this.remove(id);
        this.pending = undefined;
      }),
    ];
  }

  accept(data: string): boolean | Promise<boolean> {
    const separator = data.indexOf(";");
    if (separator < 0 || separator > 128) return true;
    const header = data.slice(0, separator);
    const first = TRANSMIT.exec(header);
    const continuation = first ? null : CONTINUE.exec(header);
    if (first || continuation) {
      const payload = data.slice(separator + 1);
      if (first)
        this.pending = {
          id: first[3],
          columns: +first[1],
          rows: +first[2],
          virtual: Boolean(first[4]),
          chunks: [],
          size: 0,
        };
      const pending = this.pending;
      if (!pending) return true;
      const more = (first?.[5] ?? continuation?.[1]) === "1";
      if (
        payload.length > 4096 ||
        payload.length % 4 !== 0 ||
        !payload ||
        !/^[A-Za-z0-9+/]+=*$/.test(payload) ||
        (more && (payload.length !== 4096 || payload.includes("="))) ||
        pending.size + payload.length > MAX_ENCODED_BYTES
      ) {
        this.pending = undefined;
        return true;
      }
      pending.chunks.push(payload);
      pending.size += payload.length;
      if (more) return true;
      this.pending = undefined;
      return this.display(pending);
    }
    if (separator !== data.length - 1) return true;
    const move = PLACE.exec(header);
    if (move) {
      const image = this.images.get(move[1]);
      this.hideVirtual(move[1]);
      if (image) this.place(image, +move[2], +move[3]);
    }
    const remove = DELETE.exec(header);
    if (remove?.[1] === "I") this.remove(remove[2]);
    else if (remove) {
      const image = this.images.get(remove[2]);
      if (image) this.unplace(image);
      this.hideVirtual(remove[2]);
    }
    return true;
  }

  private async display(image: Transmission) {
    if (image.virtual && (+image.id > 0xffffff || image.rows > 6)) return true;
    const bytes = pngBytes(image.chunks.join(""));
    if (!bytes) return true;
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(
        new Blob([bytes], { type: "image/png" }),
      );
      if (!this.active() || bitmap.width * bitmap.height > MAX_PIXELS)
        return true;
      const doc = this.term.element?.ownerDocument;
      if (!doc) return true;
      this.remove(image.id);
      const pixels = bitmap.width * bitmap.height;
      while (this.pixels + pixels > CACHE_PIXELS || this.images.size >= 16) {
        const oldest = this.images.keys().next().value;
        if (oldest === undefined) break;
        this.remove(oldest);
      }
      const canvas = doc.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return true;
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      ctx.drawImage(bitmap, 0, 0);
      const entry = { canvas };
      this.images.set(image.id, entry);
      this.pixels += pixels;
      if (image.virtual) {
        this.virtual.tiles.set(+image.id, {
          canvas,
          columns: image.columns,
          rows: image.rows,
        });
        this.refresh();
      } else this.place(entry, image.columns, image.rows);
    } catch {
      // Invalid images must never interrupt terminal text or keyboard handling.
    } finally {
      bitmap?.close();
    }
    return true;
  }

  private place(image: ImageEntry, columns: number, rows: number) {
    this.unplace(image);
    const { cursorX, type: buffer } = this.term.buffer.active;
    const marker = this.term.registerMarker();
    if (!marker) return;
    image.placement = { marker, column: cursorX, columns, rows, buffer };
    marker.onDispose(() => {
      image.placement = undefined;
      image.canvas.remove();
    });
    this.refresh();
  }

  private refresh(start?: number, end?: number) {
    if (!this.active() || this.images.size === 0) return;
    if (!this.layer) {
      const screen = this.term.element?.querySelector(".xterm-screen");
      if (!screen) return;
      this.layer = screen.ownerDocument.createElement("div");
      this.layer.className = "xterm-kitty-image-layer";
      this.layer.setAttribute("aria-hidden", "true");
      this.layer.style.cssText =
        "position:absolute;inset:0;overflow:hidden;pointer-events:none";
      screen.append(this.layer);
    }
    this.virtual.render(this.term, this.layer, start, end);
    const { cols, rows } = this.term;
    const buffer = this.term.buffer.active;
    for (const { placement, canvas } of this.images.values()) {
      if (!placement) continue;
      const row = placement.marker.line - buffer.viewportY;
      if (
        buffer.type !== placement.buffer ||
        row + placement.rows <= 0 ||
        row >= rows ||
        placement.column >= cols
      ) {
        canvas.remove();
        continue;
      }
      const layout = `${cols}/${rows}/${row}`;
      if (placement.layout !== layout) {
        placement.layout = layout;
        canvas.style.left = `${(placement.column / cols) * 100}%`;
        canvas.style.top = `${(row / rows) * 100}%`;
        canvas.style.width = `${(placement.columns / cols) * 100}%`;
        canvas.style.height = `${(placement.rows / rows) * 100}%`;
      }
      if (canvas.parentNode !== this.layer) this.layer.append(canvas);
    }
  }

  private unplace(image: ImageEntry) {
    image.placement?.marker.dispose();
  }

  private hideVirtual(id: string) {
    if (!this.virtual.tiles.delete(+id)) return;
    if (!this.virtual.tiles.size) this.virtual.clear();
    else this.refresh();
  }

  private remove(id: string) {
    this.hideVirtual(id);
    const image = this.images.get(id);
    if (!image) return;
    this.unplace(image);
    this.pixels -= image.canvas.width * image.canvas.height;
    image.canvas.width = image.canvas.height = 0;
    this.images.delete(id);
  }

  dispose() {
    this.virtual.clear();
    for (const subscription of this.subscriptions) subscription.dispose();
    for (const id of this.images.keys()) this.remove(id);
    this.pending = undefined;
    this.layer?.remove();
  }
}
