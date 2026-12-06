"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { Feedback } from "./Feedback";
import { FileUpload } from "./FileUpload";
import { canRetryMediaDevices, describeMediaDeviceError, openMediaDevices } from "./media-devices";
import { IMAGE_FILE_ACCEPT, isHeicFile, prepareImageFile } from "./image-file";

/** 保存の結果。失敗の言い方は呼ぶ側が持つ（面ごとに違うため）。 */
export type PhotoCaptureResult = { ok: boolean; error?: string };

type Phase = "starting" | "idle" | "live" | "captured" | "saving";

export function PhotoCapture({
  open,
  onClose,
  onCapture,
  title = "写真を撮る",
  description,
  fileNamePrefix = "photo",
  confirmLabel = "保存する",
}: {
  open: boolean;
  onClose: () => void;
  /** 撮れた写真を受け取って保存する。`{ ok: false, error }` を返すと画面に出す */
  onCapture: (file: File) => Promise<PhotoCaptureResult>;
  title?: string;
  /** 保存先の説明（「Qaito ドライブに保存します」等）。面ごとに違うので受ける */
  description?: string;
  /** 付ける名前の頭（`{prefix}-20260914-123000.jpg`）。 */
  fileNamePrefix?: string;
  /** 撮影後の主操作。保存以外（書類の読み取り等）に使う場合に指定する。 */
  confirmLabel?: string;
}) {
  const [phase, setPhase] = useState<Phase>("starting");
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(true);
  const [justSaved, setJustSaved] = useState(false);
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  /** 起動の回数。起動の途中で閉じたとき、遅れて届いたストリームをその場で止める（止め忘れるとカメラの灯が点きっぱなしになる） */
  const startGenRef = useRef(0);

  const stopStream = useCallback(() => {
    startGenRef.current += 1;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    const gen = ++startGenRef.current;
    setError(null);
    setPhase("starting");
    try {
      const stream = await openMediaDevices({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (gen !== startGenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setStream(stream);
    } catch (err) {
      if (gen !== startGenRef.current) return;
      setError(describeMediaDeviceError(err, "camera", "撮影"));
      setCanRetry(canRetryMediaDevices(err));
      setPhase("idle");
    }
  }, [stopStream]);

  useEffect(() => {
    const video = videoRef.current;
    if (!open || !stream || shot || !video) return;
    let active = true;
    const fail = () => {
      if (!active) return;
      stopStream();
      setError("カメラの映像を表示できませんでした。再試行するか、撮影済みの写真を選んでください。");
      setCanRetry(true);
      setPhase("idle");
    };
    const timeout = window.setTimeout(fail, 10000);
    const ready = () => {
      if (!active || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
      window.clearTimeout(timeout);
      setPhase("live");
    };
    video.addEventListener("loadeddata", ready);
    video.addEventListener("canplay", ready);
    video.srcObject = stream;
    void video.play().then(ready, fail);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      video.removeEventListener("loadeddata", ready);
      video.removeEventListener("canplay", ready);
      video.srcObject = null;
    };
  }, [open, stream, shot, stopStream]);

  useEffect(() => {
    if (!open) return;
    void startCamera();
    return () => {
      stopStream();
    };
  }, [open, startCamera, stopStream]);

  useEffect(() => {
    return () => {
      if (shot) URL.revokeObjectURL(shot.url);
    };
  }, [shot]);

  if (!open) return null;

  function fileNameNow(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    return `${fileNamePrefix}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg`;
  }

  function takePhoto() {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      setError("カメラの映像を準備しています。映像が表示されてから撮影してください。");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("撮影に失敗しました（描画コンテキストを取得できません）");
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("撮影に失敗しました");
          return;
        }
        const file = new File([blob], fileNameNow(), { type: "image/jpeg" });
        setShot({ file, url: URL.createObjectURL(file) });
        setJustSaved(false);
        setPhase("captured");
      },
      "image/jpeg",
      0.92,
    );
  }

  /** 端末の標準カメラで撮ったものを取り込む（getUserMedia が使えないときの道）。 */
  async function pickFile(files: File[]) {
    const picked = files[0];
    if (!picked) return;
    if (!picked.type.startsWith("image/") && !isHeicFile(picked)) {
      setError("写真を選んでください");
      return;
    }
    setError(null);
    let file: File;
    try {
      file = await prepareImageFile(picked);
    } catch (e) {
      setError(e instanceof Error ? e.message : "写真を読み取れませんでした");
      return;
    }
    setShot({ file, url: URL.createObjectURL(file) });
    setJustSaved(false);
    setPhase("captured");
  }

  async function save() {
    if (!shot) return;
    setError(null);
    setPhase("saving");
    const res = await onCapture(shot.file);
    if (!res.ok) {
      setError(res.error ?? "保存に失敗しました");
      setPhase("captured");
      return;
    }
    URL.revokeObjectURL(shot.url);
    setShot(null);
    setJustSaved(true);
    setPhase(streamRef.current ? "starting" : "idle");
  }

  function retake() {
    if (shot) URL.revokeObjectURL(shot.url);
    setShot(null);
    setJustSaved(false);
    setPhase(streamRef.current ? "starting" : "idle");
  }

  function close() {
    if (phase === "saving") return;
    stopStream();
    if (shot) URL.revokeObjectURL(shot.url);
    setShot(null);
    setJustSaved(false);
    onClose();
  }

  return (
    <Dialog
      open={open}
      size="lg"
      title={title}
      description={description}
      onClose={close}
      body={
        <div style={{ display: "grid", gap: "var(--bf-space-3)" }}>
          {error && <Feedback tone="error">{error}</Feedback>}
          {justSaved && !error && <Feedback tone="success">保存しました。続けて撮れます。</Feedback>}

          {}
          {(phase !== "idle" || shot) && (
          <div
            style={{
              position: "relative",
              aspectRatio: "4 / 3",
              width: "100%",
              maxWidth: "34rem",
              maxHeight: "min(52vh, 26rem)",
              margin: "0 auto",
              background: "var(--bf-muted-bg)",
              overflow: "hidden",
            }}
          >
            {}
            {shot ? (
              // eslint-disable-next-line @next/next/no-img-element -- 撮ったばかりの blob（最適化の対象外）
              <img
                src={shot.url}
                alt="撮った写真"
                style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
              />
            ) : (
              <video
                ref={videoRef}
                playsInline
                muted
                aria-label="カメラの映像"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            )}
          </div>
          )}

          {}
          {phase === "idle" && !shot && (
            <FileUpload
              accept={`image/*,${IMAGE_FILE_ACCEPT}`}
              hint="撮影済みの写真を選ぶ"
              onChange={(files) => void pickFile(files)}
            />
          )}
        </div>
      }
    >
      <Button variant="ghost" onClick={close} disabled={phase === "saving"}>
        閉じる
      </Button>
      {shot ? (
        <>
          <Button variant="secondary" onClick={retake} disabled={phase === "saving"}>
            撮り直す
          </Button>
          <Button onClick={() => void save()} disabled={phase === "saving"}>
            {phase === "saving" ? "処理しています…" : confirmLabel}
          </Button>
        </>
      ) : phase === "idle" ? (
        canRetry && (
          <Button variant="secondary" onClick={() => void startCamera()}>
            カメラを再試行
          </Button>
        )
      ) : (
        <Button onClick={takePhoto} disabled={phase !== "live"}>
          {phase === "starting" ? "カメラを起動しています…" : "撮る"}
        </Button>
      )}
    </Dialog>
  );
}
