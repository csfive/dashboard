import ChevronDownIcon from "kubai-icons-react/line/icons/chevron-down";
import Terminal from "kubai-icons-react/line/icons/terminal";
import { cn } from "../lib/utils";

export function BrandLogo() {
  return (
    <span
      aria-hidden="true"
      className="-mx-[3px] size-6 shrink-0 bg-success-foreground"
      style={{ mask: "url('/logo.svg') center / contain no-repeat" }}
    />
  );
}

export function CourseIcon({ repo }: { repo: string }) {
  const renderPixelIcon = () => {
    switch (repo) {
      case "CS50-2D":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              fill="currentColor"
              d="M3 4h10v1h1v1h1v4h-1v2h-1v1h-2v-1h-1v-1H6v1H5v1H3v-1H2v-2H1V6h1V5h1z"
            />
            <path fill="var(--background)" d="M4 6h1v3H4zM3 7h3v1H3z" />
            <path fill="var(--success)" d="M12 6h1v1h-1z" />
            <path fill="var(--warning)" d="M10 8h1v1h-1z" />
          </svg>
        );
      case "missing-semester":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              className="fill-teal-500 dark:fill-teal-400"
              d="M6 2h3v1h1v1H9v1h3v3h1V7h1v1h1v3h-1v1h-1v-1h-1v3H3v-3h2V8H3V5h3V4H5V3h1z"
            />
            <path fill="#fff" opacity=".25" d="M4 6h5v1H4zM6 3h2v1H6z" />
          </svg>
        );
      case "CS50P":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              className="fill-emerald-600 dark:fill-emerald-400"
              d="M9 3h4v3H9zM5 4h4v2H5zM4 5h2v4H4zM5 8h6v2H5zM10 9h2v4h-2zM3 12h8v2H3zM2 13h1v1H2z"
            />
            <path fill="var(--background)" d="M11 4h1v1h-1z" />
            <path fill="var(--warning)" d="M13 4h2v1h-2z" />
          </svg>
        );
      case "CS50x":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              className="fill-amber-400 dark:fill-amber-300"
              d="M7 2h4v1h1v4h-1v1h1v4h-1v1H4v-1H3V9H2V7h2v1h1V7h1V3h1z"
            />
            <path className="fill-amber-600/35 dark:fill-amber-500/35" d="M5 9h4v2H5z" />
            <path fill="var(--background)" d="M10 4h1v1h-1z" />
            <path className="fill-amber-600 dark:fill-amber-500" d="M12 5h3v1h-1v1h-2z" />
          </svg>
        );
      default:
        return <Terminal size={24} strokeWidth={1.75} variant="outline" color="currentColor" trigger="none" />;
    }
  };

  return (
    <span
      className="inline-flex size-7 shrink-0 items-center justify-center text-foreground/75 max-[720px]:size-6"
      aria-hidden="true"
    >
      {renderPixelIcon()}
    </span>
  );
}

export function GitHubMark() {
  return (
    <svg
      className="block shrink-0 -translate-y-[0.5px]"
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

export function TrophyMark() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
      <path fill="#D8890A" d="M0 2h4v1H1v2h1v1h2v1H1V6H0zM10 2h4v4h-1v1h-3V6h2V5h1V3h-3zM6 8h2v3H6zM3 12h8v1H3z" />
      <path fill="#FBBE24" d="M3 1h8v6h-1v1H9v1H5V8H4V7H3zM5 11h4v1H5z" />
      <path fill="#FFF3AF" d="M4 2h5v1H5v3H4z" />
    </svg>
  );
}

export function ChevronDown({ open }: { open: boolean }) {
  return (
    <span
      className={cn(
        "ml-2 inline-flex shrink-0 text-muted-foreground transition-[transform,color] duration-200 ease-out motion-reduce:transition-none",
        "[@media(hover:hover)_and_(pointer:fine)]:group-hover/row:text-foreground",
        open && "rotate-180 text-foreground",
      )}
      aria-hidden="true"
    >
      <ChevronDownIcon size={14} strokeWidth={1.75} variant="outline" color="currentColor" trigger="none" />
    </span>
  );
}
