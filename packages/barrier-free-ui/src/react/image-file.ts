
/** HEIC を選べるようにする `accept` の足し分 */
export const HEIC_FILE_ACCEPT = ".heic,.heif,image/heic,image/heif";

/** 写真を受ける `accept`（サーバーが受ける 4 形式 + 送る前に JPEG にする HEIC） */
export const IMAGE_FILE_ACCEPT = `image/jpeg,image/png,image/webp,image/gif,${HEIC_FILE_ACCEPT}`;

export const HEIC_CONVERSION_MESSAGE =
  "この端末ではHEICの写真を読み取れませんでした。JPEGに変換してから選び直してください。";

export class HeicConversionError extends Error {
  /** 変えられなかった元の理由（調べる用。画面には出さない） */
  readonly reason: unknown;
  constructor(options?: { cause?: unknown }) {
    super(HEIC_CONVERSION_MESSAGE);
    this.name = "HeicConversionError";
    this.reason = options?.cause;
  }
}

/** HEIC / HEIF か（形式が空や octet-stream のときは拡張子で見る） */
export function isHeicFile(file: Pick<File, "type" | "name">): boolean {
  if (/^image\/hei[cf](?:-sequence)?$/i.test(file.type)) return true;
  const untyped = !file.type || file.type === "application/octet-stream";
  return untyped && /\.hei[cf]$/i.test(file.name);
}

/** 描ける形にした写真。使い終わったら `release()` を呼ぶ */
export type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

function loadImage(blob: Blob): Promise<DecodedImage> {
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({ source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image_decode_failed"));
    };
    image.src = url;
  });
}

/**
 * 写真を描ける形にする。HEIC はブラウザ → WebCodecs の順に試し、どちらも駄目なら `HeicConversionError`。
 * HEIC 以外はブラウザが開けなければそのまま投げる（呼ぶ側が扱う）。
 */
export async function decodeImageFile(file: File): Promise<DecodedImage> {
  if (!isHeicFile(file)) return loadImage(file);
  const typed = /^image\//.test(file.type) ? file : file.slice(0, file.size, "image/heic");
  try {
    return await loadImage(typed);
  } catch {
  }
  try {
    const { heicToCanvas } = await import("./heic-decode");
    const canvas = await heicToCanvas(new Uint8Array(await file.arrayBuffer()));
    return { source: canvas, width: canvas.width, height: canvas.height, release: () => undefined };
  } catch (cause) {
    throw new HeicConversionError({ cause });
  }
}

/** 写真の一部を、縮めて JPEG にする。透明な部分は白にする（JPEG は透明を持てず、黒になるため） */
export async function drawJpeg(
  image: DecodedImage,
  area: { x: number; y: number; width: number; height: number },
  scale: number,
  quality: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas_unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image.source, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!jpeg || jpeg.type !== "image/jpeg") throw new Error("jpeg_encode_failed");
  return jpeg;
}

/** 写真を JPEG のファイルにする（長い辺を `maxEdge` まで縮める） */
export async function imageAsJpegFile(
  image: DecodedImage,
  source: Pick<File, "name" | "lastModified">,
  { maxEdge, quality }: { maxEdge: number; quality: number },
): Promise<File> {
  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
  const jpeg = await drawJpeg(image, { x: 0, y: 0, width: image.width, height: image.height }, scale, quality);
  const name = source.name.replace(/\.hei[cf]$/i, "") + ".jpg";
  return new File([jpeg], name, { type: "image/jpeg", lastModified: source.lastModified });
}

/**
 * 選んだファイルを、置ける形にする。HEIC は JPEG にし、それ以外はそのまま返す。
 * 変えられなければ `HeicConversionError`（文言は `HEIC_CONVERSION_MESSAGE`）。
 * 既定は長い辺 4096px・画質 0.9（iPhone の 48MP の写真でも 20MB の上限に収まる）。
 */
export async function prepareImageFile(
  file: File,
  options: { maxEdge?: number; quality?: number } = {},
): Promise<File> {
  if (!isHeicFile(file)) return file;
  const image = await decodeImageFile(file);
  try {
    return await imageAsJpegFile(image, file, { maxEdge: options.maxEdge ?? 4096, quality: options.quality ?? 0.9 });
  } catch (cause) {
    throw new HeicConversionError({ cause });
  } finally {
    image.release();
  }
}

/** 複数のファイルをまとめて `prepareImageFile` に通す（1 枚でも変えられなければ投げる） */
export function prepareImageFiles(files: Iterable<File>, options?: { maxEdge?: number; quality?: number }): Promise<File[]> {
  return Promise.all([...files].map((file) => prepareImageFile(file, options)));
}
