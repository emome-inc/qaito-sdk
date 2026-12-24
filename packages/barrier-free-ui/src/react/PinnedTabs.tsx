"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { pinIndexAt, pinKeyOf, placePin } from "./pinned-tabs";
import type { SidebarItem, SidebarPins, SidebarProps, SidebarSection } from "./Sidebar";

export type AppShellPins = {
  /** 並びの全部（鍵 = 項目の `pinKey`、無ければ行き先のパス）。今のナビに無い鍵のタブは出さないが、並びには残す */
  keys: readonly string[];
  onChange: (keys: string[]) => void;
  /** 並べられる数（既定 6） */
  max?: number;
  /** 段の下に出す知らせ（保存できなかったとき等）。消すのは渡す側 */
  notice?: string | null;
};

type PinItem = { key: string; label: ReactNode; text: string; icon?: ReactNode; href: string; active: boolean };
type Drag = { key: string; x: number; y: number; index: number | null };

/** ナビの項目を、鍵で引ける形にする（子・小見出しの下も）。同じ鍵が 2 つあれば先の方 */
function pinItems(nav: readonly SidebarSection[]): Map<string, PinItem> {
  const map = new Map<string, PinItem>();
  const walk = (items: readonly SidebarItem[]) => {
    for (const it of items) {
      const key = pinKeyOf(it);
      if (key && it.href && !map.has(key))
        map.set(key, { key, label: it.label, text: typeof it.label === "string" ? it.label : key, icon: it.icon, href: it.href, active: it.active === true });
      if (it.children) walk(it.children);
    }
  };
  for (const s of nav) {
    if (s.pinnable === false) continue;
    walk(s.items);
    for (const sub of s.subsections ?? []) walk(sub.items);
  }
  return map;
}

const LONG_PRESS_MS = 350;
const MOVE_PX = 6;
/** 帯の端のこの幅に、続きへ送るボタンが重なる（pinned-tabs.css の幅と同じ 44px）。つかんでここまで動かすと自動で送る */
const EDGE_PX = 44;

export function usePinnedTabs(pins: AppShellPins | undefined, nav: readonly SidebarSection[], sidebarRef: RefObject<HTMLElement | null>) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const [more, setMore] = useState({ start: false, end: false });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [notice, setNotice] = useState<{ text: string; shown: boolean } | null>(null);
  const [refocus, setRefocus] = useState<string | null>(null);
  const max = pins?.max ?? 6;
  const items = pins ? pinItems(nav) : new Map<string, PinItem>();
  const keys = pins?.keys ?? [];
  const tabs = keys.flatMap((k) => items.get(k) ?? []);
  const visible = tabs.map((t) => t.key);
  const full = visible.length >= max;
  const fullText = `タブは ${max} つまでです。どれかを外すと足せます`;

  const change = (next: string[], text: string) => {
    pins?.onChange(next);
    setNotice({ text, shown: false });
  };
  const place = (key: string, index: number) => {
    const name = items.get(key)?.text ?? key;
    const added = !visible.includes(key);
    if (added && full) return setNotice({ text: fullText, shown: true });
    const next = placePin(keys, visible, key, index);
    if (next.join("\n") === keys.join("\n")) return;
    change(next, added ? `${name}をタブに足しました` : `${name}を ${index + 1} 番目に動かしました`);
  };
  const remove = (key: string) => change(keys.filter((k) => k !== key), `${items.get(key)?.text ?? key}をタブから外しました`);

  const latest = useRef({ place });
  const dragging = useRef(false);
  useEffect(() => {
    latest.current = { place };
  });

  useEffect(() => {
    if (!notice?.shown) return;
    const t = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const outerNotice = pins?.notice ?? null;
  useEffect(() => {
    if (outerNotice) setNotice(null);
  }, [outerNotice]);

  useEffect(() => {
    if (!refocus) return;
    barRef.current?.querySelector<HTMLElement>(`[data-pin-tab="${CSS.escape(refocus)}"] a`)?.focus();
    setRefocus(null);
  }, [refocus, keys]);

  const enabled = !!pins;
  const hasBar = tabs.length > 0;
  useEffect(() => {
    if (!enabled) return;
    const stop = (e: TouchEvent) => {
      if (dragging.current) e.preventDefault();
    };
    const els = [sidebarRef.current, barRef.current].filter((el): el is HTMLElement => !!el);
    for (const el of els) el.addEventListener("touchmove", stop, { passive: false });
    return () => {
      for (const el of els) el.removeEventListener("touchmove", stop);
    };
  }, [enabled, hasBar, sidebarRef]);

  const shownKeys = visible.join("\n");
  const slotAt = drag?.index ?? null;
  useEffect(() => {
    const el = listRef.current;
    if (!hasBar || !el) return;
    const measure = () => {
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setMore((m) => (m.start === start && m.end === end ? m : { start, end }));
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const size = new ResizeObserver(measure);
    size.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      size.disconnect();
    };
  }, [hasBar, shownKeys, slotAt]);

  const activeKey = tabs.find((t) => t.active)?.key;
  useEffect(() => {
    const el = listRef.current;
    const tab = activeKey ? el?.querySelector<HTMLElement>(`[data-pin-tab="${CSS.escape(activeKey)}"]`) : null;
    if (!el || !tab) return;
    const box = el.getBoundingClientRect();
    const r = tab.getBoundingClientRect();
    if (r.left < box.left) el.scrollLeft += r.left - box.left - EDGE_PX;
    else if (r.right > box.right) el.scrollLeft += r.right - box.right + EDGE_PX;
  }, [hasBar, activeKey]);

  const scrollTabs = (dir: 1 | -1) => {
    const el = listRef.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * Math.max(el.clientWidth - EDGE_PX * 2, EDGE_PX * 2), behavior: calm ? "auto" : "smooth" });
  };

  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  const grab = useCallback((e: PointerEvent<HTMLElement>, key: string) => {
    if (e.button !== 0 || !e.isPrimary) return;
    cleanup.current?.();
    const touch = e.pointerType === "touch";
    const { pointerId, clientX: x0, clientY: y0 } = e;
    let on = false;
    let index: number | null = null;
    let rects: DOMRect[] = [];
    let scroll0 = 0;
    let last = { x: x0, y: y0 };
    let scroller = 0;
    const at = (x: number, y: number) => {
      last = { x, y };
      const box = barRef.current?.getBoundingClientRect();
      if (!box || x < box.left || x > box.right || y < box.top - 12 || y > box.bottom + 12) index = null;
      else index = pinIndexAt(rects, x + (listRef.current?.scrollLeft ?? 0) - scroll0);
      setDrag({ key, x, y, index });
    };
    const begin = (x: number, y: number) => {
      on = true;
      dragging.current = true;
      document.documentElement.dataset.bfPinning = "";
      const others = Array.from(barRef.current?.querySelectorAll<HTMLElement>("[data-pin-tab]") ?? []).filter((el) => el.dataset.pinTab !== key);
      rects = others.map((el) => el.getBoundingClientRect());
      scroll0 = listRef.current?.scrollLeft ?? 0;
      scroller = window.setInterval(() => {
        const el = listRef.current;
        if (!el || index === null || Math.abs(last.x - x0) < MOVE_PX) return;
        const box = el.getBoundingClientRect();
        const step = last.x > box.right - EDGE_PX ? 8 : last.x < box.left + EDGE_PX ? -8 : 0;
        const before = el.scrollLeft;
        if (step) el.scrollLeft += step;
        if (el.scrollLeft !== before) at(last.x, last.y);
      }, 16);
      at(x, y);
    };
    const timer = touch ? window.setTimeout(() => begin(x0, y0), LONG_PRESS_MS) : 0;
    const move = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      if (on) return at(ev.clientX, ev.clientY);
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < MOVE_PX) return;
      if (touch) end();
      else begin(ev.clientX, ev.clientY);
    };
    const up = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      if (on) {
        const swallow = (c: Event) => {
          c.preventDefault();
          c.stopPropagation();
        };
        document.addEventListener("click", swallow, { capture: true, once: true });
        window.setTimeout(() => document.removeEventListener("click", swallow, { capture: true }), 50);
        if (index !== null) latest.current.place(key, index);
      }
      end();
    };
    const cancel = () => end();
    const onKey = (ev: globalThis.KeyboardEvent) => {
      if (ev.key === "Escape") end();
    };
    const menu = (ev: Event) => {
      if (on) ev.preventDefault();
    };
    function end() {
      window.clearTimeout(timer);
      window.clearInterval(scroller);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", cancel);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("contextmenu", menu);
      delete document.documentElement.dataset.bfPinning;
      dragging.current = false;
      cleanup.current = null;
      setDrag(null);
    }
    cleanup.current = end;
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", cancel);
    document.addEventListener("keydown", onKey);
    document.addEventListener("contextmenu", menu);
  }, []);

  /** サイドバーの項目のピンのボタン */
  const sidebarPins: SidebarPins | undefined = pins && {
    has: (key) => visible.includes(key),
    full,
    fullText,
    toggle: (key) => (visible.includes(key) ? remove(key) : place(key, visible.length)),
  };

  /** サイドバーの器に付ける受け口（項目をつかむ） */
  const sidebarHandlers = pins && {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const el = e.target as HTMLElement;
      const key = el.closest("a") ? el.closest<HTMLElement>("[data-pin-key]")?.dataset.pinKey : undefined;
      if (key) grab(e, key);
    },
    onDragStart: (e: { preventDefault(): void }) => e.preventDefault(),
  };

  const onTabKey = (e: KeyboardEvent<HTMLElement>, key: string) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const i = visible.indexOf(key);
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const to = i + (e.key === "ArrowLeft" ? -1 : 1);
      if (to < 0 || to >= visible.length) return;
      place(key, to);
      setRefocus(key);
    } else if (e.key === "Delete") {
      e.preventDefault();
      setRefocus(visible[i + 1] ?? visible[i - 1] ?? null);
      remove(key);
    }
  };

  return { enabled, outerNotice, tabs, drag, dragItem: drag ? items.get(drag.key) : undefined, full, fullText, notice, barRef, listRef, more, scrollTabs, grab, remove, onTabKey, sidebarPins, sidebarHandlers };
}

function TabFace({ item }: { item: PinItem }) {
  return (
    <>
      {item.icon ? <span className="bf-viewswitch__icon" aria-hidden="true">{item.icon}</span> : null}
      <span className="bf-pintabs__name">{item.label}</span>
    </>
  );
}

export function PinnedTabs({ state: s, renderLink }: { state: ReturnType<typeof usePinnedTabs>; renderLink?: SidebarProps["renderLink"] }) {
  if (!s.enabled) return null;
  const { drag, dragItem } = s;
  const blocked = !!drag && s.full && !s.tabs.some((t) => t.key === drag.key);
  const slot = drag && dragItem && drag.index !== null && !blocked ? (
    <li key="slot" className="bf-viewswitch__tab bf-pintabs__slot" aria-hidden="true">
      <TabFace item={dragItem} />
    </li>
  ) : null;
  let n = 0;
  const cells: ReactNode[] = [];
  for (const t of s.tabs) {
    const own = drag?.key === t.key;
    if (slot && !own && n === drag?.index) cells.push(slot);
    if (!own) n += 1;
    const link = { href: t.href, className: "bf-pintabs__link", title: t.text, children: <TabFace item={t} />, "aria-current": t.active ? ("page" as const) : undefined, "aria-describedby": "bf-pintabs-help" };
    cells.push(
      <li
        key={t.key}
        className="bf-viewswitch__tab bf-pintabs__tab"
        data-tone="primary"
        data-pin-tab={t.key}
        data-active={t.active || undefined}
        data-dragging={own || undefined}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("a")) s.grab(e, t.key);
        }}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).closest("a")) s.onTabKey(e, t.key);
        }}
      >
        {renderLink ? renderLink(link) : <a {...link} />}
        <button type="button" className="bf-pintabs__close" aria-label={`${t.text}をタブから外す`} title="タブから外す" onClick={() => s.remove(t.key)}>
          <X aria-hidden="true" />
        </button>
      </li>,
    );
  }
  if (slot && drag?.index != null && drag.index >= n) cells.push(slot);

  return (
    <>
      {s.tabs.length > 0 ? (
        <div className="bf-switchbar bf-pintabs" ref={s.barRef} data-drop={(drag && !blocked) || undefined} onDragStart={(e) => e.preventDefault()}>
          <nav className="bf-pintabs__nav" aria-label="自分で並べたタブ">
            <ul className="bf-viewswitch bf-pintabs__list" ref={s.listRef}>{cells}</ul>
            {}
            {s.more.start ? (
              <button type="button" className="bf-pintabs__more" data-side="start" tabIndex={-1} aria-hidden="true" title="前のタブを見る" onMouseDown={(e) => e.preventDefault()} onClick={() => s.scrollTabs(-1)}>
                <ChevronLeft />
              </button>
            ) : null}
            {s.more.end ? (
              <button type="button" className="bf-pintabs__more" data-side="end" tabIndex={-1} aria-hidden="true" title="続きのタブを見る" onMouseDown={(e) => e.preventDefault()} onClick={() => s.scrollTabs(1)}>
                <ChevronRight />
              </button>
            ) : null}
          </nav>
          <span id="bf-pintabs-help" hidden>
            左右の矢印キーで並べ替え、Delete キーで外します
          </span>
        </div>
      ) : drag ? (
        <div className="bf-pintabs__drop" ref={s.barRef} data-over={drag.index !== null || undefined} aria-hidden="true">
          ここに落とすと、タブになります
        </div>
      ) : null}
      <p className={blocked || s.outerNotice || s.notice?.shown ? "bf-pintabs__note" : "bf-sr-only"} role="status">
        {blocked ? s.fullText : (s.outerNotice ?? s.notice?.text)}
      </p>
      {drag && dragItem ? (
        <div className="bf-pintabs__ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {dragItem.label}
        </div>
      ) : null}
    </>
  );
}
