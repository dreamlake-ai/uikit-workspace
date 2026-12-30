import { memo } from "react";
import { type LogItemWithMeta } from "./types";
import { cn } from "../../lib/utils";

interface LeftWedgeProps {
  item: LogItemWithMeta;
  classes: Record<string, string>;
  viewStart: number;
  index: number;
}

interface RightWedgeProps {
  item: LogItemWithMeta;
  classes: Record<string, string>;
  viewEnd: number;
  index: number;
}

const isLeft = (item: LogItemWithMeta, viewStart: number) =>
  (item.startTime !== undefined &&
    item.duration !== undefined &&
    item.startTime + item.duration < viewStart) ||
  (item.time !== undefined && item.time < viewStart);
const isRight = (item: LogItemWithMeta, viewEnd: number) =>
  (item.startTime !== undefined && item.startTime > viewEnd) ||
  (item.time !== undefined && item.time > viewEnd);

export const LeftWedge = memo(
  function LeftWedge({ item, classes, viewStart }: LeftWedgeProps) {
    const isOffscreenLeft = isLeft(item, viewStart);

    return (
      <div
        key={`left-wedge=${item.id}`}
        className={cn(
          "relative flex h-[32px] w-0 flex-row justify-items-center",
        )}
      >
        {isOffscreenLeft && item.color ? (
          <div
            className={cn(
              "my-auto border-y-[6px] border-r-[5px] border-y-transparent",
              classes[item.color],
            )}
          />
        ) : null}
      </div>
    );
  },
  (a, b) =>
    a.item.color === b.item.color &&
    a.classes === b.classes &&
    isLeft(a.item, a.viewStart) === isLeft(b.item, b.viewStart),
);

export const RightWedge = memo(
  function RightWedge({ item, classes, viewEnd }: RightWedgeProps) {
    const isOffscreenRight = isRight(item, viewEnd);

    return (
      <div
        key={`right-wedge=${item.id}`}
        className={cn(
          "relative flex h-[32px] w-0 flex-row justify-items-center",
        )}
      >
        {isOffscreenRight && item.color ? (
          <div
            className={cn(
              "my-auto border-y-[6px] border-l-[5px] border-y-transparent",
              classes[item.color],
            )}
          />
        ) : null}
      </div>
    );
  },
  (a, b) =>
    a.item.color === b.item.color &&
    a.classes === b.classes &&
    isRight(a.item, a.viewEnd) === isRight(b.item, b.viewEnd),
);
