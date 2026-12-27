
import type {
  AudioRecording,
  AudioRecordingActivity,
  AudioRecordingSession,
  AudioRecordingSessionGrant,
  AudioRecordingShareFacility,
  AudioRecordingTranscript,
  AudioRecordingUploadGrant,
  BeginAudioRecordingInput,
  CreateAudioRecordingInput,
  ListAudioRecordingsParams,
  ResumeAudioRecordingInput,
  StartAudioRecordingInput,
  StopAudioRecordingInput,
} from "../types.js";
import { pathParam } from "../path-param.js";
import { buildQueryString } from "../serialize.js";
import type { SdkTransport } from "../transport.js";

/**
 * 録音 — 区切りごとに送る録音・ファイルの取り込み・共有・再生・文字と要約。casing = snake_case。
 *
 * 使えるのは Qaito の自社アプリのログインだけ（API キー・PAT・外の連携アプリは 403 `CREDENTIAL_NOT_ALLOWED`）。
 * 音声は api を通さず、応答の `upload.url` へ `upload.headers` を全部付けて直接 PUT する。
 */
export function createRecordingNamespace(tx: SdkTransport) {
  return {
    /** 録音の一覧（自分が扱う物 / 共有で見える物） GET /recording/recordings */
    list: (params?: ListAudioRecordingsParams) =>
      tx.request<import("@qaito/schemas/recording-foundation").RecordingList>("GET", `/recording/recordings${buildQueryString(params)}`),
    /** 録音 1 件 GET /recording/recordings/:id */
    get: (id: string) => tx.request<AudioRecording>("GET", `/recording/recordings/${pathParam(id, "id")}`),
    /** 音声ファイルの取り込みを始める（置き先の URL を返す）。置いたら commit POST /recording/recordings */
    create: (input: CreateAudioRecordingInput) =>
      tx.request<AudioRecordingUploadGrant>("POST", "/recording/recordings", input),
    /** 置いたファイルを確かめて取り込みを確定する POST /recording/recordings/:id/commit */
    commit: (id: string) =>
      tx.request<AudioRecording>("POST", `/recording/recordings/${pathParam(id, "id")}/commit`),
    /** 題名を変える・一覧から隠す PATCH /recording/recordings/:id */
    update: (id: string, input: import("@qaito/schemas/recording-foundation").UpdateRecordingInput) =>
      tx.request<AudioRecording>("PATCH", `/recording/recordings/${pathParam(id, "id")}`, input),
    /** 共有の範囲を変える（業務の録音は変えられない） PUT /recording/recordings/:id/sharing */
    setSharing: (id: string, input: import("@qaito/schemas/recording-foundation").SetRecordingSharingInput) =>
      tx.request<AudioRecording>("PUT", `/recording/recordings/${pathParam(id, "id")}/sharing`, input),
    /** 再生の URL（300 秒） GET /recording/recordings/:id/playback-url */
    playbackUrl: (id: string) =>
      tx.request<{ url: string; expires_in: number }>("GET", `/recording/recordings/${pathParam(id, "id")}/playback-url`),
    /** 今動いている自分の録音と処理の進み具合（全端末ぶん） GET /recording/recordings/activity */
    activity: () => tx.request<AudioRecordingActivity>("GET", "/recording/recordings/activity"),
    /** 共有先に選べる自分の事業所（`facility:read` は要らない） GET /recording/recordings/share-facilities */
    shareFacilities: () =>
      tx.request<{ items: AudioRecordingShareFacility[] }>("GET", "/recording/recordings/share-facilities"),
    /** 録っている間の口（始める・続ける・区切り・合図・止める） */
    sessions: {
      /** 録音を始める。同じ `client_token` の再送は同じ録音を返す POST /recording/recordings/sessions */
      start: (input: StartAudioRecordingInput) =>
        tx.request<AudioRecordingSessionGrant>("POST", "/recording/recordings/sessions", input),
      /** 締めていない自分の録音 GET /recording/recordings/sessions/open */
      listOpen: () =>
        tx.request<{ items: { recording: AudioRecording; session: AudioRecordingSession }[] }>("GET", "/recording/recordings/sessions/open"),
      /** 業務の画面が用意した録音（`waiting_start`）を始める POST /recording/recordings/:id/start */
      begin: (id: string, input: BeginAudioRecordingInput) =>
        tx.request<AudioRecordingSessionGrant>("POST", `/recording/recordings/${pathParam(id, "id")}/start`, input),
      /** 同じ端末で続きを録る（札が替わる） POST /recording/recordings/:id/resume */
      resume: (id: string, input: ResumeAudioRecordingInput) =>
        tx.request<AudioRecordingSessionGrant>("POST", `/recording/recordings/${pathParam(id, "id")}/resume`, input),
      /** 区切り 1 つの置き先。PUT の 412 は「もう届いている」 POST /recording/recordings/:id/chunks */
      chunk: (id: string, input: import("@qaito/schemas/recording-foundation").IssueRecordingChunkInput) =>
        tx.request<import("@qaito/schemas/recording-foundation").RecordingChunkGrant>("POST", `/recording/recordings/${pathParam(id, "id")}/chunks`, input),
      /** 録っている合図（止める依頼が応答に載る） POST /recording/recordings/:id/heartbeat */
      heartbeat: (id: string, input: import("@qaito/schemas/recording-foundation").RecordingHeartbeatInput) =>
        tx.request<import("@qaito/schemas/recording-foundation").RecordingSignals>("POST", `/recording/recordings/${pathParam(id, "id")}/heartbeat`, input),
      /** 部ごとの区切りの数を伝えて締める POST /recording/recordings/:id/stop */
      stop: (id: string, input: StopAudioRecordingInput) =>
        tx.request<AudioRecording>("POST", `/recording/recordings/${pathParam(id, "id")}/stop`, input),
      /** 録音の画面を離れる合図（締めない） POST /recording/recordings/:id/release */
      release: (id: string, input: import("@qaito/schemas/recording-foundation").ReleaseRecordingInput) =>
        tx.request<void>("POST", `/recording/recordings/${pathParam(id, "id")}/release`, input),
      /** 別の画面・端末から止めるよう頼む POST /recording/recordings/:id/stop-request */
      requestStop: (id: string) =>
        tx.request<void>("POST", `/recording/recordings/${pathParam(id, "id")}/stop-request`),
      /** 話しながら文字を出すかを切り替える POST /recording/recordings/:id/live */
      setLive: (id: string, input: { enabled: boolean }) =>
        tx.request<void>("POST", `/recording/recordings/${pathParam(id, "id")}/live`, input),
    },
    /** 文字起こしと要約 */
    transcript: {
      /** 文字と要約（まだなら null） GET /recording/recordings/:id/transcript */
      get: (id: string) =>
        tx.request<{ transcript: AudioRecordingTranscript | null }>("GET", `/recording/recordings/${pathParam(id, "id")}/transcript`),
      /** 失敗した文字起こしをやり直す POST /recording/recordings/:id/transcript */
      retry: (id: string) =>
        tx.request<AudioRecording>("POST", `/recording/recordings/${pathParam(id, "id")}/transcript`),
    },
  };
}
