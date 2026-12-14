import { ListSearchInput } from "../ListSearchInput";
import {
  forwardRef,
  RefObject,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "../Select/Select";

// ── Types ──────────────────────────────────────────────────────────────────

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
  /** Optional tint color applied when count > 0. Prefer palette tones
   *  (`'#1f8f4a'` / `var(--tone-green)` for running, `'#c8513b'` /
   *  `var(--tone-red)` for failed). Style Guide §Color §"Never invent
   *  a near-miss hex." */
  accent?: string;
  /** Rendered in place, but inert: no click, no hover, and never active — not
   *  as ink, and not as the underline, even if the controlled `filterValue`
   *  names it.
   *  For an option the UI is committed to and the backend cannot answer yet —
   *  showing it greyed states the intent, where hiding it would make the
   *  eventual arrival look like a new feature. Pair with `hint`, or the chip
   *  is simply dim with no reason given. */
  disabled?: boolean;
  /** Short superscript replacing `count` (e.g. "coming soon"), and the chip's
   *  native tooltip. Use for a state a number cannot express. */
  hint?: string;
}

export interface FilterBarProps {
  /**
   * Extra controls on the right, before sort.
   *
   * They belong INSIDE the bar because the bar's own row is what establishes
   * the baseline: it is `items-center`, while the bar's outer box adds bottom
   * padding for the rule beneath it. A control placed beside the whole
   * component centres against that padding too and sits visibly lower than the
   * search line — which is what a consumer discovers only after it ships, and
   * then patches with a negative margin. This slot is the alternative to that
   * patch.
   */
  rightControls?: ReactNode;
  /** Filter chips rendered on the left. First option is treated as "all". Omit to hide chips. */
  filters?: FilterOption[];
  filterValue?: string;
  onFilterChange?: (value: string) => void;

  /**
   * Keep the chip row visible while the search box has a query.
   *
   * By default a query replaces the chips with a compact token, which suits a
   * bar whose chips are only a way to narrow the same list. It does not suit
   * one whose chips carry COUNTS: those numbers answer "how much of this
   * search is active / disabled", so hiding them exactly when a search is
   * typed removes the answer at the moment it changes — and it also removes
   * the only way to switch filter without first clearing the query.
   *
   * Opt-in rather than the default, because the token is the right behaviour
   * for the bars that already have it and this is a per-consumer decision, not
   * a correction to make everywhere at once.
   *
   * With this on, the token is NOT rendered: the chip row already shows which
   * filter is selected, and drawing both would state the same fact twice with
   * two different controls for undoing it.
   */
  keepFiltersWhileSearching?: boolean;

  query: string;
  onQueryChange: (q: string) => void;
  placeholder?: string;
  searchRef?: RefObject<HTMLInputElement>;

  /** Sort dropdown rendered on the right. Omit to hide. */
  sortValue?: string;
  onSortChange?: (value: string) => void;
  sortOptions?: { value: string; label: string }[];

  className?: string;
}

// ── FilterChip ─────────────────────────────────────────────────────────────

const FilterChip = forwardRef<
  HTMLSpanElement,
  { option: FilterOption; active: boolean; onClick: () => void }
>(function FilterChip({ option, active, onClick }, ref) {
  const { label, count, accent, disabled, hint } = option;
  const isHot = !disabled && !!accent && (count ?? 0) > 0;
  // `hint` outranks `count`: an option that cannot be queried has no honest
  // number to show, so the slot states why instead of standing empty.
  //
  // `0` IS shown. Absent and zero are different answers — "no number is
  // available" versus "there are none" — and a consumer whose counts come from
  // a server has no way to express the second if this collapses it into the
  // first. Callers that would rather hide a zero can pass `undefined`; a caller
  // that wants to show one had no way to say so.
  const showCount = !hint && count !== undefined;

  // Hot chips force their accent color (status palette); inject it as a CSS var
  // so the Tailwind `text-[color:var(--chip-accent)]` arbitrary can pick it up.
  const cssVars: CSSProperties | undefined = isHot
    ? ({ "--chip-accent": accent } as CSSProperties)
    : undefined;

  return (
    <span
      ref={ref}
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled || undefined}
      title={hint}
      data-active={(active && !disabled) || undefined}
      data-hot={isHot || undefined}
      data-disabled={disabled || undefined}
      style={cssVars}
      className={cn(
        "group/chip inline-flex items-start gap-px cursor-pointer pb-[3px] font-uikit-mono tracking-uikit-snug",
        "transition-[color,opacity] duration-[160ms]",
        // Color: hot chips use injected --chip-accent; otherwise muted/ink by active.
        "text-uikit-muted data-[active]:text-uikit-ink",
        "data-[hot]:!text-[color:var(--chip-accent)]",
        // Weight: hot=600, normal=500.
        "font-medium data-[hot]:font-semibold",
        // Opacity: rest 0.7 (hot 0.95) → hover 0.9 → active 1.
        "opacity-70 hover:opacity-90 data-[active]:opacity-100",
        "data-[hot]:opacity-95",
        // Disabled keeps its place and its type — only the affordance goes.
        // Listed last so it wins over the hover/active opacities above.
        "data-[disabled]:!cursor-default data-[disabled]:!opacity-40",
      )}
    >
      <span className="text-uikit-11">{label}</span>
      {hint && (
        <sup className="text-[8px] font-medium leading-none align-top mt-1 ml-px tracking-uikit-snug whitespace-nowrap">
          {hint}
        </sup>
      )}
      {showCount && (
        <sup
          className={cn(
            "text-[8px] font-medium leading-none align-top mt-1 tracking-uikit-snug",
            "text-current opacity-100", // inherits color/opacity from parent chip
          )}
        >
          {count}
        </sup>
      )}
    </span>
  );
});

// ── FilterChipRow ──────────────────────────────────────────────────────────

function FilterChipRow({
  options,
  value,
  onChange,
}: {
  options: FilterOption[];
  value: string;
  onChange: (v: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const [bar, setBar] = useState({ left: 0, width: 0, ready: false });

  // Whether the CONTROLLED value happens to name an inert option. `disabled`
  // only stops this row from producing that value; nothing stops a caller from
  // passing it in, and the underline reads the value directly.
  const activeIsDisabled = options.some((o) => o.value === value && o.disabled);

  useLayoutEffect(() => {
    // An inert option is never underlined. Suppressing the chip's `data-active`
    // is not enough on its own: with the ink colour gone, the bar is the only
    // remaining signal of "active", so leaving it there says selected in the
    // one way still visible.
    //
    // Retired rather than merely left alone — an early `return` would strand it
    // under whichever chip was selected before, which is the same lie about a
    // different option.
    if (activeIsDisabled) {
      setBar((b) => (b.ready ? { ...b, ready: false } : b));
      return;
    }
    const el = itemRefs.current[value];
    const container = containerRef.current;
    if (!el || !container) return;
    const elRect = el.getBoundingClientRect();
    const cRect = container.getBoundingClientRect();
    setBar({
      left: elRect.left - cRect.left,
      width: elRect.width,
      ready: true,
    });
  }, [value, options.length, activeIsDisabled]);

  return (
    <div ref={containerRef} className="flex items-center gap-2 pr-2 relative">
      {options.map((opt) => (
        <FilterChip
          key={opt.value}
          ref={(el) => {
            itemRefs.current[opt.value] = el;
          }}
          option={opt}
          active={opt.value === value}
          onClick={() => {
            if (opt.disabled) return;
            onChange(opt.value);
          }}
        />
      ))}
      {/* Sliding underline — travels between chips */}
      <span
        aria-hidden
        className="absolute bottom-0 left-0 pointer-events-none h-px bg-uikit-ink"
        style={{
          width: bar.width,
          transform: `translateX(${bar.left}px)`,
          opacity: bar.ready ? 1 : 0,
          transition: bar.ready
            ? "transform 260ms cubic-bezier(.2,.7,.2,1), width 260ms cubic-bezier(.2,.7,.2,1)"
            : "none",
        }}
      />
    </div>
  );
}

// ── FilterSearchLine ───────────────────────────────────────────────────────

function FilterSearchLine({
  query,
  onQueryChange,
  searchRef,
  showChips,
  token,
  onClearToken,
  placeholder = "search",
}: {
  query: string;
  onQueryChange: (q: string) => void;
  searchRef?: RefObject<HTMLInputElement>;
  showChips: boolean;
  token: string | null;
  onClearToken: () => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-1 min-w-0 items-center gap-2">
      <ListSearchInput query={query} onQuery={onQueryChange} searchRef={searchRef}
        placeholder={placeholder} strongUnderline className="flex-1"
        hasLeadingContent={showChips}
        filter={token ? { label: token, onRemove: onClearToken } : undefined} />
      {query && <button type="button" onClick={() => onQueryChange("")}
        className="text-uikit-muted text-uikit-10">clear</button>}
    </div>
  );
}

// ── FilterBar ──────────────────────────────────────────────────────────────

export function FilterBar({
  rightControls,
  filters,
  filterValue,
  onFilterChange,
  keepFiltersWhileSearching = false,
  query,
  onQueryChange,
  placeholder = "search",
  searchRef,
  sortValue,
  onSortChange,
  sortOptions,
  className,
}: FilterBarProps) {
  const allValue = filters?.[0]?.value;
  const [focused, setFocused] = useState(false);
  const searching = focused || query.length > 0;
  // The chips step aside for the token, unless the consumer says they carry
  // something the token cannot: see `keepFiltersWhileSearching`.
  const showChips = !!filters?.length && (keepFiltersWhileSearching || !searching);
  const showToken =
    !!filters &&
    searching &&
    !keepFiltersWhileSearching &&
    !!filterValue &&
    filterValue !== allValue;
  const activeFilter = filters?.find((f) => f.value === filterValue);
  const tokenLabel = showToken
    ? (activeFilter?.label ?? filterValue ?? null)
    : null;

  return (
    <div className={cn("flex flex-col gap-3 pb-3.5 mb-1.5", className)}>
      <div className="flex items-center gap-4">
        {/* Left: chips (resting state) + search line */}
        <div className="flex items-center flex-1 min-w-0 relative"
          onFocusCapture={(event) => { if (event.target instanceof HTMLInputElement) setFocused(true); }}
          onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
          {showChips && (
            <FilterChipRow
              options={filters}
              value={filterValue ?? allValue ?? ""}
              onChange={(v) => onFilterChange?.(v)}
            />
          )}
          <FilterSearchLine
            query={query}
            onQueryChange={onQueryChange}
            searchRef={searchRef}
            showChips={showChips}
            token={tokenLabel}
            onClearToken={() => onFilterChange?.(allValue ?? "")}
            placeholder={placeholder}
          />
        </div>

        {/* Right: consumer controls, then sort — same row, same baseline. */}
        {rightControls}

        {sortOptions && sortOptions.length > 0 && (
          <Select
            value={sortValue ?? sortOptions[0].value}
            onValueChange={(v) => onSortChange?.(v)}
          >
            <SelectTrigger>
              <span className="opacity-65">↕</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}
