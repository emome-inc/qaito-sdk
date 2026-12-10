import type { LucideIcon } from "lucide-react";

type Attrs = Readonly<Record<string, unknown>>;
type IconNode = readonly (readonly [string, Attrs])[];

/** 線画に使ってよい要素（lucide と bf-ui の専用アイコンが使うものだけ） */
const SVG_TAGS = new Set(["path", "circle", "rect", "line", "polyline", "polygon", "ellipse", "g"]);
/** テーマ色として埋めてよい形（`oklch(0.55 0.12 301)`・`#7c3aed` 等）。DB の値なので、引用符・山括弧を通さない */
const COLOR_RE = /^[#a-z0-9().,%\s/-]{1,64}$/i;
const NEUTRAL = "#64748b";

type El = { type?: unknown; props?: { iconNode?: unknown; children?: unknown } & Record<string, unknown> };

/** 部品（forwardRef）の描いた最初の要素。形が違えば null */
function renderOnce(icon: LucideIcon): El | null {
  const render = (icon as unknown as { render?: (props: object, ref: null) => unknown }).render;
  if (typeof render !== "function") return null;
  const el = render({}, null);
  return el && typeof el === "object" ? (el as El) : null;
}

/** lucide の部品から線画の材料（iconNode）を取り出す。lucide でなければ null */
export function lucideIconNode(icon: LucideIcon): IconNode | null {
  const node = renderOnce(icon)?.props?.iconNode;
  if (!Array.isArray(node)) return null;
  const ok = node.every((n) => Array.isArray(n) && typeof n[0] === "string" && SVG_TAGS.has(n[0]) && typeof n[1] === "object" && n[1] !== null);
  return ok ? (node as unknown as IconNode) : null;
}

function escapeAttr(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** 属性を文字にする（React の strokeWidth は stroke-width に。key・children・ref・関数は出さない） */
function attrsText(attrs: Attrs): string {
  return Object.entries(attrs)
    .filter(([k, v]) => k !== "key" && k !== "children" && k !== "ref" && /^[a-z][a-zA-Z-]*$/.test(k) && (typeof v === "string" || typeof v === "number"))
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${escapeAttr(String(v))}"`)
    .join(" ");
}

/** React の要素の木（bf-ui の専用アイコン `qaitoGlyph` の <svg> の中身）を線画の文字にする。知らない要素があれば null */
function elementShapes(children: unknown): string | null {
  const list = (Array.isArray(children) ? children.flat(Infinity) : [children]).filter((c) => c !== null && c !== undefined && c !== false);
  let out = "";
  for (const c of list) {
    const el = c as El;
    if (typeof el !== "object" || typeof el.type !== "string" || !SVG_TAGS.has(el.type)) return null;
    const { children: inner, ...attrs } = el.props ?? {};
    const innerText = inner === undefined ? "" : elementShapes(inner);
    if (innerText === null) return null;
    out += innerText ? `<${el.type} ${attrsText(attrs)}>${innerText}</${el.type}>` : `<${el.type} ${attrsText(attrs)}/>`;
  }
  return out;
}

/** 部品の線画（<svg> の中身）の文字。lucide も bf-ui の専用アイコンも。取れなければ null */
export function iconShapes(icon: LucideIcon): string | null {
  const node = lucideIconNode(icon);
  if (node) return node.map(([tag, attrs]) => `<${tag} ${attrsText(attrs)}/>`).join("");
  const el = renderOnce(icon);
  if (!el || el.type !== "svg") return null;
  const shapes = elementShapes(el.props?.children);
  return shapes ? shapes : null;
}

/** 棚と同じ絵（色の面 + 白い線画）の SVG の文字列。`shapes` は 24×24 の線画 */
export function appIconSvg(shapes: string, color: string | null | undefined): string {
  const fill = color && COLOR_RE.test(color) ? color : NEUTRAL;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<rect width="32" height="32" rx="7" fill="${escapeAttr(fill)}"/>` +
    `<g transform="translate(5 5) scale(0.9167)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${shapes}</g>` +
    `</svg>`
  );
}

/** タブの絵の 1 つ（Next の metadata の icons.icon にそのまま渡せる形） */
export type AppFavicon = { url: string; type?: string };

/**
 * アプリのタブの絵。ロゴ → 棚と同じ絵 → null の順。
 * `icon` は `getModuleIcon(iconName)` の結果（未登録の名前は LayoutGrid）。
 */
export function appFavicon({
  logoUrl,
  icon,
  color,
}: {
  logoUrl: string | null | undefined;
  icon: LucideIcon | null | undefined;
  color: string | null | undefined;
}): AppFavicon | null {
  if (logoUrl) return { url: logoUrl };
  const shapes = icon ? iconShapes(icon) : null;
  if (!shapes) return null;
  return { url: `data:image/svg+xml,${encodeURIComponent(appIconSvg(shapes, color))}`, type: "image/svg+xml" };
}
