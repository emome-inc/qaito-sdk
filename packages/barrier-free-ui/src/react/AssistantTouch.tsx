"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type AssistantTouchKind = "select" | "tab" | "press" | "type";

type Shown = { el: HTMLElement; kind: AssistantTouchKind; seq: number; rect: { top: number; left: number; width: number; height: number; radius: string } };

const DEFAULT_MS: Record<AssistantTouchKind, number> = { select: 1200, tab: 1200, press: 900, type: 1600 };

export function useAssistantTouch(): {
  touch: (el: HTMLElement | null, opts: { kind: AssistantTouchKind; say?: string; ms?: number }) => void;
  clear: () => void;
  layer: ReactNode;
} {
  const [shown, setShown] = useState<Shown | null>(null);
  const [said, setSaid] = useState("");
  const [host, setHost] = useState<HTMLElement | null>(null);
  const seq = useRef(0);
  const timer = useRef(0);
  const frame = useRef(0);

  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    window.cancelAnimationFrame(frame.current);
    setShown(null);
  }, []);

  const touch = useCallback(
    (el: HTMLElement | null, opts: { kind: AssistantTouchKind; say?: string; ms?: number }) => {
      window.clearTimeout(timer.current);
      window.cancelAnimationFrame(frame.current);
      if (!el || !el.isConnected) {
        setShown(null);
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
      setHost((el.closest(".bf-root, [class*='bf-theme-']") as HTMLElement | null) ?? document.body);
      if (opts.say) setSaid(opts.say);
      const n = ++seq.current;
      const follow = () => {
        if (!el.isConnected) {
          setShown(null);
          return;
        }
        const r = el.getBoundingClientRect();
        setShown({
          el,
          kind: opts.kind,
          seq: n,
          rect: { top: r.top, left: r.left, width: r.width, height: r.height, radius: getComputedStyle(el).borderRadius || "0px" },
        });
        frame.current = window.requestAnimationFrame(follow);
      };
      frame.current = window.requestAnimationFrame(follow);
      timer.current = window.setTimeout(() => {
        window.cancelAnimationFrame(frame.current);
        setShown((s) => (s && s.seq === n ? null : s));
      }, opts.ms ?? DEFAULT_MS[opts.kind]);
    },
    [],
  );

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.cancelAnimationFrame(frame.current);
    },
    [],
  );

  const layer =
    host === null
      ? null
      : createPortal(
          <>
            {shown ? (
              <span
                key={shown.seq}
                className="bf-assistant-touch"
                data-kind={shown.kind}
                aria-hidden="true"
                style={{
                  top: shown.rect.top - 3,
                  left: shown.rect.left - 3,
                  width: shown.rect.width + 6,
                  height: shown.rect.height + 6,
                  borderRadius: shown.rect.radius,
                }}
              />
            ) : null}
            <span className="bf-assistant-touch__say" role="status" aria-live="polite">
              {said}
            </span>
          </>,
          host,
        );

  return { touch, clear, layer };
}
