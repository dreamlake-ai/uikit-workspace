import { type TreeDataItem } from "../TreeView/types";

/** A timeline row contains one instant (`time`), a stream of instants
 *  (`eventTimes`), or an interval (`startTime` and `duration`). */
export type LogItemType = TreeDataItem & {
  etype: "task" | "attempt" | "info" | "step";
  icon?: "history" | "file-code" | "bot" | "check-circle" | "pause-circle";
  createTime?: number;
  startTime?: number;
  duration?: number;
  time?: number;
  /** Multiple instants on this row, in seconds. Takes priority over time and duration. */
  eventTimes?: readonly number[];
  color?:
    | "blue"
    | "green"
    | "orange"
    | "yellow"
    | "gray-light"
    | "gray-medium"
    | "purple"
    /** A status: the same colours as cards and connectors. A finished bar is neutral. */
    | "waiting"
    | "working"
    | "blocked"
    | "done"
    | "failed";
  isCollapsible?: boolean;
  hasStripes?: boolean;
  isHaltedStep?: boolean;
};

export interface LogItemWithMeta extends LogItemType {
  isLast: boolean;
  ancestors: LogItemType[];
}
