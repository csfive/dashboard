import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

type TipSide = "top" | "bottom";

type TipState = {
  target: HTMLElement;
  content: string;
  side: TipSide;
  mono: boolean;
};

type TooltipContextValue = {
  activeTarget: HTMLElement | null;
  show: (target: HTMLElement, content: string, opts?: { side?: TipSide; mono?: boolean }) => void;
  toggle: (target: HTMLElement, content: string, opts?: { side?: TipSide; mono?: boolean }) => void;
  hide: (target?: HTMLElement) => void;
  isRecentTouch: () => boolean;
};

const TooltipContext = createContext<TooltipContextValue | null>(null);

export function TooltipProvider({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<TipState | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; placed: TipSide } | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const lastTouchRef = useRef(0);

  const isRecentTouch = useCallback(() => Date.now() - lastTouchRef.current < 500, []);

  const show = useCallback(
    (target: HTMLElement, content: string, opts?: { side?: TipSide; mono?: boolean }) => {
      if (!content) return;
      setTip({
        target,
        content,
        side: opts?.side ?? "top",
        mono: opts?.mono ?? false,
      });
    },
    [],
  );

  const toggle = useCallback(
    (target: HTMLElement, content: string, opts?: { side?: TipSide; mono?: boolean }) => {
      if (!content) return;
      setTip((prev) =>
        prev?.target === target
          ? null
          : {
              target,
              content,
              side: opts?.side ?? "top",
              mono: opts?.mono ?? false,
            },
      );
    },
    [],
  );

  const hide = useCallback((target?: HTMLElement) => {
    setTip((prev) => (!target || prev?.target === target ? null : prev));
  }, []);

  useEffect(() => {
    const onTouchStart = () => {
      lastTouchRef.current = Date.now();
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => window.removeEventListener("touchstart", onTouchStart);
  }, []);

  useEffect(() => {
    if (!tip) {
      setPos(null);
      return;
    }
    const dismiss = () => setTip(null);
    const onDocPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && tip.target.contains(e.target)) return;
      setTip(null);
    };
    window.addEventListener("scroll", dismiss, { passive: true, capture: true });
    window.addEventListener("resize", dismiss, { passive: true });
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => {
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
      document.removeEventListener("pointerdown", onDocPointerDown);
    };
  }, [tip]);

  useLayoutEffect(() => {
    if (!tip || !tipRef.current) return;
    const rect = tip.target.getBoundingClientRect();
    const tipRect = tipRef.current.getBoundingClientRect();
    const margin = 8;
    const gap = 8;

    let placed: TipSide = tip.side;
    if (placed === "top" && rect.top - tipRect.height - gap < margin) {
      placed = "bottom";
    } else if (
      placed === "bottom" &&
      rect.bottom + tipRect.height + gap > window.innerHeight - margin
    ) {
      placed = "top";
    }

    const rawLeft = rect.left + rect.width / 2;
    const minLeft = margin + tipRect.width / 2;
    const maxLeft = Math.max(minLeft, window.innerWidth - margin - tipRect.width / 2);
    const left = Math.min(Math.max(rawLeft, minLeft), maxLeft);
    const top = placed === "top" ? rect.top - gap : rect.bottom + gap;

    setPos({ left, top, placed });
  }, [tip]);

  return (
    <TooltipContext.Provider
      value={{ activeTarget: tip?.target ?? null, show, toggle, hide, isRecentTouch }}
    >
      {children}
      {tip &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            className={
              "ui-tip" +
              (tip.mono ? " mono" : "") +
              (pos ? " ready " + pos.placed : "")
            }
            style={
              pos
                ? { left: `${pos.left}px`, top: `${pos.top}px` }
                : { left: "-9999px", top: "-9999px" }
            }
          >
            {tip.content}
          </div>,
          document.body,
        )}
    </TooltipContext.Provider>
  );
}

export function useTooltip() {
  const ctx = useContext(TooltipContext);
  if (!ctx) throw new Error("useTooltip must be used inside TooltipProvider");
  return ctx;
}

export function Tooltip({
  content,
  side = "top",
  mono = false,
  tapToToggle = false,
  children,
}: {
  content: string;
  side?: TipSide;
  mono?: boolean;
  tapToToggle?: boolean;
  children: ReactNode;
}) {
  const { show, toggle, hide, isRecentTouch } = useTooltip();

  return (
    <span
      className="tip-anchor"
      onMouseEnter={(e) => {
        if (!isRecentTouch()) show(e.currentTarget, content, { side, mono });
      }}
      onMouseLeave={(e) => hide(e.currentTarget)}
      onFocus={(e) => {
        if (e.target instanceof HTMLElement && e.target.matches(":focus-visible")) {
          show(e.currentTarget, content, { side, mono });
        }
      }}
      onBlur={(e) => hide(e.currentTarget)}
      onClick={
        tapToToggle
          ? (e) => {
              if (isRecentTouch()) {
                e.stopPropagation();
                toggle(e.currentTarget, content, { side, mono });
              }
            }
          : undefined
      }
    >
      {children}
    </span>
  );
}
