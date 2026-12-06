/**
 * カメラ・マイクを開く口と、開けなかったときの文言（AudioCapture / VideoCapture / PhotoCapture と
 * アプリの撮影の画面が共通で使う）。
 *
 * ブラウザがカメラ・マイクの仕組み（`navigator.mediaDevices`）を出していないことがある
 * （iPhone のロックダウンモード・https でない接続）。そのまま `getUserMedia` を呼ぶと
 * 「undefined is not an object」の英語がそのまま画面に出るので、先に確かめて
 * `MediaDevicesUnavailableError` にする。この場合は許可を変えても、やり直しても開けない。
 */

export type MediaDeviceKind = "mic" | "camera" | "cameraMic";

/** 開く仕組みそのものが無い（やり直しても開けない） */
export class MediaDevicesUnavailableError extends Error {
  override name = "MediaDevicesUnavailableError";
  constructor() {
    super("navigator.mediaDevices.getUserMedia is not available");
  }
}

/** カメラ・マイクを開く。仕組みが無ければ `MediaDevicesUnavailableError` */
export function openMediaDevices(constraints: MediaStreamConstraints): Promise<MediaStream> {
  const devices = typeof navigator === "undefined" ? undefined : navigator.mediaDevices;
  if (typeof devices?.getUserMedia !== "function") return Promise.reject(new MediaDevicesUnavailableError());
  return devices.getUserMedia(constraints);
}

/** やり直せば開けるかもしれない失敗か（仕組みが無いときは「再試行」を出さない） */
export function canRetryMediaDevices(err: unknown): boolean {
  return !(err instanceof MediaDevicesUnavailableError);
}

const NAMES: Record<MediaDeviceKind, { all: string; any: string }> = {
  mic: { all: "マイク", any: "マイク" },
  camera: { all: "カメラ", any: "カメラ" },
  cameraMic: { all: "カメラ・マイク", any: "カメラかマイク" },
};

/**
 * 開けなかったときの文言。`action` は「録音」「撮影」「録画」。
 * ブラウザのエラーの中身（英語）は画面に出さない。
 */
export function describeMediaDeviceError(err: unknown, kind: MediaDeviceKind, action: string): string {
  const { all, any } = NAMES[kind];
  const name = (err as { name?: unknown } | null)?.name;
  if (name === "NotAllowedError") return `${all}へのアクセスが拒否されました。ブラウザの設定を確認してください。`;
  if (name === "NotFoundError") return `${any}が見つかりません。接続されているか確認してください。`;
  if (name === "NotReadableError" || name === "AbortError") {
    return `${any}が他のアプリで使用中です。他のアプリを閉じてから再試行してください。`;
  }
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return `セキュアな接続（HTTPS または localhost）が必要です。現在の接続では${action}できません。`;
  }
  if (err instanceof MediaDevicesUnavailableError) {
    return `このブラウザでは${all}を使えません。iPhone のロックダウンモードなどで、ブラウザが${all}を止めている可能性があります。`;
  }
  return `${all}を起動できませんでした。もう一度お試しください。`;
}
