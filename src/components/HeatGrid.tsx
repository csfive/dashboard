import { formatDate, HEAT_WEEKS } from "../lib/data";
import { tipHandle } from "../lib/tip";
import { cn } from "../lib/utils";
import { TooltipTrigger } from "./ui/tooltip";

export const HEAT_CELL_BG = [
  "bg-(--heat-0)",
  "bg-(--heat-1)",
  "bg-(--heat-2)",
  "bg-(--heat-3)",
  "bg-(--heat-4)",
] as const;

export function HeatGrid({
  days,
  startMs,
  maxDay,
  ariaLabel,
  monthLabel,
  commitTip,
}: {
  days: Record<string, number>;
  startMs: number;
  maxDay: string;
  ariaLabel: string;
  monthLabel: (monthIdx: number) => string;
  commitTip: (dayStr: string, n: number) => string;
}) {
  const cols: { month: string; cells: ({ key: string; n: number } | null)[] }[] = [];
  let prevMonth = -1;

  for (let col = 0; col < HEAT_WEEKS; col++) {
    const colStart = new Date(startMs + col * 7 * 86400000);
    const m = colStart.getUTCMonth();
    const label = m !== prevMonth ? monthLabel(m) : "";
    prevMonth = m;

    const cells: ({ key: string; n: number } | null)[] = [];
    for (let row = 0; row < 7; row++) {
      const dt = new Date(startMs + (col * 7 + row) * 86400000);
      const key = dt.toISOString().slice(0, 10);
      cells.push(key > maxDay ? null : { key, n: days[key] || 0 });
    }
    cols.push({ month: label, cells });
  }

  return (
    <div className="w-full" role="group" aria-label={ariaLabel}>
      <div className="mb-1.5 grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5 text-xs text-muted-foreground tabular-nums max-[720px]:gap-0.5 max-[720px]:text-[11px]">
        {cols.map((c, i) => (
          <span
            key={i}
            className={cn(
              "whitespace-nowrap",
              i >= HEAT_WEEKS - 2 && "justify-self-end",
              i === 0 && (cols[1]?.month || cols[2]?.month) && "invisible",
              i === HEAT_WEEKS - 1 && cols[i - 4]?.month && "max-[440px]:invisible",
            )}
          >
            {c.month}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5 max-[720px]:gap-0.5">
        {cols.map((c, ci) => (
          <div key={ci} className="grid grid-rows-7 gap-1.5 max-[720px]:gap-0.5">
            {c.cells.map((cell, ri) => {
              if (!cell) {
                return (
                  <span
                    key={ri}
                    aria-hidden="true"
                    className="block aspect-square w-full rounded-[3px] bg-transparent max-[720px]:rounded-[2px]"
                  />
                );
              }
              const lv =
                cell.n === 0 ? 0 : cell.n === 1 ? 1 : cell.n <= 3 ? 2 : cell.n <= 6 ? 3 : 4;
              const text = commitTip(formatDate(cell.key), cell.n);
              return (
                <TooltipTrigger
                  key={ri}
                  type="button"
                  handle={tipHandle}
                  payload={{ text, mono: true }}
                  closeOnClick={false}
                  aria-label={text}
                  className={cn(
                    "block aspect-square w-full cursor-default rounded-[3px] transition-colors duration-150 ease-out max-[720px]:rounded-[2px] motion-reduce:duration-0",
                    "focus-visible:outline-[1.5px] focus-visible:outline-offset-[1px] focus-visible:outline-foreground",
                    "data-popup-open:outline-[1.5px] data-popup-open:outline-offset-[1px] data-popup-open:outline-foreground",
                    "[@media(hover:hover)_and_(pointer:fine)]:hover:outline-[1.5px] [@media(hover:hover)_and_(pointer:fine)]:hover:outline-offset-[1px] [@media(hover:hover)_and_(pointer:fine)]:hover:outline-foreground",
                    HEAT_CELL_BG[lv],
                  )}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
