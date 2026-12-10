import { IMAGE_CONTENT_TYPES } from "./image-mime";
import { MEDIA_LOG_AUDIO_CONTENT_TYPES, MEDIA_LOG_MAX_BYTES, MEDIA_LOG_VIDEO_CONTENT_TYPES } from "./media-log";

/**
 * 断る拡張子（実行できるファイル・開くと何かが走るファイル）。小文字・ドットなし。足す / 外すは 1 行。
 * 迷う物は断る側に入れる（仕事で送ることがあると分かったら、理由を書いて外す）。
 */
export const BLOCKED_FILE_EXTENSIONS = [
  "exe", "msi", "msix", "msixbundle", "appx", "appxbundle", "appinstaller", "com", "scr", "pif", "dll", "sys", "cpl", "drv", "ocx",
  "bat", "cmd", "ps1", "psm1", "psd1", "vbs", "vbe", "js", "jse", "wsf", "wsh", "wsc", "hta", "lnk", "url", "scf", "reg", "inf", "msc", "msp",
  "chm", "gadget", "application", "appref-ms", "settingcontent-ms", "xll", "library-ms", "search-ms", "diagcab", "jnlp", "iqy", "slk",
  "sct", "ps1xml", "vb",
  "jar", "dmg", "pkg", "app", "command", "sh", "deb", "rpm", "run",
  "apk", "aab", "xapk", "ipa",
  "iso", "img", "vhd", "vhdx",
] as const;

const BLOCKED_SET = new Set<string>(BLOCKED_FILE_EXTENSIONS);

/**
 * ファイル名の拡張子（小文字・ドットなし）。無ければ ""。
 * NTFS の副ストリーム（`a.exe:Zone.Identifier`・`a.exe::$DATA`）は `:` から後を、末尾の点・空白は Windows が落とすので、先に落とす
 */
export function fileExtension(fileName: string): string {
  const base = (fileName.split(/[/\\]/).pop() ?? "").split(":")[0]!;
  const trimmed = base.replace(/[.\s]+$/, "");
  const dot = trimmed.lastIndexOf(".");
  return dot > 0 ? trimmed.slice(dot + 1).toLowerCase() : "";
}

/** 名前で断るファイルか（実行できる拡張子）。`報告.pdf.exe` は exe として断る */
export function isBlockedFileName(fileName: string): boolean {
  return BLOCKED_SET.has(fileExtension(fileName));
}

/** 中身の先頭で断るのに読むバイト数 */
export const EXECUTABLE_MAGIC_PROBE_BYTES = 4;

/**
 * 中身の先頭が実行ファイルか（PE〔MZ〕・ELF・Mach-O〔32 / 64 / fat。fat と同じ CAFEBABE の Java の class も断る〕）。
 * 拡張子が何でも断る（名前を変えた exe）。短すぎるものは false
 */
export function isExecutableMagic(head: Uint8Array): boolean {
  if (head.length >= 2 && head[0] === 0x4d && head[1] === 0x5a) return true;
  if (head.length < 4) return false;
  const w = ((head[0]! << 24) | (head[1]! << 16) | (head[2]! << 8) | head[3]!) >>> 0;
  return (
    w === 0x7f454c46 ||
    w === 0xfeedface || w === 0xfeedfacf || w === 0xcefaedfe || w === 0xcffaedfe ||
    w === 0xcafebabe || w === 0xbebafeca
  );
}

/** 画面の中で開いてよい（`Content-Disposition: inline` で配ってよい）形式。SVG・HTML は入れない */
export const INLINE_VIEWABLE_CONTENT_TYPES = [
  ...IMAGE_CONTENT_TYPES,
  "application/pdf",
  ...MEDIA_LOG_VIDEO_CONTENT_TYPES,
  ...MEDIA_LOG_AUDIO_CONTENT_TYPES,
] as const;

export const UPLOAD_VIDEO_CONTENT_TYPES = [...MEDIA_LOG_VIDEO_CONTENT_TYPES, "video/quicktime"] as const;
export const UPLOAD_AUDIO_CONTENT_TYPES = MEDIA_LOG_AUDIO_CONTENT_TYPES;

/** ふつうのファイルの 1 ファイルの上限（Qaito Piazza の添付・Qaito ドライブ） */
export const UPLOAD_MAX_FILE_BYTES = 100 * 1024 * 1024;

/**
 * 人が上げるファイル（Qaito Piazza の添付・Qaito ドライブ）の 1 ファイルの上限。動画・音声は日常の記録の上限（200MB・
 * `MEDIA_LOG_MAX_BYTES` が正本。数字を 2 か所に書かない）、ほかは 100MB。申告・確定・送る側の事前の確かめが、全部これを読む。
 * 用途の決まったアップロード（連絡帳の写真・利用者の書類・QaitoChat の添付・AI の生成物）は、`STORAGE_MAX_FILE_BYTES`（20MB）のまま
 */
export function uploadMaxBytesFor(contentType: string | null | undefined): number {
  const base = baseContentType(contentType);
  if ((UPLOAD_VIDEO_CONTENT_TYPES as readonly string[]).includes(base)) return MEDIA_LOG_MAX_BYTES.video;
  if ((UPLOAD_AUDIO_CONTENT_TYPES as readonly string[]).includes(base)) return MEDIA_LOG_MAX_BYTES.audio;
  return UPLOAD_MAX_FILE_BYTES;
}

const INLINE_SET = new Set<string>(INLINE_VIEWABLE_CONTENT_TYPES);

/**
 * 置くときにその名前の型のまま置く形式（ほかは `application/octet-stream`）。中身で見分けて画面を変える物
 * （写真・動画・PDF・文字として読める物・Office・zip）だけ。html・svg・xml・js・知らない型は入れない
 */
export const KNOWN_FILE_CONTENT_TYPES = [
  ...INLINE_VIEWABLE_CONTENT_TYPES,
  "video/quicktime",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/zip",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-word.document.macroEnabled.12",
  "application/vnd.ms-word.template.macroEnabled.12",
  "application/vnd.ms-excel.sheet.macroEnabled.12",
  "application/vnd.ms-excel.template.macroEnabled.12",
  "application/vnd.ms-excel.addin.macroEnabled.12",
  "application/vnd.ms-powerpoint.presentation.macroEnabled.12",
  "application/vnd.ms-powerpoint.template.macroEnabled.12",
  "application/vnd.ms-powerpoint.addin.macroEnabled.12",
  "application/vnd.ms-powerpoint.slideshow.macroEnabled.12",
  "application/vnd.ms-powerpoint.slide.macroEnabled.12",
] as const;

/** 小文字 → 表に書いた形（`macroEnabled` のように大文字を含む MIME がある。比べるのは小文字で、置くのは表の形で） */
const KNOWN_BY_LOWER = new Map<string, string>(KNOWN_FILE_CONTENT_TYPES.map((t) => [t.toLowerCase(), t]));

/** 型の名前だけ（`image/PNG; charset=x` → `image/png`）。空は "" */
export function baseContentType(contentType: string | null | undefined): string {
  return (contentType ?? "").split(";")[0]!.trim().toLowerCase();
}

/** 置くときの Content-Type。知っている形式はそのまま、ほか（空・html・svg・知らない型）は `application/octet-stream` */
export function storedContentTypeFor(contentType: string | null | undefined): string {
  return KNOWN_BY_LOWER.get(baseContentType(contentType)) ?? "application/octet-stream";
}

/** 画面の中で開いてよい形式か（`inline` で配ってよいか） */
export function isInlineViewableContentType(contentType: string | null | undefined): boolean {
  return INLINE_SET.has(baseContentType(contentType));
}

/** 配るときの Content-Disposition（RFC 6266 / 5987。名前に日本語があっても壊れない） */
export function contentDispositionFor(disposition: "inline" | "attachment", fileName: string): string {
  const asciiFallback = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  const encoded = encodeURIComponent(fileName)
    .replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/\*/g, "%2A");
  return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

/** 配るときの見せ方: inline の表にあれば inline、ほかは attachment（どの口も同じ判定） */
export function deliveryDispositionFor(contentType: string | null | undefined): "inline" | "attachment" {
  return isInlineViewableContentType(contentType) ? "inline" : "attachment";
}

/**
 * 配るときの型と見せ方（どの口も同じ）。inline の表の物はその型のまま inline、ほかは attachment で、型は
 * `storedContentTypeFor`（古い行に html・svg などが残っていても、その型では配らない）。
 * `sandbox` は自分のオリジンで配る口が付ける CSP（inline の表の外だけ。PDF に付けると Chrome の PDF の表示が止まる）
 */
export function deliveryFor(
  contentType: string | null | undefined,
  fileName: string,
): { contentType: string; disposition: string; sandbox: boolean } {
  const inline = isInlineViewableContentType(contentType);
  return {
    contentType: inline ? baseContentType(contentType) : storedContentTypeFor(contentType),
    disposition: contentDispositionFor(inline ? "inline" : "attachment", fileName),
    sandbox: !inline,
  };
}
