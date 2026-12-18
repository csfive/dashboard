import { useRef, useState, type CSSProperties } from "react";
import ArrowUpRight from "kubai-icons-react/line/icons/arrow-up-right";
import Folder from "kubai-icons-react/line/icons/folder";
import Sparkle from "kubai-icons-react/line/icons/sparkle";
import { formatDate, type Course, type CourseItem } from "../lib/data";
import type { Locale, getMessages } from "../lib/i18n";
import { tipHandle } from "../lib/tip";
import { cn } from "../lib/utils";
import { ChevronDown, CourseIcon, GitHubMark, TrophyMark } from "./Icons";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./ui/collapsible";
import { TooltipTrigger } from "./ui/tooltip";

type Messages = ReturnType<typeof getMessages>;

function statusDotTone(status: Course["status"]) {
  switch (status) {
    case "in-progress":
      return "bg-warning";
    case "paused":
      return "bg-muted-foreground/55";
    case "done":
      return "bg-success";
    default:
      return "bg-muted-foreground/30";
  }
}

function itemDotTone(state: CourseItem["state"]) {
  switch (state) {
    case "✅":
      return "h-1.5 bg-success";
    case "🚧":
      return "h-1.5 bg-warning";
    case "⏸️":
      return "h-1.5 bg-muted-foreground/55";
    case "⏭️":
      return "h-[1.5px] bg-muted-foreground/55";
    default:
      return "h-1.5 bg-transparent ring-[1.5px] ring-inset ring-muted-foreground/50";
  }
}

function segmentTone(state: CourseItem["state"]) {
  switch (state) {
    case "✅":
      return "bg-success";
    case "🚧":
      return "bg-warning";
    case "⏸️":
      return "bg-muted-foreground/35";
    default:
      return "bg-black/[0.07] dark:bg-white/[0.07]";
  }
}

function formatItemIndex(raw: string | undefined, fallbackIdx: number): string {
  const value = (raw || String(fallbackIdx)).trim();
  return /^\d$/.test(value) ? `0${value}` : value;
}

function ChapterTitle({ item, isSkip }: { item: CourseItem; isSkip: boolean }) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);

  const checkOverflow = () => {
    const el = textRef.current;
    if (!el) return;
    const next = el.scrollWidth > el.clientWidth + 1;
    if (next !== truncated) setTruncated(next);
  };

  const labelEl = (
    <span
      ref={textRef}
      className={cn(
        "min-w-0 truncate",
        isSkip && "line-through decoration-muted-foreground/45",
      )}
    >
      {item.label}
    </span>
  );

  if (item.topic_url) {
    return (
      <TooltipTrigger
        handle={tipHandle}
        payload={truncated ? { text: item.label } : undefined}
        onPointerEnter={checkOverflow}
        onFocus={checkOverflow}
        render={
          <a
            data-kubai-trigger=""
            href={item.topic_url}
            target="_blank"
            rel="noreferrer"
          />
        }
        className={cn(
          "group/topic inline-flex min-w-0 max-w-full justify-self-start items-center gap-1 py-1 transition-colors duration-150",
          isSkip
            ? "text-muted-foreground/80 [@media(hover:hover)_and_(pointer:fine)]:hover:text-muted-foreground"
            : "text-foreground",
        )}
      >
        {labelEl}
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover/topic:opacity-100 group-focus-visible/topic:opacity-100 motion-reduce:transition-none"
        >
          <ArrowUpRight
            size={12}
            strokeWidth={1.8}
            variant="outline"
            color="currentColor"
            trigger="parent"
          />
        </span>
      </TooltipTrigger>
    );
  }

  return (
    <TooltipTrigger
      handle={tipHandle}
      payload={truncated ? { text: item.label } : undefined}
      onPointerEnter={checkOverflow}
      onFocus={checkOverflow}
      render={<span />}
      className={cn(
        "inline-flex min-w-0 max-w-full justify-self-start",
        isSkip ? "text-muted-foreground/80" : "text-foreground",
      )}
    >
      {labelEl}
    </TooltipTrigger>
  );
}

export function CourseRow({
  course,
  locale,
  t,
  latestDay,
  open,
  nextOpen,
  dimmed,
  onOpenChange,
}: {
  course: Course;
  locale: Locale;
  t: Messages;
  latestDay?: string;
  open: boolean;
  nextOpen: boolean;
  dimmed: boolean;
  onOpenChange: (nextOpen: boolean) => void;
}) {
  const subtitle = locale === "en" && course.subtitle_en ? course.subtitle_en : course.subtitle;
  const isDone = course.status === "done";
  const visibleItems = course.items.filter((item) => item.state !== "⏭️");
  const current = visibleItems.find((item) => item.state === "🚧" || item.state === "⏸️");
  const nextText = isDone
    ? latestDay
      ? t.completedOn(formatDate(latestDay))
      : subtitle
    : current?.label ?? subtitle;

  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className={cn(
        "-mx-3 rounded-lg transition-colors duration-150 max-[720px]:-mx-2 not-last:after:mx-3 not-last:after:block not-last:after:h-px not-last:after:bg-border/50 not-last:after:transition-opacity not-last:after:duration-150 max-[720px]:not-last:after:mx-2",
        open && "bg-card",
        (open || nextOpen) && "not-last:after:opacity-0",
        dimmed && "opacity-75",
      )}
    >
      <CollapsibleTrigger
        type="button"
        className={cn(
          "group/row grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_36%_auto] items-center gap-x-6 rounded-lg px-3 py-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "max-[720px]:gap-x-4 max-[720px]:px-2 max-[600px]:grid-cols-[minmax(0,1fr)_auto] max-[600px]:gap-x-2",
          !open && "hover:bg-accent",
        )}
      >
        <div className="flex min-w-0 items-center gap-3 max-[720px]:gap-2">
          <CourseIcon repo={course.repo} />
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-display text-base leading-snug font-semibold tracking-[-0.015em]">
                {course.title}
              </span>
              {isDone ? (
                <span className="inline-flex items-center" aria-label={t.courseStatus(course.status)}>
                  <TrophyMark />
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
                  <i
                    aria-hidden="true"
                    className={cn("size-1.5 rounded-full", statusDotTone(course.status))}
                  />
                  {t.courseStatus(course.status)}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground tabular-nums">
              {nextText}
            </p>
          </div>
        </div>

        <div className="min-w-0 max-[600px]:order-last max-[600px]:col-span-full max-[600px]:mt-1.5 max-[600px]:pl-8">
          <div
            className="flex h-4 w-full items-center gap-[3px]"
            aria-label={t.progressAria(course.title, course.done, course.total)}
          >
            {visibleItems.map((it, idx) => {
              const segTip = `${it.index ? it.index + " · " : ""}${it.label} · ${t.itemState(it.state)}`;
              return (
                <TooltipTrigger
                  key={idx}
                  render={<span />}
                  handle={tipHandle}
                  payload={{ text: segTip }}
                  className={cn(
                    "h-2.5 flex-1 rounded-[1px] max-[720px]:h-2",
                    isDone && "completed-segment",
                    segmentTone(it.state),
                  )}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 whitespace-nowrap font-sans tabular-nums max-[720px]:gap-0">
          <span className="grid grid-cols-[auto_12px_18px] items-baseline text-xs leading-none text-muted-foreground">
            <b
              className={cn(
                "min-w-[2ch] text-right text-base leading-none font-semibold",
                isDone ? "text-success-foreground" : "text-foreground",
              )}
            >
              {course.done}
            </b>
            <span className="text-center text-muted-foreground/85">/</span>
            <span>{course.total}</span>
          </span>
          <ChevronDown open={open} />
        </div>
      </CollapsibleTrigger>

      <CollapsiblePanel className="px-3 max-[720px]:px-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border py-2.5">
          <span className="text-xs text-muted-foreground">
            {nextText !== subtitle ? subtitle : latestDay && t.latestCommit(formatDate(latestDay))}
          </span>
          <div className="flex shrink-0 items-center gap-3.5 whitespace-nowrap text-xs text-muted-foreground">
            {course.notes_url && (
              <a
                data-kubai-trigger=""
                href={course.notes_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                {t.notes}
                <ArrowUpRight
                  size={13}
                  strokeWidth={1.8}
                  variant="outline"
                  color="currentColor"
                  trigger="parent"
                />
              </a>
            )}
            <a
              href={course.repo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <GitHubMark />
              {t.repo}
            </a>
          </div>
        </div>

        <ol
          role="list"
          style={{ "--chapter-rows": Math.ceil(course.items.length / 2) } as CSSProperties}
          className="grid grid-flow-col grid-cols-2 grid-rows-[repeat(var(--chapter-rows),auto)] gap-x-10 gap-y-0.5 pt-0.5 pb-3.5 font-sans text-[13px] leading-5 tabular-nums max-[720px]:grid-flow-row max-[720px]:grid-cols-1 max-[720px]:grid-rows-none"
        >
          {course.items.map((item, idx) => {
            const codeLabel = [t.code, item.label, item.code].filter(Boolean).join(" · ");
            const isSkip = item.state === "⏭️";
            const idxText = formatItemIndex(item.index, idx);
            const isNumericIdx = /^\d+$/.test(idxText);
            return (
              <li
                key={item.index || idx}
                className="grid min-h-8 min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1.5 pointer-coarse:min-h-10"
              >
                <span className="inline-flex shrink-0 items-center gap-1.5">
                  <i
                    aria-hidden="true"
                    className={cn("w-1.5 shrink-0 rounded-full", itemDotTone(item.state))}
                  />
                  <span
                    className={cn(
                      "inline-flex w-4 items-center justify-center font-mono text-[11px] text-muted-foreground",
                      isSkip && "opacity-60",
                    )}
                  >
                    {isNumericIdx ? (
                      idxText
                    ) : (
                      <Sparkle
                        size={12}
                        strokeWidth={1.8}
                        variant="outline"
                        color="currentColor"
                        trigger="none"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </span>
                <ChapterTitle item={item} isSkip={isSkip} />
                {item.code_url ? (
                  <a
                    data-kubai-trigger=""
                    href={item.code_url}
                    aria-label={codeLabel}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 pl-2 font-mono text-xs text-muted-foreground transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                  >
                    <Folder
                      size={14}
                      strokeWidth={1.75}
                      variant="outline"
                      color="currentColor"
                      trigger="parent"
                      aria-hidden="true"
                      className="shrink-0"
                    />
                    <span>{item.code || t.code}</span>
                  </a>
                ) : (
                  <span className="shrink-0 pl-2 text-xs text-muted-foreground/75">
                    {t.itemState(item.state)}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </CollapsiblePanel>
    </Collapsible>
  );
}
