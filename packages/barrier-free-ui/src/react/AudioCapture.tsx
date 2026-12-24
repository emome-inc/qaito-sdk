"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, buttonLinkProps } from "./Button";
import { Dialog } from "./Dialog";
import { Feedback } from "./Feedback";
import type { PhotoCaptureResult } from "./PhotoCapture";
import { canRetryMediaDevices, describeMediaDeviceError, openMediaDevices } from "./media-devices";

type Phase = "starting" | "idle" | "ready" | "recording" | "captured" | "saving";

/**
 * 端末が録れる音声の形式の候補（上から順に選ぶ）。この部品は `@qaito/schemas` を持たないので候補だけをここに置き、
 * 受けてよい形式かは保存先のサーバが `@qaito/schemas/recording` の表で照らす。
 */
const AUDIO_MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"] as const;

function audioMimeType(): string {
  for (const type of AUDIO_MIME_CANDIDATES) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

/** `audio/webm;codecs=opus` → `audio/webm`（保存先の許可リストは codecs を持たない） */
const baseType = (mime: string) => mime.split(";")[0]!.trim();
/** 録音中に積む履歴の印（history.state のキー） */
const HISTORY_GUARD = "__bfAudioCaptureGuard";

/** 1 時間を超えうるときは h:mm:ss、そうでなければ m:ss */
function formatSeconds(total: number, withHours: boolean): string {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return withHours ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${Math.floor(s / 60)}:${ss}`;
}

/** 録った File → 録った秒数（この部品が作った File だけ） */
const recordedSeconds = new WeakMap<File, number>();

/** `AudioCapture` が渡した File の録音の秒数（1 以上）。この部品で録ったものでなければ undefined */
export function getAudioCaptureSeconds(file: File): number | undefined {
  return recordedSeconds.get(file);
}

export type AudioCaptureSink = {
  start(mimeType: string): Promise<void>;
  write(blob: Blob): void;
  /**
   * 録り終えた。`whole` は手元にある録音全体（送信先が途中で確定されていたとき、呼ぶ側が全体を送り直して置き換えるのに使う）。
   * 録音中に閉じて止めたときなど、全体が無ければ渡さない
   */
  finish(seconds: number, whole?: File): Promise<void>;
  discard(): Promise<void>;
};

export function AudioCapture({
  open,
  onClose,
  onCapture,
  maxSeconds,
  title = "録音する",
  description,
  fileNamePrefix = "audio",
  sink,
  savingNotice,
  savingNoticeTone = "info",
  autoStart = false,
}: {
  sink?: AudioCaptureSink;
  savingNotice?: string;
  /** 送信の知らせの色。ふだんの進み具合は info、利用者の対応や注意が要るとき（通信の遅れ・ログイン切れ・途中で保存）は warning */
  savingNoticeTone?: "info" | "warning";
  open: boolean;
  /** 開いてマイクが使えるようになったら、そのまま録り始める（「録音を始める」を押して開いたとき用。録り直すときは押して始める） */
  autoStart?: boolean;
  onClose: () => void;
  /** 録れた音声を受け取って保存する。`{ ok: false, error }` を返すと画面に出す */
  onCapture: (file: File) => Promise<PhotoCaptureResult>;
  /** この秒数で自動で止めて、確認の段へ進む */
  maxSeconds: number;
  title?: string;
  /** 保存先の説明（「この利用者の録音として保存します」等） */
  description?: string;
  /** 付ける名前の頭（`{prefix}-20260914-123000.webm`） */
  fileNamePrefix?: string;
}) {
  const [phase, setPhase] = useState<Phase>("starting");
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(true);
  const [justSaved, setJustSaved] = useState(false);
  const [hitLimit, setHitLimit] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [clip, setClip] = useState<{ file: File; url: string } | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const openRef = useRef(open);
  const sinkRef = useRef(sink);
  sinkRef.current = sink;
  const sessionSinkRef = useRef<AudioCaptureSink | null>(null);
  const preserveOnStop = useRef(false);
  const elapsedRef = useRef(1);
  const wholeRef = useRef<File | null>(null);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const [ask, setAsk] = useState<"back" | "close" | null>(null);
  const leavingRef = useRef(false);
  const ownPopUntilRef = useRef(0);

  useEffect(() => {
    if (phase !== "recording") return;
    let active = true;
    const acquire = async () => {
      if (document.visibilityState !== "visible" || !navigator.wakeLock) return;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (!active) { await lock.release(); return; }
        if (wakeRef.current && !wakeRef.current.released) await wakeRef.current.release();
        wakeRef.current = lock;
      } catch { }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", acquire);
      window.removeEventListener("beforeunload", warn);
      void wakeRef.current?.release(); wakeRef.current = null;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "recording") return;
    leavingRef.current = false;
    const marked = () => Boolean((window.history.state as Record<string, unknown> | null)?.[HISTORY_GUARD]);
    if (!marked()) window.history.pushState({ ...((window.history.state as object | null) ?? {}), [HISTORY_GUARD]: true }, "");
    const onPop = () => {
      if (Date.now() < ownPopUntilRef.current) return;
      if (leavingRef.current || marked()) return;
      setAsk("back");
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      setAsk(null);
      if (!leavingRef.current && marked()) { ownPopUntilRef.current = Date.now() + 1000; window.history.back(); }
    };
  }, [phase]);

  function stayRecording() {
    setAsk(null);
    window.history.pushState({ ...((window.history.state as object | null) ?? {}), [HISTORY_GUARD]: true }, "");
  }

  function leavePage() {
    leavingRef.current = true;
    setAsk(null);
    window.history.back();
  }

  /** 確認で「録音を続ける」（「戻る」の確認なら、外れた履歴の印を積み直す） */
  function keepRecording() {
    if (ask === "back") stayRecording();
    else setAsk(null);
  }

  /** 確認で「止めて閉じる」。ここまでの録音は sink が確定する */
  function stopAndClose() {
    setAsk(null);
    preserveOnStop.current = true;
    setPhase("saving");
    stopRecording();
  }

  const withHours = maxSeconds >= 3600;

  const stopMic = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    const recorder = recorderRef.current;
    const wasRecording = recorder && recorder.state !== "inactive";
    if (wasRecording) {
      if (sessionSinkRef.current) {
        preserveOnStop.current = true;
        recorder.stop();
      } else {
        recorder.onstop = null;
        recorder.stop();
      }
    }
    recorderRef.current = null;
    if (!sessionSinkRef.current) chunksRef.current = [];
    else if (!wasRecording) {
      void sessionSinkRef.current.finish(elapsedRef.current, wholeRef.current ?? undefined).catch(() => {});
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const micTurnRef = useRef(0);
  const startMic = useCallback(async (opts?: { keepNotice?: boolean }) => {
    setError(null);
    setHitLimit(false);
    if (!opts?.keepNotice) setJustSaved(false);
    setElapsed(0);
    setPhase("starting");
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const turn = ++micTurnRef.current;
    try {
      const stream = await openMediaDevices({ audio: true });
      if (!openRef.current || turn !== micTurnRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setPhase("ready");
    } catch (err) {
      if (turn !== micTurnRef.current) return;
      setError(describeMediaDeviceError(err, "mic", "録音"));
      setCanRetry(canRetryMediaDevices(err));
      setPhase("idle");
    }
  }, []);

  useEffect(() => {
    openRef.current = open;
    if (!open) return;
    void startMic();
    return () => {
      openRef.current = false;
      stopMic();
    };
  }, [open, startMic, stopMic]);

  useEffect(() => {
    return () => {
      if (clip) URL.revokeObjectURL(clip.url);
    };
  }, [clip]);

  const startRef = useRef<(() => Promise<void>) | null>(null);
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (!open) { autoStartedRef.current = false; return; }
    if (!autoStart || phase !== "ready" || autoStartedRef.current) return;
    autoStartedRef.current = true;
    void startRef.current?.();
  }, [open, autoStart, phase]);

  if (!open) return null;

  function fileNameNow(ext: string): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    return `${fileNamePrefix}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`;
  }

  async function startRecording() {
    const stream = streamRef.current;
    if (!stream) return;
    try {
      const mimeType = audioMimeType();
      const recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 128000 });
      setPhase("starting");
      const session = sinkRef.current;
      if (session) {
        await session.start(recorder.mimeType || mimeType || "audio/webm");
        if (!openRef.current) { await session.finish(1); return; }
        sessionSinkRef.current = session;
      }
      preserveOnStop.current = false;
      wholeRef.current = null;
      recorderRef.current = recorder;
      const chunks: BlobPart[] = [];
      chunksRef.current = chunks;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
          try { session?.write(e.data); }
          catch (err) { setError(err instanceof Error ? err.message : "送信に失敗しました"); stopRecording(); }
        }
      };
      const startedAt = Date.now();
      recorder.onstop = () => {
        const seconds = Math.min(maxSeconds, Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
        elapsedRef.current = seconds;
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        const type = baseType(recorder.mimeType || mimeType || "audio/webm");
        const file = new File([new Blob(chunks, { type })], fileNameNow(type === "audio/mp4" ? "m4a" : "webm"), {
          type,
        });
        recordedSeconds.set(file, seconds);
        wholeRef.current = file;
        chunksRef.current = [];
        recorderRef.current = null;
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (session && (preserveOnStop.current || !openRef.current)) {
          void session.finish(seconds, file).then(() => { if (openRef.current) onClose(); }).catch(() => {
            if (openRef.current) { setError("保存できませんでした。通信を確認してもう一度保存してください。"); setClip({ file, url: URL.createObjectURL(file) }); setPhase("captured"); }
          });
          return;
        }
        if (!openRef.current) return;
        setElapsed(seconds);
        setClip({ file, url: URL.createObjectURL(file) });
        setPhase("captured");
      };
      recorder.onerror = () => { setError("録音が中断されました。保存した音声を確認してください。"); stopRecording(); };
      for (const track of stream.getAudioTracks()) track.onended = () => { setError("マイクが停止しました。保存した音声を確認してください。"); stopRecording(); };
      recorder.start(1000);
      setElapsed(0);
      setJustSaved(false);
      setHitLimit(false);
      setPhase("recording");
      timerRef.current = setInterval(() => {
        const next = Math.floor((Date.now() - startedAt) / 1000);
        setElapsed(next);
        if (next >= maxSeconds) {
          setHitLimit(true);
          stopRecording();
        }
      }, 1000);
    } catch (err) {
      setError(err instanceof Error && err.name === "Error" ? err.message : describeMediaDeviceError(err, "mic", "録音"));
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setPhase("idle");
    }
  }

  startRef.current = startRecording;

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }

  async function save() {
    if (!clip) return;
    setError(null);
    setPhase("saving");
    let res: PhotoCaptureResult;
    try {
      if (sessionSinkRef.current) { await sessionSinkRef.current.finish(elapsedRef.current, clip.file); res = { ok: true }; }
      else res = await onCapture(clip.file);
    } catch (err) { res = { ok: false, error: err instanceof Error ? err.message : "保存に失敗しました" }; }
    if (!res.ok) {
      setError(res.error ?? "保存に失敗しました");
      setPhase("captured");
      return;
    }
    URL.revokeObjectURL(clip.url);
    setClip(null);
    setJustSaved(true);
    if (sessionSinkRef.current) { sessionSinkRef.current = null; onClose(); return; }
    if (openRef.current) void startMic({ keepNotice: true });
  }

  async function retake() {
    if (sessionSinkRef.current) {
      setPhase("saving");
      try { await sessionSinkRef.current.discard(); sessionSinkRef.current = null; onClose(); }
      catch { setError("録音を破棄できませんでした。もう一度お試しください。"); setPhase("captured"); }
      return;
    }
    if (clip) URL.revokeObjectURL(clip.url);
    setClip(null);
    void startMic();
  }

  function close() {
    if (ask) { keepRecording(); return; }
    if (phase === "saving") return;
    if (sessionSinkRef.current) {
      if (phase === "recording") {
        setAsk("close"); return;
      }
      if (clip) { void save(); return; }
    }
    if (phase === "recording") return;
    stopMic();
    if (clip) URL.revokeObjectURL(clip.url);
    setClip(null);
    setJustSaved(false);
    onClose();
  }

  const status =
    phase === "starting"
      ? "マイクを起動しています…"
      : phase === "ready"
        ? justSaved
          ? "保存しました。続けて録れます。"
          : "マイクの準備ができました。「録音を始める」を押してください。"
        : phase === "recording"
          ? "録音しています。終わったら「止める」を押してください。"
          : phase === "captured"
            ? hitLimit
              ? `上限の ${formatSeconds(maxSeconds, withHours)} に達したので止めました。聞き直してから「使う」を押してください。`
              : "録音を止めました。聞き直してから「使う」を押してください。"
            : phase === "saving"
              ? "保存しています…"
              : null;

  return (
    <Dialog
      open={open}
      title={title}
      description={description}
      onClose={close}
      body={
        <div style={{ display: "grid", gap: "var(--bf-space-3)" }}>
          {error && <Feedback tone="error">{error}</Feedback>}
          {ask && (
            <Feedback tone="warning">
              {ask === "close"
                ? "録音を止めて閉じます。ここまでの録音は保存します。"
                : sink
                  ? "このページを離れると録音を止めます。ここまでの録音は保存します。"
                  : "このページを離れると録音を止めます。録った音声は保存されません。"}
            </Feedback>
          )}
          {sink && savingNotice && <Feedback tone={savingNoticeTone}>{savingNotice}</Feedback>}
          {}
          {status && <Feedback tone={phase === "ready" && justSaved ? "success" : "info"}>{status}</Feedback>}

          {(phase === "recording" || phase === "ready") && (
            <div
              aria-live="off"
              style={{
                display: "grid",
                gap: "var(--bf-space-1)",
                justifyItems: "center",
                padding: "var(--bf-space-4) 0",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <span style={{ fontSize: "var(--bf-font-xl)", fontWeight: 700 }}>
                {formatSeconds(phase === "recording" ? elapsed : 0, withHours)}
              </span>
              <span style={{ color: "var(--bf-muted-fg)", fontSize: "var(--bf-font-sm)" }}>
                残り {formatSeconds(maxSeconds - (phase === "recording" ? elapsed : 0), withHours)}
                （最長 {formatSeconds(maxSeconds, withHours)}）
              </span>
            </div>
          )}

          {clip && (
            <div style={{ display: "grid", gap: "var(--bf-space-2)" }}>
              <audio src={clip.url} controls preload="metadata" aria-label="録った音声" style={{ width: "100%" }} />
              {sink && error && (
                <a href={clip.url} download={clip.file.name} {...buttonLinkProps("secondary")} style={{ justifySelf: "start" }}>
                  音声を端末に保存する
                </a>
              )}
              <span style={{ color: "var(--bf-muted-fg)", fontSize: "var(--bf-font-sm)" }}>
                長さ {formatSeconds(elapsed, withHours)}
              </span>
            </div>
          )}
        </div>
      }
    >
      {ask ? (
        <>
          <Button variant="secondary" onClick={ask === "back" ? leavePage : stopAndClose}>
            {ask === "back" ? "止めて離れる" : "止めて閉じる"}
          </Button>
          <Button onClick={keepRecording}>録音を続ける</Button>
        </>
      ) : (
      <>
      <Button variant="ghost" onClick={close} disabled={phase === "saving" || (phase === "recording" && !sink)}>
        閉じる
      </Button>
      {clip ? (
        <>
          <Button variant="secondary" onClick={retake} disabled={phase === "saving"}>
            {sink ? "捨てる" : "録り直す"}
          </Button>
          <Button onClick={() => void save()} disabled={phase === "saving"}>
            {phase === "saving" ? "保存しています…" : "使う"}
          </Button>
        </>
      ) : phase === "idle" ? (
        canRetry && (
          <Button variant="secondary" onClick={() => void startMic()}>
            マイクを再試行
          </Button>
        )
      ) : phase === "recording" ? (
        <Button variant="danger" onClick={stopRecording}>
          止める
        </Button>
      ) : (
        <Button onClick={startRecording} disabled={phase !== "ready"}>
          {phase === "starting" ? "マイクを起動しています…" : "録音を始める"}
        </Button>
      )}
      </>
      )}
    </Dialog>
  );
}
