import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CornerUpLeft, X } from "lucide-react";
import { NumberPairHead } from "../NumberPair";
import { TreeSearchBar } from "../TreeView/TreeSearchBar";
import { SignalTreeRow } from "./SignalTreeRow";
import { useWaterfallTree } from "./hooks/useWaterfallTree";
import {
  signalTree,
  defaultExpanded,
  projectSignals,
  matchSignalNode,
} from "./signalTree";
import {
  sharedTopicPath,
  type WaterfallGroup,
  type WaterfallSignal,
} from "./signals";
import {
  WaterfallPanel,
  safeDuration,
  type WaterfallTimeProps,
} from "./WaterfallPanel";

export interface WaterfallCurvesProps extends WaterfallTimeProps {
  signals: readonly WaterfallSignal[];
  groups?: readonly WaterfallGroup[];
  readings?: boolean;
  tall?: boolean;
  searchable?: boolean;
  /** Keep query, axis selection and open branches while the view is away. */
  hidden?: boolean;
  className?: string;
  "aria-label"?: string;
}

const noGroups: readonly WaterfallGroup[] = [];

/** Search and compare measured and commanded samples, with no transport or phase controls. */
export function WaterfallCurves({
  signals,
  groups = noGroups,
  readings = true,
  tall = false,
  searchable = true,
  hidden = false,
  ...panel
}: WaterfallCurvesProps) {
  const search = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const chooseAxis = useCallback(
    (id: string, key: string) =>
      setChosen((before) => ({ ...before, [id]: key })),
    [],
  );
  const prefix = useMemo(() => sharedTopicPath(signals), [signals]);
  const nodes = useMemo(
    () => (hidden ? [] : signalTree(signals, groups)),
    [hidden, signals, groups],
  );
  const {
    visibleData: rows,
    expandedItems,
    toggleItem,
    renderLabel,
    hasActiveSearch,
    searchProps,
  } = useWaterfallTree({
    data: nodes,
    searchable,
    defaultExpanded,
    matchItem: matchSignalNode,
    project: projectSignals,
  });
  const last = useMemo(
    () => new Set(rows.filter((n) => n.isLast).map((n) => n.id)),
    [rows],
  );
  const [solo, setSolo] = useState<string>();
  const focused = rows.find((row) => row.id === solo);
  const windowRef = useRef<HTMLDivElement>(null);
  const [branchId, setBranch] = useState<string | null>(null);
  const origin = useRef({ scroll: 0, id: "" });
  const restore = useRef<"entry" | "branch" | null>(null);
  const find = (id?: string | null) => rows.find((item) => item.id === id);
  const branch = focused
    ? find(focused.parentId)
    : branchId && expandedItems.has(branchId)
      ? find(branchId)
      : undefined;
  const label = (node: typeof branch) =>
    node?.label.replaceAll(" · ", " ") ?? "";
  const root = prefix || "All signals";
  const parent = focused ? branch : find(branch?.parentId);
  const destination = label(parent) || root;
  const path = parent ? (prefix || "") + label(parent) + "/" : root;
  const back = () => {
    if (focused) {
      restore.current = "entry";
      setSolo(undefined);
    } else if (branch) {
      origin.current.id = branch.id;
      restore.current = "branch";
      toggleItem(branch.id);
      setBranch(branch.parentId);
    }
  };
  function focus(id: string) {
    if (focused) return back();
    origin.current = { scroll: windowRef.current?.scrollTop ?? 0, id };
    setBranch(find(id)?.parentId ?? null);
    setSolo(id);
  }
  function toggle(id: string) {
    setBranch(expandedItems.has(id) ? (find(id)?.parentId ?? null) : id);
    toggleItem(id);
  }
  useLayoutEffect(() => {
    const host = windowRef.current;
    if (!host) return;
    if (focused) {
      host.scrollTop = 0;
      host
        .querySelector<HTMLButtonElement>(".wf-back")
        ?.focus({ preventScroll: true });
    } else if (restore.current) {
      const entry = restore.current === "entry";
      restore.current = null;
      if (entry) host.scrollTop = origin.current.scroll;
      const index = rows.findIndex((item) => item.id === origin.current.id);
      const row = host.querySelectorAll("[data-tree-row]")[index];
      const button = row?.querySelector<HTMLButtonElement>(
        entry ? ".wf-solo" : ".wf-disclosure",
      );
      button?.focus({ preventScroll: true });
      if (!entry) button?.scrollIntoView?.({ block: "nearest" });
    }
  }, [solo, branchId, hidden]);
  if (hidden) return null;
  const { isRegexValid, searchResultsCount, searchQuery } = searchProps;
  function setSearchQuery(query: string) {
    setSolo(undefined);
    setBranch(null);
    searchProps.setSearchQuery(query);
  }
  const summary = !isRegexValid
    ? "Invalid pattern"
    : hasActiveSearch
      ? searchResultsCount + (searchResultsCount === 1 ? " match" : " matches")
      : "Signals";
  const header = (
    <div className="wf-column wf-head" data-waterfall-entries="">
      {searchable ? (
        <div
          className="wf-search"
          onKeyDown={(e) => {
            if (e.key === "Escape" && searchQuery) {
              e.preventDefault();
              e.stopPropagation();
              setSearchQuery("");
            }
          }}
        >
          <TreeSearchBar
            {...searchProps}
            setSearchQuery={setSearchQuery}
            inputRef={search}
            inputLabel="Search topics"
            className="wf-query"
            showResultCount={false}
          />
          {searchQuery && (
            <span className="wf-match" role="status">
              {summary}
            </span>
          )}
          {searchQuery && (
            <button
              className="wf-tool"
              type="button"
              aria-label="Clear filter"
              onClick={() => {
                search.current?.focus();
                setSearchQuery("");
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      ) : (
        <span className="wf-prefix" title={summary}>
          {summary}
        </span>
      )}
      {readings && <NumberPairHead label="" variant="insert" />}
    </div>
  );
  return (
    <WaterfallPanel
      {...panel}
      windowRef={windowRef}
      view="curves"
      tall={tall}
      readings={readings}
      header={header}
      empty={!rows.length}
    >
      {(at) =>
        rows.length ? (
          <>
            {focused || branch ? (
              <div className="wf-prefix-row" data-waterfall-prefix="">
                <button
                  type="button"
                  className="wf-back wf-column"
                  aria-label={"Back to " + destination}
                  title={"Back to " + path}
                  onClick={back}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      e.preventDefault();
                      back();
                    }
                  }}
                >
                  <CornerUpLeft size={12} aria-hidden="true" />
                  <span>
                    {parent && prefix ? (
                      <>
                        <span className="wf-back-root">{prefix}</span>
                        {label(parent)}/
                      </>
                    ) : (
                      path
                    )}
                  </span>
                </button>
              </div>
            ) : (
              prefix && (
                <div className="wf-prefix-row" data-waterfall-prefix="">
                  <span className="wf-column wf-prefix" title={prefix}>
                    {prefix}
                  </span>
                </div>
              )
            )}
            {(focused ? [focused] : rows).map((node) => (
              <SignalTreeRow
                key={node.id}
                node={node}
                focused={!!focused}
                focus={focus}
                last={last}
                expanded={expandedItems.has(node.id)}
                toggle={toggle}
                highlight={renderLabel}
                at={at}
                duration={safeDuration(panel.duration) || 1}
                readings={readings}
                selection={
                  node.kind !== "group" ? chosen[node.row.id] : undefined
                }
                onAxis={chooseAxis}
              />
            ))}
          </>
        ) : (
          <div className="wf-empty" role="status">
            {hasActiveSearch
              ? isRegexValid
                ? "No matching signals"
                : "Check your regular expression"
              : "No samples"}
          </div>
        )
      }
    </WaterfallPanel>
  );
}
