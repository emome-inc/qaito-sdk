"use client";

import {
  isValidElement,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";

import { useBfTier } from "./breakpoints";
import { Checkbox } from "./Checkbox";

export type Column<T> = {
  key: string;
  header: ReactNode;
  /**
   * 列幅。**% 指定を推奨**（テーブルは常に全体 100%・table-fixed）。
   * 未指定の列は残り幅を等分して分け合う。px は最終手段（% と混ぜると崩れやすい）。
   */
  width?: string;
  align?: "start" | "end" | "center";
  headerAlign?: "start" | "end";
  /**
   * true で 1 行固定 + はみ出しは省略記号（…）。
   * 既定は折返し許可（overflow-wrap で単語途中の不自然な改行は防ぐ）。
   */
  nowrap?: boolean;
  /**
   * true で列を始端（左）に固定する。横に送る表（`minWidth` つき）で、どの行かを示す先頭の列（日付など）に使う。
   * **先頭の 1 列だけ**に付ける（2 列目以降の固定はしない。並べたい情報は先頭の列にまとめる）。
   * `"narrow"` は、表の枠が列の `minWidth` の合計より狭い時だけ、この列を先頭に出して固定し、ほかの列も `minWidth` の幅で並べて横に送る
   * （PC の幅でも効く。枠が足りる時は `columns` の並びと `width` の比のまま）。行を示す列が先頭に無い、列の多い表に使う。全部の列に
   * `minWidth` を付ける。スマホの幅（〜639px）と、見出しが 2 行（`group`）の表では効かない。画面の側で幅を見て列を並べ替えない
   */
  sticky?: boolean | "narrow";
  /**
   * 見出しを 2 行にするときの上の行の名前（まとまり）。続けて同じ `group` を持つ列が 1 つのまとまりになり、
   * 上の行に名前、下の行に各列の `header` を出す。`group` の無い列は 2 行ぶんの高さの見出しになる。
   */
  group?: string;
  /** Opt-in mobile list layout: name, supplementary information, right-hand status, or hidden. */
  mobile?: "primary" | "secondary" | "trailing" | "hidden";
  /** 一覧の形（表の `mobile`）のとき、値の前に列の見出しを出す。値だけでは何の数か分からない列（「0/27 人」など）に付ける */
  mobileLabel?: boolean;
  tablet?: "hidden";
  /**
   * 列の最小の幅（CSS の長さ・rem）。札・日時・数・操作の列に `width`（%）と一緒に付けると、PC 未満（1024px 未満）では列の幅を
   * この値にする（PC は `width` の比のまま）。主役の列（`width` なし）に付けると、列の幅にはせず表の最小の幅の合計にだけ入る。
   * どれかの列に付けると、表の最小の幅を部品が列の合計で決める（PC は全部の列・タブレット以下は `tablet: "hidden"` を除いた列の合計）
   */
  minWidth?: string;
  render?: (row: T) => ReactNode;
};

/** 見出しの文字（ReactNode の中の文字をつなぐ）。HoverHint などで包んだ見出しでも列の名前を読み上げるため */
function headerText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(headerText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return headerText(node.props.children);
  return "";
}

/** 列幅の下限（px）。これ以下には縮められない */
const MIN_COL_W = 48;
/** キーボード（←/→）での 1 ステップ調整量（px） */
const KEY_STEP = 16;
/** 行選択チェックボックス列の key（予約） */
const SELECT_COL_KEY = "__bf_select__";

/** 行の操作の列（タブレットでも隠さない） */
function isActionColumn<T>(c: Column<T>): boolean {
  return c.key === "actions" || headerText(c.header) === "操作";
}

function colStyle<T>(c: Column<T>, even: boolean): CSSProperties | undefined {
  if (even && (!c.width || c.width.endsWith("%"))) return { width: c.minWidth ?? "8rem" };
  if (c.width && c.minWidth) return { "--bf-col-pc": c.width, "--bf-col-tab": c.minWidth } as CSSProperties;
  return c.width ? { width: c.width } : undefined;
}

/** 列の最小の幅の合計（calc の中身）。どの列にも minWidth が無ければ null */
function sumMinWidth<T>(cols: readonly Column<T>[], selectWidth: string | null): string | null {
  const parts = cols.flatMap((c) => (c.minWidth ? [c.minWidth] : []));
  if (parts.length === 0) return null;
  return [...(selectWidth ? [selectWidth] : []), ...parts].join(" + ");
}

function readSavedWidths(persistKey: string, colKeys: readonly string[]): Record<string, number> | null {
  try {
    const k = `bf-table-w:${persistKey}`;
    const raw = window.localStorage.getItem(k);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
    if (Array.isArray(parsed)) {
      if (parsed.length !== colKeys.length || !parsed.every(ok)) {
        window.localStorage.removeItem(k);
        return null;
      }
      const migrated = Object.fromEntries(colKeys.map((key, i) => [key, parsed[i] as number]));
      window.localStorage.setItem(k, JSON.stringify(migrated));
      return migrated;
    }
    if (parsed && typeof parsed === "object") {
      const out: Record<string, number> = {};
      for (const key of colKeys) {
        const v = (parsed as Record<string, unknown>)[key];
        if (ok(v)) out[key] = v;
      }
      return Object.keys(out).length > 0 ? out : null;
    }
    return null;
  } catch {
    return null;
  }
}

type DataTableProps<T> = {
  /**
   * 列名の行を見せない（読み上げには残す）。列が何かを中身で言える表（名前・進み具合・状態の札が並ぶ一覧など）に使う。
   * 見せないので列幅のドラッグ調整は出さない。
   * 行に乗ったときの色は、押せる行（`onRowClick` / `rowHref`）だけに付ける（押せない行は `InfoList` と同じく変えない）。
   */
  hideHeader?: boolean;
  mobile?: boolean | "list" | "scroll";
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string;
  caption?: string;
  /** 行クリック時のハンドラ（router.push 等）。指定すると行全体がクリック可能になる */
  onRowClick?: (row: T) => void;
  /** 行の遷移先 href（onRowClick 未指定時のフォールバック。location.assign で遷移） */
  rowHref?: (row: T) => string | undefined;
  /** 列幅のドラッグ調整（既定 true）。false で無効化 */
  resizable?: boolean;
  /** 調整した列幅を localStorage に保存するキー（画面・テーブルごとに一意にする） */
  resizePersistKey?: string;
  /** 行選択（一括操作用チェック列）を有効化する。selectedKeys / onSelectChange と併用 */
  selectable?: boolean;
  /** 選択済み行の getRowKey 値の集合（制御コンポーネント） */
  selectedKeys?: Set<string>;
  /** 選択変更時のコールバック（次の選択集合を返す） */
  onSelectChange?: (next: Set<string>) => void;
  /** ヘッダ「すべて選択」の aria-label */
  selectAllAriaLabel?: string;
  /** 各行チェックの aria-label を生成（省略時は固定文言） */
  rowSelectAriaLabel?: (row: T) => string;
  /** 選べない行（チェックを押せなくする。見出しの「すべて」も選べる行だけを数える）。省略 = すべて選べる */
  isRowSelectable?: (row: T) => boolean;
  /** 表示密度。"compact" は行高・フォント・padding を詰めた高密度台帳（admin/console 向け） */
  density?: "default" | "compact";
  /** 行を灰色に落とす（準備中・無効など「今は使われていない」行）。操作はそのまま効く */
  isRowMuted?: (row: T) => boolean;
  /**
   * いま開いている行（表で選んで、下や横にその中身を出す画面）。行に印を付けて現在地を示す。
   * 一括操作のチェック（`selectable`）とは別軸 ─ あちらは「これから何かする行」の集合。
   */
  isRowActive?: (row: T) => boolean;
  /**
   * 表の最小の幅（CSS の長さ。例 `"40rem"`）。枠がこれより狭いときは縮めずに横スクロールにする。列に `minWidth` がある表では、
   * これは PC の段（1024px〜）だけの最小の幅で、PC 未満は列の `minWidth` の合計が最小の幅になる。
   * 列が多い表を狭い枠（右パネル・小窓）に出すとき、見出しが切れないように使う。未指定は従来どおり枠の幅に収める。
   */
  minWidth?: string;
  /**
   * 広い窓の余りを、主役の列だけに寄せず、全部の列に幅の割合で配り、表を上限の幅（100rem）で止める。列の少ない一覧で、
   * 名前の列だけが広がって次の列と離れるのを防ぐ。列の `width` は長さ（rem・em）で書く（% か幅なしの列は `minWidth` を幅に使う）。
   * 表の上の絞り込みやボタンも同じ幅でそろえるときは、囲みに `bf-even-width` を付ける。
   */
  evenColumns?: boolean;
  /**
   * 行（`<tr>`）に広げる追加の属性。ドラッグで運ぶ（`onPointerDown` / `style`）・受け皿にする
   * （`data-*`）など、行そのものに付けたいときに使う。`onClick` / `onKeyDown` は行クリックと
   * 衝突するので渡さない（`onRowClick` を使う）。
   */
  rowProps?: (row: T) => Omit<HTMLAttributes<HTMLTableRowElement>, "onClick" | "onKeyDown"> &
    Record<`data-${string}`, string | undefined>;
};

export function DataTable<T>(props: DataTableProps<T>) {
  return props.columns.some((c) => c.sticky === "narrow") ? <NarrowStickyTable {...props} /> : <BaseTable {...props} />;
}

/** `sticky: "narrow"` の列がある表だけ、枠の幅を測る（ほかの表は CSS だけで済む） */
function NarrowStickyTable<T>({ columns, ...rest }: DataTableProps<T>) {
  const tier = useBfTier();
  const frameRef = useRef<HTMLDivElement>(null);
  const [tight, setTight] = useState(false);
  const grouped = columns.some((c) => c.group);
  const visible = tier === "tablet" ? columns.filter((c) => c.tablet !== "hidden" || isActionColumn(c)) : columns;
  const need = sumMinWidth(visible, rest.selectable && rest.onSelectChange ? "var(--bf-tap-min)" : null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || !need) return;
    const measure = () => {
      const probe = document.createElement("div");
      probe.style.cssText = `position:absolute;visibility:hidden;width:calc(${need})`;
      frame.append(probe);
      const needPx = probe.getBoundingClientRect().width;
      probe.remove();
      setTight((was) => frame.clientWidth < needPx + (was ? 20 : 0));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [need]);

  const narrow = tight && !grouped && (tier === "tablet" || tier === "desktop");
  const isTarget = (c: Column<T>) => c.sticky === "narrow";
  const shown = narrow
    ? [...columns.filter(isTarget).map((c) => ({ ...c, sticky: true })), ...columns.filter((c) => !isTarget(c))]
    : columns.map((c) => (isTarget(c) ? { ...c, sticky: false } : c));
  return <BaseTable {...rest} columns={shown} frameRef={frameRef} narrow={narrow} />;
}

function BaseTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  onRowClick,
  rowHref,
  resizable = true,
  resizePersistKey,
  selectable = false,
  selectedKeys,
  onSelectChange,
  selectAllAriaLabel = "すべての行を選択",
  rowSelectAriaLabel,
  isRowSelectable,
  density = "default",
  isRowMuted,
  isRowActive,
  rowProps,
  minWidth,
  evenColumns = false,
  mobile = false,
  hideHeader = false,
  frameRef,
  narrow = false,
}: DataTableProps<T> & { frameRef?: Ref<HTMLDivElement>; narrow?: boolean }) {
  const clickable = !!(onRowClick || rowHref);
  const tableRef = useRef<HTMLTableElement>(null);

  const rowKeys = rows.map((r, i) => getRowKey(r, i));
  const selected = selectedKeys ?? new Set<string>();
  const selectableActive = selectable && !!onSelectChange;
  const selectableKeys = isRowSelectable ? rowKeys.filter((_, i) => isRowSelectable(rows[i]!)) : rowKeys;
  const selectedCount = selectableKeys.filter((k) => selected.has(k)).length;
  const allSelected = selectableKeys.length > 0 && selectedCount === selectableKeys.length;
  const someSelected = selectedCount > 0 && !allSelected;

  function toggleAll(next: boolean) {
    if (!onSelectChange) return;
    onSelectChange(next ? new Set(selectableKeys) : new Set());
  }
  function toggleOne(key: string, next: boolean) {
    if (!onSelectChange) return;
    const ns = new Set(selected);
    if (next) ns.add(key);
    else ns.delete(key);
    onSelectChange(ns);
  }

  const selectCol: Column<T> = {
    key: SELECT_COL_KEY,
    width: "var(--bf-tap-min)",
    align: "center",
    nowrap: true,
    header: (
      <Checkbox
        ariaLabel={selectAllAriaLabel}
        checked={allSelected}
        indeterminate={someSelected}
        disabled={selectableKeys.length === 0}
        onChange={toggleAll}
      />
    ),
  };
  const cols: Column<T>[] = selectableActive ? [selectCol, ...columns] : columns;

  const [userWidths, setUserWidths] = useState<number[] | null>(null);
  const colKeys = cols.map((c) => c.key);
  const colKeysSig = colKeys.join("\u0000");
  const persistable = !!resizePersistKey && new Set(colKeys).size === colKeys.length;

  useLayoutEffect(() => {
    if (!persistable) {
      setUserWidths(null);
      return;
    }
    const saved = readSavedWidths(resizePersistKey!, colKeys);
    if (!saved) {
      setUserWidths(null);
      return;
    }
    const ths = tableRef.current?.querySelectorAll("thead th");
    const measured = ths && ths.length === colKeys.length ? [...ths].map((t) => (t as HTMLElement).getBoundingClientRect().width) : null;
    const next = colKeys.map((k, i) => saved[k] ?? measured?.[i] ?? null);
    setUserWidths(next.every((w): w is number => typeof w === "number") ? next : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistable, resizePersistKey, colKeysSig]);

  function persistWidths(next: number[] | null) {
    if (!persistable) return;
    try {
      const k = `bf-table-w:${resizePersistKey}`;
      if (next) window.localStorage.setItem(k, JSON.stringify(Object.fromEntries(colKeys.map((key, i) => [key, next[i]]))));
      else window.localStorage.removeItem(k);
    } catch {
    }
  }

  /** 現在の実測列幅（未調整時は DOM から取得） */
  function currentWidths(): number[] {
    if (userWidths) return userWidths;
    const ths = tableRef.current?.querySelectorAll("thead th");
    return ths ? [...ths].map((t) => (t as HTMLElement).getBoundingClientRect().width) : [];
  }

  function applyWidth(idx: number, w: number, base?: number[]) {
    const cur = base ?? currentWidths();
    if (cur.length !== cols.length) return;
    const next = [...cur];
    next[idx] = Math.max(MIN_COL_W, w);
    setUserWidths(next);
    persistWidths(next);
  }

  function resetWidths() {
    setUserWidths(null);
    persistWidths(null);
  }

  function startResize(e: ReactPointerEvent<HTMLSpanElement>, idx: number) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const base = currentWidths();
    if (base.length !== cols.length) return;
    const startX = e.clientX;
    const startW = base[idx];
    const handle = e.currentTarget;
    handle.setAttribute("data-resizing", "true");

    const onMove = (ev: PointerEvent) => {
      applyWidth(idx, startW + (ev.clientX - startX), base);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      handle.removeAttribute("data-resizing");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
  }

  function handleResizeKey(e: KeyboardEvent<HTMLSpanElement>, idx: number) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    e.stopPropagation();
    const cur = currentWidths();
    if (cur.length !== cols.length) return;
    applyWidth(idx, cur[idx] + (e.key === "ArrowRight" ? KEY_STEP : -KEY_STEP), cur);
  }

  function activate(row: T) {
    if (onRowClick) {
      onRowClick(row);
      return;
    }
    const href = rowHref?.(row);
    if (href) window.location.assign(href);
  }

  function handleRowClick(e: MouseEvent<HTMLTableRowElement>, row: T) {
    if (!clickable) return;
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,textarea,label,[role='switch'],[role='button'],[role='checkbox'],[role='separator']")) {
      return;
    }
    activate(row);
  }

  function handleRowKey(e: KeyboardEvent<HTMLTableRowElement>, row: T) {
    if (!clickable) return;
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(row);
    }
  }

  const totalWidth = userWidths ? userWidths.reduce((a, b) => a + b, 0) : null;

  const hasGroups = cols.some((c) => c.group);
  const canResize = resizable && !hasGroups && !hideHeader;
  const tabletHidden = (c: Column<T>) => !hasGroups && c.tablet === "hidden" && !isActionColumn(c);
  const dataCols = cols.filter((c) => c.key !== SELECT_COL_KEY);
  const selectWidth = cols.length !== dataCols.length ? "var(--bf-tap-min)" : null;
  const minAll = sumMinWidth(dataCols, selectWidth);
  const minTablet = sumMinWidth(dataCols.filter((c) => !tabletHidden(c)), selectWidth);
  const headerCell = (c: Column<T>, i: number, rowSpan?: number) => (
    <th
      key={c.key}
      scope="col"
      rowSpan={rowSpan}
      data-tablet={tabletHidden(c) ? "hidden" : undefined}
      data-mobile={c.mobile}
      data-sticky={c.sticky || undefined}
      data-select={c.key === SELECT_COL_KEY || undefined}
      data-header-align={c.headerAlign === "end" ? "end" : undefined}
    >
      {c.header}
      {canResize && c.key !== SELECT_COL_KEY && (
        <span
          className="bf-table__resize"
          role="separator"
          aria-orientation="vertical"
          aria-label={`${headerText(c.header) ? `${headerText(c.header)} ` : ""}列の幅を調整（←/→ キー、ダブルクリックで全列リセット）`}
          tabIndex={0}
          onPointerDown={(e) => startResize(e, i)}
          onKeyDown={(e) => handleResizeKey(e, i)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            resetWidths();
          }}
        />
      )}
    </th>
  );

  return (
    <div ref={frameRef} className="bf-table-wrap" data-even={evenColumns || undefined} data-narrow={narrow || undefined} data-mobile={mobile === "scroll" ? "scroll" : mobile === "list" || (mobile && !selectable) ? "list" : undefined} data-head={hideHeader ? "hidden" : undefined}>
      <table
        ref={tableRef}
        className={density === "compact" ? "bf-table bf-table--compact" : "bf-table"}
        data-col-min={minAll ? true : undefined}
        style={
          totalWidth || minWidth || minAll
            ? ({
                ...(totalWidth ? { width: `${totalWidth}px`, minWidth: minWidth && !minAll ? `max(100%, ${minWidth})` : "100%" } : {}),
                ...(minWidth && !minAll && !totalWidth ? { minWidth } : {}),
                ...(minAll
                  ? { ...(minWidth ? { "--bf-table-min-pc": minWidth } : {}), "--bf-table-min-tablet": `calc(${minTablet ?? minAll})`, ...(narrow ? { "--bf-table-min-all": `calc(${minAll})` } : {}) }
                  : {}),
              } as CSSProperties)
            : undefined
        }
      >
        {caption && <caption className="bf-sr-only">{caption}</caption>}
        <colgroup>
          {cols.map((c, i) => (
            <col
              key={c.key}
              data-tablet={tabletHidden(c) ? "hidden" : undefined}
              data-col-tier={!userWidths && c.width && c.minWidth && !(evenColumns && c.width.endsWith("%")) ? true : undefined}
              style={userWidths ? { width: `${userWidths[i]}px` } : colStyle(c, evenColumns)}
            />
          ))}
        </colgroup>
        <thead>
          {hasGroups && (
            <tr>
              {cols.map((c, i) => {
                if (!c.group) return headerCell(c, i, 2);
                if (i > 0 && cols[i - 1]!.group === c.group) return null;
                let span = 1;
                while (cols[i + span]?.group === c.group) span++;
                return (
                  <th key={`group-${c.key}`} scope="colgroup" colSpan={span} data-group>
                    {c.group}
                  </th>
                );
              })}
            </tr>
          )}
          <tr>
            {}
            {cols.map((c, i) => (hasGroups && !c.group ? null : headerCell(c, i)))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              {...rowProps?.(row)}
              key={rowKeys[i]}
              data-clickable={clickable || undefined}
              data-selected={selectableActive && selected.has(rowKeys[i]) ? true : undefined}
              data-muted={isRowMuted?.(row) || undefined}
              data-active={isRowActive?.(row) || undefined}
              aria-current={isRowActive?.(row) ? "true" : undefined}
              tabIndex={clickable ? 0 : undefined}
              onClick={(e) => handleRowClick(e, row)}
              onKeyDown={(e) => handleRowKey(e, row)}
            >
              {cols.map((c) => (
                <td
                  key={c.key}
                  data-mobile={c.mobile ?? "secondary"}
                  data-mobile-label={c.mobileLabel ? headerText(c.header) : undefined}
                  data-tablet={tabletHidden(c) ? "hidden" : undefined}
                  data-align={c.align ?? "start"}
                  data-nowrap={c.nowrap || undefined}
                  data-sticky={c.sticky || undefined}
                  data-select={c.key === SELECT_COL_KEY || undefined}
                >
                  {c.key === SELECT_COL_KEY ? (
                    <Checkbox
                      ariaLabel={rowSelectAriaLabel ? rowSelectAriaLabel(row) : "この行を選択"}
                      checked={selected.has(rowKeys[i])}
                      disabled={isRowSelectable ? !isRowSelectable(row) : false}
                      onChange={(next) => toggleOne(rowKeys[i], next)}
                    />
                  ) : c.render ? (
                    c.render(row)
                  ) : (
                    (row as Record<string, unknown>)[c.key] as ReactNode
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
