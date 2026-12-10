"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type AssistantCursorMode = "move" | "press" | "type" | "point";

type Pos = { x: number; y: number };
type Ring = { top: number; left: number; width: number; height: number; radius: string };

/** 動く時間（ms） */
export const ASSISTANT_CURSOR_MOVE_MS = 360;
const PRESS_MS = 320;

function reduceMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** カーソルの先を置く所（小さい物は真ん中・横に長い欄は左寄り） */
export function cursorAnchor(r: { left: number; top: number; width: number; height: number }): Pos {
  const x = r.width > 200 ? r.left + 24 : r.left + r.width / 2;
  return { x: Math.round(x), y: Math.round(r.top + r.height / 2) };
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal?.aborted) return resolve();
    const t = window.setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      window.clearTimeout(t);
      resolve();
    });
  });

export type AssistantCursor = {
  /** 目当てへ動く（見える所へ送ってから）。動き終えたら解ける */
  moveTo: (el: HTMLElement, opts?: { signal?: AbortSignal }) => Promise<void>;
  /** 押す印（小さな波）。押すのは呼ぶ側 */
  press: (opts?: { signal?: AbortSignal }) => Promise<void>;
  /** 打っている間の印 */
  setTyping: (on: boolean) => void;
  /** 押さない物を指して止まる（囲み + 短い文）。hide か次の moveTo まで残る */
  point: (el: HTMLElement, say: string, opts?: { signal?: AbortSignal }) => Promise<void>;
  /** 消す */
  hide: () => void;
  layer: ReactNode;
};

export function useAssistantCursor({ name, badgeSrc }: { name: string; badgeSrc?: string }): AssistantCursor {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const [animate, setAnimate] = useState(false);
  const [mode, setMode] = useState<AssistantCursorMode>("move");
  const [ring, setRing] = useState<Ring | null>(null);
  const [say, setSay] = useState("");
  const [pressSeq, setPressSeq] = useState(0);
  const [arriveSeq, setArriveSeq] = useState(0);
  const target = useRef<HTMLElement | null>(null);
  const withRing = useRef(false);
  const frame = useRef(0);
  const posRef = useRef<Pos | null>(null);

  const follow = useCallback(() => {
    window.cancelAnimationFrame(frame.current);
    const tick = () => {
      const el = target.current;
      if (!el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      const p = cursorAnchor(r);
      const prev = posRef.current;
      if (!prev || prev.x !== p.x || prev.y !== p.y) {
        posRef.current = p;
        setPos(p);
      }
      if (withRing.current) setRing({ top: r.top, left: r.left, width: r.width, height: r.height, radius: getComputedStyle(el).borderRadius || "0px" });
      frame.current = window.requestAnimationFrame(tick);
    };
    frame.current = window.requestAnimationFrame(tick);
  }, []);

  const start = useCallback((el: HTMLElement) => {
    setHost((el.closest("dialog[open]") as HTMLElement | null) ?? (el.closest(".bf-root, [class*='bf-theme-']") as HTMLElement | null) ?? document.body);
    if (posRef.current === null) {
      const face = document.querySelector<HTMLElement>(".bf-assistant__face")?.getBoundingClientRect();
      const p = face ? { x: Math.round(face.left + face.width / 2), y: Math.round(face.top + face.height / 3) } : { x: window.innerWidth - 60, y: window.innerHeight - 80 };
      posRef.current = p;
      setPos(p);
    }
  }, []);

  const moveTo = useCallback(
    async (el: HTMLElement, opts: { signal?: AbortSignal } = {}) => {
      if (opts.signal?.aborted || !el.isConnected) return;
      window.cancelAnimationFrame(frame.current);
      const reduce = reduceMotion();
      start(el);
      setMode("move");
      setSay("");
      withRing.current = reduce;
      if (!reduce) setRing(null);
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
      await new Promise<void>((r) => window.requestAnimationFrame(() => r()));
      target.current = el;
      setAnimate(!reduce);
      const p = cursorAnchor(el.getBoundingClientRect());
      posRef.current = p;
      setPos(p);
      if (reduce) setRing(ringOf(el));
      await sleep(reduce ? 120 : ASSISTANT_CURSOR_MOVE_MS + 20, opts.signal);
      setAnimate(false);
      if (!reduce) setArriveSeq((n) => n + 1);
      follow();
    },
    [follow, start],
  );

  const press = useCallback(async (opts: { signal?: AbortSignal } = {}) => {
    if (opts.signal?.aborted) return;
    setMode("press");
    setPressSeq((n) => n + 1);
    await sleep(reduceMotion() ? 80 : PRESS_MS, opts.signal);
    setMode("move");
  }, []);

  const setTyping = useCallback((on: boolean) => setMode(on ? "type" : "move"), []);

  const point = useCallback(
    async (el: HTMLElement, text: string, opts: { signal?: AbortSignal } = {}) => {
      await moveTo(el, opts);
      if (opts.signal?.aborted) return;
      withRing.current = true;
      setRing(ringOf(el));
      setMode("point");
      setSay(text);
    },
    [moveTo],
  );

  const hide = useCallback(() => {
    window.cancelAnimationFrame(frame.current);
    target.current = null;
    withRing.current = false;
    posRef.current = null;
    setPos(null);
    setRing(null);
    setSay("");
    setMode("move");
  }, []);

  useEffect(() => () => window.cancelAnimationFrame(frame.current), []);

  const layer =
    host === null || pos === null
      ? null
      : createPortal(
          <>
            {ring ? (
              <span
                className="bf-assistant-cursor__ring"
                data-mode={mode}
                aria-hidden="true"
                style={{ top: ring.top - 4, left: ring.left - 4, width: ring.width + 8, height: ring.height + 8, borderRadius: ring.radius }}
              />
            ) : null}
            {}
            <span className="bf-assistant-cursor bf-assistant-cursor--trail" data-animate={animate || undefined} aria-hidden="true" style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}>
              <svg className="bf-assistant-cursor__arrow" viewBox="0 0 20 24" width="40" height="48" focusable="false">
                <path d="M2 2 L2 19 L6.6 14.8 L9.8 21.6 L12.9 20.2 L9.8 13.6 L16 13.4 Z" />
              </svg>
            </span>
            <span
              className="bf-assistant-cursor"
              data-mode={mode}
              data-animate={animate || undefined}
              aria-hidden="true"
              style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
            >
              {pressSeq > 0 && mode === "press" ? <span key={pressSeq} className="bf-assistant-cursor__wave" /> : null}
              {arriveSeq > 0 ? <span key={`a${arriveSeq}`} className="bf-assistant-cursor__arrive" /> : null}
              <svg className="bf-assistant-cursor__arrow" viewBox="0 0 20 24" width="40" height="48" focusable="false">
                <path d="M2 2 L2 19 L6.6 14.8 L9.8 21.6 L12.9 20.2 L9.8 13.6 L16 13.4 Z" />
              </svg>
              {badgeSrc ? <img className="bf-assistant-cursor__badge" src={badgeSrc} alt="" width={34} height={34} draggable={false} /> : null}
              {mode === "type" ? <span className="bf-assistant-cursor__typing" /> : null}
              {say ? <span className="bf-assistant-cursor__say">{say}</span> : null}
            </span>
            {}
            <span className="bf-assistant__sr" role="status" aria-live="polite">
              {say ? `${name}: ${say}` : ""}
            </span>
          </>,
          host,
        );

  return { moveTo, press, setTyping, point, hide, layer };
}

function ringOf(el: HTMLElement): Ring {
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height, radius: getComputedStyle(el).borderRadius || "0px" };
}
