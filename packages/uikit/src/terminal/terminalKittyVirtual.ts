import type { IBufferLine, Terminal } from "@xterm/xterm";

// A virtual upload has no cursor placement. tmux redraws the placeholder
// cells independently, with a 24-bit image ID in the foreground color.
// The transcript format marks column zero of each of at most six rows.
const placeholder = "\u{10eeee}";
const marks = "\u0305\u030d\u030e\u0310\u0312\u033d";
type Tile = { canvas: HTMLCanvasElement; columns: number; rows: number };

export function visitKittyRow(
  line: IBufferLine,
  tiles: Map<number, Tile>,
  draw: (tile: Tile, column: number, row: number, width: number) => void,
) {
  const cell = line.getCell(0);
  if (!cell) return;
  for (let x = 0; x < line.length; x++) {
    if (!line.getCell(x, cell) || !cell.isFgRGB()) continue;
    const id = cell.getFgColor();
    const tile = tiles.get(id);
    if (!tile) continue;
    const chars = cell.getChars();
    if (chars.length !== 3 || !chars.startsWith(placeholder)) continue;
    const row = marks.indexOf(chars[2]);
    if (row < 0 || row >= tile.rows) continue;
    let width = 1;
    // Stop at overwritten text, other panes, or the next marked origin.
    while (
      width < tile.columns &&
      x + width < line.length &&
      line.getCell(x + width, cell) &&
      cell.isFgRGB() &&
      cell.getFgColor() === id &&
      cell.getChars() === placeholder
    )
      width++;
    draw(tile, x, row, width);
    x += width - 1;
  }
}

export class VirtualImages {
  readonly tiles = new Map<number, Tile>();
  private surface?: HTMLCanvasElement;
  private geometry = "";

  clear() {
    this.tiles.clear();
    this.surface?.remove();
    this.surface = undefined;
    this.geometry = "";
  }

  render(
    term: Terminal,
    layer: HTMLDivElement,
    start = 0,
    end = term.rows - 1,
  ) {
    if (!this.tiles.size) return;
    const {
      cols,
      rows,
      buffer: { active },
    } = term;
    const width = layer.clientWidth,
      height = layer.clientHeight;
    if (!width || !height || !rows || !cols) return;
    // A single clipped surface for the viewport, never a canvas per cell.
    const scale = Math.min(
      1,
      Math.sqrt(2097152 / (width * height)),
      4096 / Math.max(width, height),
    );
    if (!this.surface) {
      this.surface = layer.ownerDocument.createElement("canvas");
      this.surface.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%";
      this.surface.dataset.kittyVirtual = "";
      layer.append(this.surface);
    }
    const surface = this.surface;
    const geometry = [cols, rows, width, height, active.viewportY].join("/");
    if (geometry !== this.geometry) {
      this.geometry = geometry;
      // Scrolling needs a full repaint, but resetting the backing store
      // on each new viewport discards a correctly sized canvas.
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if (surface.width !== w) surface.width = w;
      if (surface.height !== h) surface.height = h;
      start = 0;
      end = rows - 1;
    }
    const ctx = surface.getContext("2d");
    if (!ctx) return;
    const x = (column: number) => Math.round((column * surface.width) / cols);
    const y = (row: number) => Math.round((row * surface.height) / rows);
    ctx.clearRect(0, y(start), surface.width, y(end + 1) - y(start));
    ctx.fillStyle = term.options.theme?.background || "#000";
    for (let r = start; r <= end; r++) {
      const line = active.getLine(active.viewportY + r);
      if (!line) continue;
      visitKittyRow(
        line,
        this.tiles,
        ({ canvas, columns, rows }, col, row, count) => {
          const left = x(col),
            top = y(r),
            w = x(col + count) - left,
            h = y(r + 1) - top;
          ctx.fillRect(left, top, w, h);
          ctx.drawImage(
            canvas,
            0,
            (row * canvas.height) / rows,
            (count * canvas.width) / columns,
            canvas.height / rows,
            left,
            top,
            w,
            h,
          );
        },
      );
    }
  }
}
