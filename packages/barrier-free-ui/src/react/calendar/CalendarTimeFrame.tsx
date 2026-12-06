"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import { jstDate, jstMinutes } from "./calendar-dates";
import { DAY_MINUTES, clamp } from "./calendar-grid-math";

/** 1 時間の高さ（文字サイズに連動） */
export const HOUR_HEIGHT = "var(--bf-cal-hour-height, calc(3rem * var(--bf-scale)))";

export type CalendarTimeColumn = {
  key: string;
  /** その列の日（今の時刻の線を引く日・`data-ymd`） */
  ymd: string;
  /** 列の見出し（`CalendarDayHeader` か、職員の名前など） */
  header?: ReactNode;
  /** 列の中身（予定・地の色など。列の中に absolute で置く） */
  body: ReactNode;
  ref?: (el: HTMLDivElement | null) => void;
  /** 列の要素に渡すもの（空いた所を押す・なぞる処理など。`useSlotSelect` の `columnProps`） */
  props?: HTMLAttributes<HTMLDivElement>;
};

export function CalendarTimeFrame({
  columns,
  compact = false,
  axisHeader,
  band,
  initialHour = 7,
  minColumnWidth,
  scrollRef: scrollRefProp,
  bodyRef: bodyRefProp,
  rootProps,
}: {
  columns: CalendarTimeColumn[];
  /** 詰めた表示（列の見出しを出さない・時刻の列を細く） */
  compact?: boolean;
  /** 見出しの段の左端（時刻の列の上） */
  axisHeader?: ReactNode;
  /** 見出しの下の段（左端の札と、列の上に掛け渡す中身。中身は `gridColumn: 2 / span N` で置く） */
  band?: { label: ReactNode; content: ReactNode } | null;
  /** 開いたときに見せる時（今日を含むときは今の 1 時間前） */
  initialHour?: number;
  /** 列の最低の幅（列が多い表示〔訪問予定の日の職員の列〕で、狭くなりすぎたら枠ごと横にスクロールする） */
  minColumnWidth?: string;
  scrollRef?: RefObject<HTMLDivElement | null>;
  bodyRef?: RefObject<HTMLDivElement | null>;
  /** 一番外の枠に渡すもの（ポインタの処理など） */
  rootProps?: HTMLAttributes<HTMLDivElement>;
}) {
  const ownScroll = useRef<HTMLDivElement>(null);
  const ownBody = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const scrollRef = scrollRefProp ?? ownScroll;
  const bodyRef = bodyRefProp ?? ownBody;
  const [nowMin, setNowMin] = useState<number | null>(null);
  const [nowYmd, setNowYmd] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNowMin(jstMinutes(d));
      setNowYmd(jstDate(d));
    };
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, []);

  const days = [...new Set(columns.map((c) => c.ymd))];
  const dayKey = days.join(",");
  const scrolledKey = useRef<string | null>(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const body = bodyRef.current;
    if (!el || !body) return;
    const apply = () => {
      if (scrolledKey.current === dayKey || el.scrollHeight <= el.clientHeight)
        return;
      const d = new Date();
      const h = Math.floor(jstMinutes(d) / 60);
      const hour = days.includes(jstDate(d))
        ? clamp(h - 1, 0, 20)
        : initialHour;
      const bodyTop =
        body.getBoundingClientRect().top -
        el.getBoundingClientRect().top +
        el.scrollTop;
      el.scrollTop =
        bodyTop -
        (headRef.current?.offsetHeight ?? 0) +
        (body.offsetHeight / 24) * hour;
      scrolledKey.current = dayKey;
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);

  const axis = `calc(${compact ? 2.5 : 3.5}rem * var(--bf-scale))`;
  const cols = `${axis} repeat(${columns.length}, minmax(${minColumnWidth ?? "0"}, 1fr))`;
  const wide = minColumnWidth
    ? { minWidth: `calc(${axis} + ${columns.length} * ${minColumnWidth})` }
    : {};
  const line = "var(--bf-border-w) solid var(--bf-border)";
  const stickyAxis = {
    position: "sticky",
    left: 0,
    zIndex: 4,
    background: "var(--bf-bg)",
  } as const;
  return (
    <div
      {...rootProps}
      className={["bf-cal-grid", rootProps?.className]
        .filter(Boolean)
        .join(" ")}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        border: line,
        minWidth: 0,
        minHeight: 0,
        ...rootProps?.style,
      }}
    >
      {}
      <div
        ref={scrollRef}
        style={{ overflow: "auto", flex: "1 1 auto", minHeight: "12rem" }}
      >
        <div style={wide}>
          {(!compact || band) && (
            <div
              ref={headRef}
              style={{
                position: "sticky",
                top: 0,
                zIndex: 6,
                background: "var(--bf-bg)",
              }}
            >
              {!compact && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: cols,
                    borderBottom: line,
                  }}
                >
                  <span
                    style={{
                      ...stickyAxis,
                      display: "flex",
                      alignItems: "flex-end",
                      justifyContent: "center",
                      padding: "var(--bf-space-1)",
                      color: "var(--bf-muted-fg)",
                    }}
                  >
                    {axisHeader}
                  </span>
                  {columns.map((c) => (
                    <div key={c.key} style={{ display: "contents" }}>
                      {c.header}
                    </div>
                  ))}
                </div>
              )}
              {band && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: cols,
                    borderBottom: line,
                  }}
                >
                  <span
                    style={{
                      ...stickyAxis,
                      fontSize: "var(--bf-font-xs)",
                      color: "var(--bf-muted-fg)",
                      padding: "var(--bf-space-1)",
                      alignSelf: "center",
                    }}
                  >
                    {band.label}
                  </span>
                  {band.content}
                </div>
              )}
            </div>
          )}
          <div
            ref={bodyRef}
            style={{
              display: "grid",
              gridTemplateColumns: cols,
              position: "relative",
            }}
          >
            <div aria-hidden="true" style={stickyAxis}>
              {Array.from({ length: 24 }, (_, h) => (
                <div
                  key={h}
                  style={{ height: HOUR_HEIGHT, position: "relative" }}
                >
                  {h > 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: "-0.6em",
                        insetInlineEnd: "var(--bf-space-1)",
                        fontSize: "var(--bf-font-xs)",
                        color: "var(--bf-muted-fg)",
                      }}
                    >
                      {h}:00
                    </span>
                  )}
                </div>
              ))}
            </div>
            {columns.map((c, i) => (
              <div
                key={c.key}
                data-ymd={c.ymd}
                ref={c.ref}
                {...c.props}
                style={{
                  position: "relative",
                  height: `calc(${HOUR_HEIGHT} * 24)`,
                  borderInlineStart: line,
                  backgroundImage: "linear-gradient(to bottom, var(--bf-border) 1px, transparent 1px)",
                  backgroundSize: `100% calc(${HOUR_HEIGHT} / 2)`,
                  backgroundRepeat: "repeat-y",
                  touchAction: "pan-y",
                  minWidth: 0,
                }}
              >
                {c.body}
                {nowYmd === c.ymd && nowMin !== null && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      insetInline: 0,
                      top: `${(nowMin / DAY_MINUTES) * 100}%`,
                      height: 2,
                      background: "var(--bf-danger)",
                      zIndex: 5,
                      pointerEvents: "none",
                    }}
                  >
                    {}
                    {columns.findIndex((x) => x.ymd === c.ymd) === i && (
                      <span
                        style={{
                          position: "absolute",
                          insetInlineStart: -5,
                          top: -4,
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: "var(--bf-danger)",
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
