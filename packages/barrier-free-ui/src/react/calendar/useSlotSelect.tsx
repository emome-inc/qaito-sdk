"use client";

import { useCallback, useRef, useState } from "react";
import {
  DAY_MINUTES,
  DEFAULT_DURATION,
  SNAP_MINUTES,
  clamp,
  snap,
  snapDown,
} from "./calendar-grid-math";

const LONG_PRESS_MS = 400;
/** マウスで「押しただけ」と「なぞる」を分ける距離（px） */
const DRAG_THRESHOLD = 4;
/** タッチの長押しを取り消す指の動き（px） */
const TOUCH_SLOP = 8;

/** 選んだ範囲（`key` は列・`start` `end` はその日の分） */
export type SlotSelection = {
  key: string;
  ymd: string;
  start: number;
  end: number;
};
export type SlotAnchor = { x: number; y: number };

type Press = {
  pointerId: number;
  key: string;
  ymd: string;
  minute: number;
  x: number;
  y: number;
  touch: boolean;
  active: boolean;
  timer: number | null;
  el: HTMLElement;
};

export function useSlotSelect({
  enabled,
  paused = false,
  onSelect,
}: {
  enabled: boolean;
  /** 吹き出しが開いている（押しても新しく作らない） */
  paused?: boolean;
  onSelect: (selection: SlotSelection, anchor: SlotAnchor) => void;
}) {
  const pressRef = useRef<Press | null>(null);
  const [selection, setSelection] = useState<SlotSelection | null>(null);

  const minuteAt = (el: HTMLElement, y: number) => {
    const r = el.getBoundingClientRect();
    return clamp(((y - r.top) / r.height) * DAY_MINUTES, 0, DAY_MINUTES);
  };
  const rangeOf = (p: Press, y: number): SlotSelection => {
    const base = snapDown(p.minute);
    const cur = snap(minuteAt(p.el, y));
    return {
      key: p.key,
      ymd: p.ymd,
      start: Math.min(base, cur),
      end: Math.max(base + SNAP_MINUTES, cur),
    };
  };
  const cancel = () => {
    const p = pressRef.current;
    if (p?.timer) window.clearTimeout(p.timer);
    pressRef.current = null;
    setSelection(null);
  };

  /** 列の要素に渡す（`key` は列・`ymd` はその列の日） */
  const columnProps = (key: string, ymd: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (!enabled || paused || e.button !== 0) return;
      if (
        e.target instanceof Element &&
        e.target.closest("button, a, [role='button']")
      )
        return;
      const el = e.currentTarget;
      const touch = e.pointerType === "touch";
      const p: Press = {
        pointerId: e.pointerId,
        key,
        ymd,
        minute: minuteAt(el, e.clientY),
        x: e.clientX,
        y: e.clientY,
        touch,
        active: false,
        timer: null,
        el,
      };
      pressRef.current = p;
      try {
        el.setPointerCapture?.(e.pointerId);
      } catch {
      }
      if (touch) {
        p.timer = window.setTimeout(() => {
          if (pressRef.current !== p) return;
          p.active = true;
          setSelection(rangeOf(p, p.y));
          navigator.vibrate?.(10);
        }, LONG_PRESS_MS);
      }
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const p = pressRef.current;
      if (!p || p.pointerId !== e.pointerId) return;
      if (!p.active) {
        const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
        if (p.touch) {
          if (dist > TOUCH_SLOP) cancel();
          return;
        }
        if (dist < DRAG_THRESHOLD) return;
        p.active = true;
      }
      setSelection(rangeOf(p, e.clientY));
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const p = pressRef.current;
      if (!p || p.pointerId !== e.pointerId) return;
      if (p.timer) window.clearTimeout(p.timer);
      pressRef.current = null;
      setSelection(null);
      const anchor = { x: e.clientX, y: e.clientY };
      if (!p.active) {
        const start = snapDown(p.minute, 30);
        onSelect(
          {
            key: p.key,
            ymd: p.ymd,
            start,
            end: Math.min(DAY_MINUTES, start + DEFAULT_DURATION),
          },
          anchor,
        );
        return;
      }
      onSelect(rangeOf(p, e.clientY), anchor);
    },
    onPointerCancel: cancel,
  });

  /** タッチで範囲を選んでいる間か（格子のスクロールを止めるのに使う） */
  const isSelecting = useCallback(() => pressRef.current?.active === true, []);

  return { selection, columnProps, isSelecting };
}

/** 選んでいる範囲・作ろうとしている範囲の箱（列の中に absolute で置く）。`dashed` は作る画面が開いている間 */
export function CalendarRangeBox({
  start,
  end,
  dashed = false,
  label,
}: {
  start: number;
  end: number;
  dashed?: boolean;
  label: string;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        top: `${(start / DAY_MINUTES) * 100}%`,
        height: `${((end - start) / DAY_MINUTES) * 100}%`,
        insetInline: 2,
        background: `color-mix(in oklch, var(--bf-primary) ${dashed ? 18 : 25}%, transparent)`,
        border: `2px ${dashed ? "dashed" : "solid"} var(--bf-primary)`,
        fontSize: "var(--bf-font-xs)",
        padding: "0 2px",
        zIndex: 3,
        pointerEvents: "none",
      }}
    >
      {label}
    </div>
  );
}
