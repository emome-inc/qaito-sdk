"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Loader2, MessageSquare, Mic, Minus, MoonStar, PauseCircle, Send, X } from "lucide-react";
import { FullscreenDialog } from "./FullscreenDialog";
import { useBfTier } from "./breakpoints";
import { acceptsAction, confirmFocusPlan, confirmResetKey } from "./assistant-confirm";
import { Dialog } from "./Dialog";

export type AssistantState = "idle" | "hasNews" | "listening" | "thinking" | "working" | "done" | "trouble";

/** 状態の文字（読み上げに流す）。呼ぶ側で差し替えられる */
export const ASSISTANT_STATE_LABELS: Record<AssistantState, string> = {
  idle: "お待ちしております",
  hasNews: "お伝えしたい事がございます",
  listening: "お伺いしています",
  thinking: "考えております",
  working: "操作しています",
  done: "できました",
  trouble: "うまくいきませんでした",
};

/** 画面にも短い字を出す状態（それ以外は読み上げだけ） */
const VISIBLE_STATES: ReadonlySet<AssistantState> = new Set([]);

export type AssistantAction = {
  label: string;
  onClick: () => void;
  /** 主の返事（お願いします 等）。1 つだけ。声で言われたときの強調も、呼ぶ側がこれで示す */
  primary?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  /** 動いている物を止めるボタン。出た直後でも受け付ける（承認・送信には付けない） */
  stops?: boolean;
  link?: boolean;
};

export type AssistantBubbleProps = {
  /** キャラクターの話し言葉（2〜3 行まで） */
  text: string;
  /** 返事のボタン（0〜3 個）。進み具合を伝えるときは無し */
  actions?: readonly AssistantAction[];
  /** できなかったこと・断りは alert で読み上げる */
  tone?: "status" | "alert";
  /** 閉じる（×）。下にある物を押せるように、吹き出しはいつでも閉じられる */
  onClose?: () => void;
  /**
   * 確かめの見分け（指示の ID 等）。替わると、返事を受け付けない間（ASSISTANT_ACTION_GUARD_MS）を始め直す。
   * 無ければ文とボタンの名前で見分ける（同じ文の別の確かめでは始め直さないので、指示のある確かめは渡す）
   */
  confirmKey?: string;
  /** 文の上の小さな見出し（「提案」「連絡」「報告」など・色や印は付けない） */
  heading?: string;
  /** 文の下の小さな添え書き（「なぜ: …」など） */
  note?: string;
  /** 消えていく途中（ふわっと消える。呼ぶ側が少しあとで吹き出しを外す） */
  leaving?: boolean;
};

/** 吹き出し 1 つ（キャラクターの言葉）。時刻・送り手の名前・履歴を持たない */
export function AssistantBubble({ text, actions = [], tone = "status", onClose, confirmKey: confirmId, heading, note, leaving = false }: AssistantBubbleProps) {
  const groupRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const [announce, setAnnounce] = useState(false);
  const stopsOnly = actions.length > 0 && actions.every((a) => a.stops);
  const confirmKey = confirmResetKey({ confirmKey: confirmId, text, labels: actions.map((a) => a.label), stopsOnly });
  useEffect(() => {
    if (!confirmKey) return;
    shownAt.current = Date.now();
    const root = bubbleRef.current?.closest(".bf-assistant") ?? bubbleRef.current;
    const active = typeof document === "undefined" ? null : document.activeElement;
    const plan = confirmFocusPlan(!!root && !!active && root.contains(active), stopsOnly, !!active?.matches("input, textarea"));
    if (plan === "focus-group") groupRef.current?.focus();
    setAnnounce(plan === "announce");
    const t = window.setTimeout(() => setAnnounce(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirmKey, stopsOnly]);
  return (
    <div ref={bubbleRef} className="bf-assistant__bubble" data-tone={tone} data-leaving={leaving || undefined}>
      {onClose ? (
        <button type="button" className="bf-assistant__bubble-close" aria-label="吹き出しを閉じる" onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      ) : null}
      <p className="bf-assistant__text" role={tone === "alert" ? "alert" : "status"} aria-live={tone === "alert" ? "assertive" : "polite"}>
        {heading ? <span className="bf-assistant__heading">{heading}</span> : null}
        {text}
      </p>
      {note ? <p className="bf-assistant__note">{note}</p> : null}
      {announce ? (
        <span className="bf-sr-only" role="alert">
          確かめがあります
        </span>
      ) : null}
      {actions.length > 0 ? (
        <div ref={groupRef} className="bf-assistant__actions" role="group" aria-label={stopsOnly ? "操作" : "確かめ"} tabIndex={-1}>
          {actions.slice(0, 3).map((a) => (
            <button
              key={a.label}
              type="button"
              className="bf-assistant__action"
              data-primary={a.primary || undefined}
              data-highlighted={a.highlighted || undefined}
              data-link={a.link || undefined}
              disabled={a.disabled}
              onClick={() => {
                if (acceptsAction(shownAt.current, Date.now(), a.stops)) a.onClick();
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** キャラクターの姿（絵は呼ぶ側の画像）。figure = 全身（白い地の上・角は丸め）／ round = 顔の丸 */
export function AssistantFace({
  name,
  src,
  state,
  stateLabel,
  size = 96,
  shape = "figure",
  sleeping = false,
  onClick,
  pressed,
}: {
  name: string;
  src: string;
  state: AssistantState;
  stateLabel: string;
  size?: number;
  shape?: "figure" | "round";
  /** 黙っている（ねむる）。動きを止める */
  sleeping?: boolean;
  onClick?: () => void;
  /** 話しかける欄が開いているか */
  pressed?: boolean;
}) {
  const [under, setUnder] = useState<string | null>(null);
  const [shown, setShown] = useState(src);
  if (shown !== src) {
    setUnder(shown);
    setShown(src);
  }
  const dropTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (dropTimer.current) clearTimeout(dropTimer.current);
  }, []);
  const settle = (loaded: string) => {
    if (loaded !== src) return;
    if (dropTimer.current) clearTimeout(dropTimer.current);
    dropTimer.current = setTimeout(() => setUnder(null), 300);
  };
  return (
    <button
      type="button"
      className="bf-assistant__face"
      data-state={sleeping ? "sleep" : state}
      data-shape={shape}
      style={{ "--bf-assistant-size": `${size}px` } as CSSProperties}
      aria-label={`${name}（${stateLabel}）`}
      aria-expanded={pressed}
      onClick={onClick}
    >
      <span className="bf-assistant__ring" aria-hidden="true" />
      {}
      {under && under !== src ? <img key={`under-${under}`} className="bf-assistant__img" data-under="" src={under} alt="" width={size} height={size} draggable={false} /> : null}
      {}
      <img
        key={src}
        className="bf-assistant__img"
        src={src}
        alt=""
        width={size}
        height={size}
        draggable={false}
        onLoad={() => settle(src)}
        onError={() => settle(src)}
      />
    </button>
  );
}

export type AssistantTask = {
  id: string;
  /** 「週間計画表を作成中」「週間計画表ができました」（利用者の名前は入れない） */
  label: string;
  status: "running" | "done" | "stopped";
  /** 押した（開いたボタンの要素を渡す。面をテーマの根へ portal するのに使う） */
  onOpen: (opener: HTMLElement) => void;
};

export type AssistantMenuItem = {
  id: string;
  /** SVG の絵（lucide など・絵文字は使わない） */
  icon: ReactNode;
  /** 読み上げの名前と、重ねたときの短い名前 */
  label: string;
  /** 押した（items を持つ印は、押すと小さな箱を開く / 畳むので呼ばれない） */
  onPress?: (opener: HTMLElement) => void;
  active?: boolean;
  disabled?: boolean;
  /** 押すと開く小さな箱の項目（設定 = 今日は黙って / 小さくする など・あとで足せる） */
  items?: readonly { id: string; label: string; onPress: () => void; active?: boolean }[];
};

/** 状態ごとの絵（公式の 8 枚の当て方の既定。呼ぶ側は faces で URL を渡す） */
export type AssistantFaces = Partial<Record<AssistantState | "sleep", string>>;

export type AssistantProps = {
  /** キャラクターの名前（「CoCo（居宅）」） */
  name: string;
  /** 既定の姿（URL）。状態ごとの絵は faces */
  faceSrc: string;
  faces?: AssistantFaces;
  /** 小さくしたときの顔の丸（無ければ faceSrc） */
  miniSrc?: string;
  /** 姿の形と大きさ（既定: 全身 96px） */
  shape?: "figure" | "round";
  size?: number;
  state: AssistantState;
  /** 状態の文字の差し替え */
  stateLabels?: Partial<Record<AssistantState, string>>;
  /** 吹き出し（無ければ出さない）。常に 1 つ */
  bubble?: AssistantBubbleProps | null;
  bubbleWhenMinimized?: boolean;
  raised?: boolean;
  /** 顔を押した（話しかける欄を開く / 閉じる・直前の吹き出しをもう一度出す 等は呼ぶ側） */
  onFaceClick?: () => void;
  /** 姿を押して開く物（呼び手の会話の箱など）が開いているか。姿の aria-expanded になる。省くと話しかける欄（input）の開閉 */
  expanded?: boolean;
  /** 話しかける 1 行の欄（open のときだけ出す） */
  input?: {
    open: boolean;
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    placeholder?: string;
    maxLength?: number;
    disabled?: boolean;
  };
  /** 声のボタン（押して話して、もう一度押して送る。または、聞き続けるかの切り替え。録音は呼ぶ側） */
  voice?: {
    supported: boolean;
    listening: boolean;
    /** 文字にしている間（押せない） */
    transcribing?: boolean;
    onToggle: () => void;
    /** ボタンの名前（聞いていないとき・聞いているとき）。聞き続ける型はここで渡す */
    startText?: string;
    stopText?: string;
    /** 使えないときの文（「マイクが使えません」） */
    unavailableText?: string;
  };
  /** 小さくした（顔だけの 44px の丸） */
  minimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
  /** 今日は黙っている（吹き出しを出さない・ねむる絵・呼ぶ側が日付で持つ） */
  quiet?: boolean;
  onQuietChange?: (quiet: boolean) => void;
  /** 下に張り付く操作列の高さ（px）。その上に避ける */
  bottomOffset?: number;
  /** 読み上げ用の領域の名前 */
  label?: string;
  /** 欄の下に添える物（「引っ込めた提案」の札など） */
  footer?: ReactNode;
  /** 作業中の札（最大 2 つ・キャラクターの左） */
  tasks?: readonly AssistantTask[];
  menu?: {
    items: readonly AssistantMenuItem[];
  };
  side?: { askIcon?: ReactNode; askLabel?: string };
  /** 姿の右上の小さな印（預かった仕事の数 など・小さくした丸にも付く）。text は画面の字、label は読み上げ */
  badge?: { text: string; label: string } | null;
  frame?: "square" | "circle";
  /**
   * 枠なしの絵（丸の線・地・影・輪を消し、絵だけを置く・足もとに薄い影）。並び・大きさは frame のまま。
   * 押せる所は絵の形にできる（CSS 変数 --bf-assistant-hit-shape に clip-path の形・既定は箱全体）
   */
  frameless?: boolean;
  /** 丸の姿（frame="circle"）の大きさ（広い幅・小さくしていないとき・px）。既定は 124（size がそれより大きければ size）。狭い幅は 96 のまま */
  circleSize?: number;
  /**
   * 絵の動き（枠なしの絵向け）。"soft" = 控えめ／"bold" = はっきり。絵が替わったらふわっと入れ替え、ふだんは足もとを軸に小さく揺れ、
   * ときどき弾む・知らせは 1 回跳ねる・考える / 作業中は小さく傾く。省くと部品の既定の動き。小さくしている間と、動きを減らす設定では止める。
   * 状態ごとの絵（faces）は呼ぶ側が渡す（部品が持つのは入れ替えの動き方だけ）
   */
  motion?: "soft" | "bold";
  /** 知らせの跳ねを出さない（もう出した声かけを読み直したあと。ゆっくりの揺れだけ）。motion のときだけ効く */
  calm?: boolean;
  /**
   * 吹き出しのボタンを、言葉に添える大きさ（見た目 32px・文字の幅・押せる所は 44px）で折り返して並べる。主（primary）は色の面・ほかは枠だけ。
   * 長い文は中で折り返す。同じ見た目の単独のボタンは .bf-assistant-btn。省くと今までの大きさ
   */
  actionWrap?: boolean;
  working?: boolean;
};

/** 右下のキャラクターの枠（キャラクター + 吹き出し 1 つ + 話しかける欄 + 声 + 小さくする・黙ってもらう） */
export function Assistant({
  name,
  faceSrc,
  faces,
  miniSrc,
  shape = "figure",
  size = 96,
  state,
  stateLabels,
  bubble,
  bubbleWhenMinimized = false,
  raised = false,
  onFaceClick,
  expanded,
  input,
  voice,
  minimized = false,
  onMinimizedChange,
  quiet = false,
  onQuietChange,
  bottomOffset = 0,
  label,
  footer,
  tasks = [],
  menu,
  frame = "square",
  frameless = false,
  circleSize,
  motion,
  calm = false,
  actionWrap = false,
  working = false,
  side,
  badge,
}: AssistantProps) {
  const rootRef = useRef<HTMLElement>(null);
  const faceWrapRef = useRef<HTMLSpanElement>(null);
  const menuOpen = !!menu && !minimized;
  const sideAsk = !!side && !!input?.open && !minimized;
  const [askOpen, setAskOpen] = useState(false);
  if (!sideAsk && askOpen) setAskOpen(false);
  const askBtnRef = useRef<HTMLButtonElement>(null);
  const askValueRef = useRef("");
  const inputValue = input?.value ?? "";
  useEffect(() => {
    askValueRef.current = inputValue;
  }, [inputValue]);
  const narrow = useBfTier() === "phone";
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const stateLabel = quiet ? "今日は静かにしております" : (stateLabels?.[state] ?? ASSISTANT_STATE_LABELS[state]);
  const src = minimized ? (miniSrc ?? faceSrc) : quiet ? (faces?.sleep ?? faces?.[state] ?? faceSrc) : (faces?.[state] ?? faceSrc);
  const faceUrls = [...new Set([faceSrc, miniSrc, ...Object.values(faces ?? {})].filter((u): u is string => !!u))].join("\n");
  useEffect(() => {
    for (const u of faceUrls.split("\n")) {
      if (!u) continue;
      const img = new Image();
      img.decoding = "async";
      img.src = u;
    }
  }, [faceUrls]);
  const showBubble = (!minimized || bubbleWhenMinimized) && !quiet && bubble && bubble.text !== "";
  const visibleState = !minimized && !quiet && VISIBLE_STATES.has(state) && !showBubble;
  const figureSize = minimized ? 44 : frame === "circle" ? (narrow ? 96 : (circleSize ?? Math.max(size, 124))) : size;
  const [boxOf, setBoxOf] = useState<string | null>(null);
  if (!menuOpen && boxOf !== null) setBoxOf(null);
  useEffect(() => {
    if (boxOf === null) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement | null)?.closest?.(".bf-assistant__orb-slot")) setBoxOf(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const opener = rootRef.current?.querySelector<HTMLButtonElement>(`[data-orb="${boxOf}"]`);
      setBoxOf(null);
      opener?.focus();
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [boxOf]);

  useEffect(() => {
    if (input?.open && !minimized && !side) inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input?.open, minimized]);
  useEffect(() => {
    if (!askOpen) return;
    inputRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.(".bf-assistant__ask")) return;
      if (askValueRef.current.trim() === "") setAskOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [askOpen]);

  const submit = () => {
    if (!input) return;
    const v = input.value.trim();
    if (v === "") return;
    input.onSubmit(v);
    if (side) {
      setAskOpen(false);
      askBtnRef.current?.focus();
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
    if (e.key === "Escape" && !e.nativeEvent.isComposing && side) {
      e.preventDefault();
      setAskOpen(false);
      askBtnRef.current?.focus();
      return;
    }
    if (e.key === "Escape" && !e.nativeEvent.isComposing && onFaceClick) {
      e.preventDefault();
      onFaceClick();
      faceWrapRef.current?.querySelector<HTMLElement>("button")?.focus();
    }
  };

  return (
    <section
      ref={rootRef}
      className="bf-assistant"
      data-menu={menuOpen || undefined}
      data-side={side ? "" : undefined}
      data-frame={frame}
      data-frameless={frameless || undefined}
      data-motion={motion}
      data-calm={(motion && calm) || undefined}
      data-action-wrap={actionWrap || undefined}
      data-talk={(!!menu && !!input?.open && !minimized) || undefined}
      data-minimized={minimized || undefined}
      data-quiet={quiet || undefined}
      data-raised={raised || undefined}
      style={{ "--bf-assistant-bottom": `${bottomOffset}px`, "--bf-assistant-figure": `${figureSize}px` } as CSSProperties}
      aria-label={label ?? name}
    >
      {showBubble ? <AssistantBubble {...bubble} /> : null}

      {!minimized && input?.open && !menu && !side ? (
        <div className="bf-assistant__talk">
          <label htmlFor={inputId} className="bf-assistant__sr">
            {name}に話しかける
          </label>
          <input
            ref={inputRef}
            id={inputId}
            className="bf-assistant__input"
            type="text"
            value={input.value}
            maxLength={input.maxLength ?? 300}
            placeholder={input.placeholder ?? `${name}に話しかける`}
            disabled={input.disabled}
            onChange={(e) => input.onChange(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <button type="button" className="bf-assistant__icon" aria-label="送る" disabled={input.disabled || input.value.trim() === ""} onClick={submit}>
            <Send aria-hidden="true" />
          </button>
          {voice ? (
            <button
              type="button"
              className="bf-assistant__icon bf-assistant__mic"
              data-listening={voice.listening || undefined}
              aria-pressed={voice.listening}
              aria-label={!voice.supported ? (voice.unavailableText ?? "マイクが使えません") : voice.listening ? (voice.stopText ?? "話し終えて送る") : (voice.startText ?? "声で話しかける")}
              title={!voice.supported ? (voice.unavailableText ?? "マイクが使えません") : undefined}
              disabled={!voice.supported || voice.transcribing}
              onClick={voice.onToggle}
            >
              <Mic aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {!minimized && input?.open && !menu && !side && (onQuietChange || footer) ? (
        <div className="bf-assistant__tools">
          {onQuietChange ? (
            <button type="button" className="bf-assistant__tool" aria-pressed={quiet} onClick={() => onQuietChange(!quiet)}>
              <MoonStar aria-hidden="true" />
              {quiet ? "また話しかけてもらう" : "今日は黙って"}
            </button>
          ) : null}
          {footer}
        </div>
      ) : null}

      <div className="bf-assistant__dock">
        {}
        {!minimized && (tasks.length > 0 || (menu && input?.open) || sideAsk) ? (
          <div className="bf-assistant__side">
        {!minimized && tasks.length > 0 ? (
          <div className="bf-assistant__tasks">
            {tasks.slice(0, 2).map((t) => (
              <button key={t.id} type="button" className="bf-assistant__task" data-status={t.status} onClick={(e) => t.onOpen(e.currentTarget)}>
                {t.status === "running" ? (
                  <Loader2 className="bf-assistant__task-spin" aria-hidden="true" />
                ) : t.status === "done" ? (
                  <CheckCircle2 aria-hidden="true" />
                ) : (
                  <PauseCircle aria-hidden="true" />
                )}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        ) : null}
            {sideAsk && input ? (
              <div className="bf-assistant__ask">
                {askOpen ? (
                  <div className="bf-assistant__field" id={`${inputId}-field`}>
                    <label htmlFor={inputId} className="bf-assistant__sr">
                      {side?.askLabel ?? `${name}に頼む`}
                    </label>
                    <input
                      ref={inputRef}
                      id={inputId}
                      className="bf-assistant__input"
                      type="text"
                      value={input.value}
                      maxLength={input.maxLength ?? 300}
                      placeholder={input.placeholder ?? `${name}に頼む`}
                      disabled={input.disabled}
                      onChange={(e) => input.onChange(e.target.value)}
                      onKeyDown={onKeyDown}
                    />
                    <button type="button" className="bf-assistant__icon" aria-label="送る" disabled={input.disabled || input.value.trim() === ""} onClick={submit}>
                      <Send aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
                <button
                  ref={askBtnRef}
                  type="button"
                  className="bf-assistant__icon bf-assistant__round"
                  aria-label={side?.askLabel ?? `${name}に頼む`}
                  title={side?.askLabel ?? `${name}に頼む`}
                  aria-expanded={askOpen}
                  aria-controls={askOpen ? `${inputId}-field` : undefined}
                  data-active={askOpen || undefined}
                  onClick={() => {
                    if (askOpen && input.value.trim() !== "") inputRef.current?.focus();
                    else setAskOpen(!askOpen);
                  }}
                >
                  {side?.askIcon ?? <MessageSquare aria-hidden="true" />}
                </button>
                {voice ? (
                  <button
                    type="button"
                    className="bf-assistant__icon bf-assistant__mic bf-assistant__round"
                    data-listening={voice.listening || undefined}
                    aria-pressed={voice.listening}
                    aria-label={!voice.supported ? (voice.unavailableText ?? "マイクが使えません") : voice.listening ? (voice.stopText ?? "話し終えて送る") : (voice.startText ?? "声で頼む")}
                    title={!voice.supported ? (voice.unavailableText ?? "マイクが使えません") : voice.listening ? (voice.stopText ?? "話し終えて送る") : (voice.startText ?? "声で頼む")}
                    disabled={!voice.supported || voice.transcribing}
                    onClick={voice.onToggle}
                  >
                    <Mic aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}
            {menu && input?.open ? (
              <div className="bf-assistant__talk bf-assistant__talk--side">
                <label htmlFor={inputId} className="bf-assistant__sr">
                  {name}に話しかける
                </label>
                <input
                  ref={inputRef}
                  id={inputId}
                  className="bf-assistant__input"
                  type="text"
                  value={input.value}
                  maxLength={input.maxLength ?? 300}
                  placeholder={input.placeholder ?? `${name}に話しかける`}
                  disabled={input.disabled}
                  onChange={(e) => input.onChange(e.target.value)}
                  onKeyDown={onKeyDown}
                />
                <button type="button" className="bf-assistant__icon" aria-label="送る" disabled={input.disabled || input.value.trim() === ""} onClick={submit}>
                  <Send aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
        {}
        <span className={visibleState ? "bf-assistant__state" : "bf-assistant__sr"} role="status" aria-live="polite">
          {stateLabel}
        </span>
        {}
        {!minimized && onMinimizedChange && !menu && !side ? (
          <button type="button" className="bf-assistant__mini" aria-label={`${name}を小さくする`} onClick={() => onMinimizedChange(true)}>
            <Minus aria-hidden="true" />
          </button>
        ) : null}
        <span ref={faceWrapRef} className="bf-assistant__facewrap">
          <AssistantFace
            name={name}
            src={src}
            state={state}
            stateLabel={stateLabel}
            size={figureSize}
            shape={minimized || frame === "circle" ? "round" : shape}
            sleeping={quiet}
            pressed={expanded ?? input?.open}
            onClick={minimized && onMinimizedChange ? () => onMinimizedChange(false) : onFaceClick}
          />
          {}
          {state === "thinking" && !minimized && !quiet ? (
            <span className="bf-assistant__think" data-kind="think" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          ) : state === "working" && !minimized && !quiet ? (
            <span className="bf-assistant__think" data-kind="work" aria-hidden="true">
              <i />
            </span>
          ) : null}
          {badge ? (
            <span className="bf-assistant__badge">
              <span aria-hidden="true">{badge.text}</span>
              <span className="bf-assistant__sr">{badge.label}</span>
            </span>
          ) : null}
          {}
          {!minimized && side && onMinimizedChange ? (
            <button type="button" className="bf-assistant__corner-min" aria-label={`${name}を小さくする`} title="小さくする" onClick={() => onMinimizedChange(true)}>
              <Minus aria-hidden="true" />
            </button>
          ) : null}
          {}
          {menuOpen && menu ? (
            <span className="bf-assistant__menu" role="group" aria-label={`${name}の操作`}>
              {menu.items.map((it, i) => {
                const slot =
                  (frame === "circle" ? circleSlots(menu.items.length, figureSize) : edgeSlots(menu.items.length, figureSize))[i] ??
                  ({ x: 0, y: 0, edge: "left" } as const);
                const { x, y } = slot;
                const boxOpen = boxOf === it.id && !!it.items;
                return (
                  <span key={it.id} className="bf-assistant__orb-slot" style={{ "--bf-orb-x": `${x}px`, "--bf-orb-y": `${y}px`, "--bf-orb-i": i } as CSSProperties}>
                    <button
                      type="button"
                      className="bf-assistant__orb"
                      data-orb={it.id}
                      data-edge={slot.edge === "top" && x > figureSize * 0.6 ? "right" : slot.edge}
                      data-active={it.active || boxOpen || undefined}
                      aria-label={it.label}
                      aria-pressed={it.items ? undefined : it.active === undefined ? undefined : it.active}
                      aria-expanded={it.items ? boxOpen : undefined}
                      disabled={it.disabled}
                      onClick={(e) => (it.items ? setBoxOf(boxOpen ? null : it.id) : it.onPress?.(e.currentTarget))}
                    >
                      <span className="bf-assistant__orb-dot">{it.icon}</span>
                      <span className="bf-assistant__orb-label" aria-hidden="true">
                        {it.label}
                      </span>
                    </button>
                    {boxOpen && it.items ? (
                      <span className="bf-assistant__orb-box" role="group" aria-label={it.label}>
                        {it.items.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            className="bf-assistant__orb-box-item"
                            aria-pressed={sub.active === undefined ? undefined : sub.active}
                            onClick={() => {
                              setBoxOf(null);
                              sub.onPress();
                            }}
                          >
                            {sub.label}
                          </button>
                        ))}
                      </span>
                    ) : null}
                  </span>
                );
              })}
              {}
              {onMinimizedChange ? (
                <span
                  className="bf-assistant__orb-slot"
                  style={
                    {
                      "--bf-orb-x": `${frame === "circle" ? Math.round(figureSize / 2 + (figureSize / 2) * Math.cos((140 * Math.PI) / 180)) : 0}px`,
                      "--bf-orb-y": `${frame === "circle" ? Math.round(figureSize / 2 + (figureSize / 2) * Math.sin((140 * Math.PI) / 180)) : figureSize}px`,
                      "--bf-orb-i": menu.items.length,
                    } as CSSProperties
                  }
                >
                  <button type="button" className="bf-assistant__orb" data-orb="minimize" data-edge="left" aria-label="小さくする" onClick={() => onMinimizedChange(true)}>
                    <span className="bf-assistant__orb-dot">
                      <Minus aria-hidden="true" />
                    </span>
                    <span className="bf-assistant__orb-label" aria-hidden="true">
                      小さくする
                    </span>
                  </button>
                </span>
              ) : null}
            </span>
          ) : null}
        </span>
      </div>
      {}
      <AssistantWorkingGlow active={working} announce={state !== "working"} />
    </section>
  );
}

let lastGlowSaid = 0;

export function AssistantWorkingGlow({
  active,
  sayText = "画面を操作しています",
  announce = true,
  dim = false,
}: {
  active: boolean;
  sayText?: string;
  dim?: boolean;
  /** 読み上げに出すか（呼ぶ側が同じ事を別に読み上げるときは false） */
  announce?: boolean;
}) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [say, setSay] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [was, setWas] = useState(active);
  if (was !== active) {
    setWas(active);
    if (!active) setLeaving(true);
    else setSay(false);
  }
  useEffect(() => {
    if (!active || !announce) return;
    const now = Date.now();
    if (now - lastGlowSaid < 60_000) return;
    lastGlowSaid = now;
    const id = window.requestAnimationFrame(() => setSay(true));
    return () => window.cancelAnimationFrame(id);
  }, [active, announce]);
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => setLeaving(false), 200);
    return () => window.clearTimeout(t);
  }, [leaving]);
  useEffect(() => {
    const a = anchorRef.current;
    if (!a) return;
    const root = (a.closest(".bf-root, [class*='bf-theme-']") as HTMLElement | null) ?? document.body;
    const pick = () => setHost([...document.querySelectorAll<HTMLElement>("dialog[open]")].at(-1) ?? root);
    pick();
    if (!active) return;
    const mo = new MutationObserver(pick);
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
    return () => mo.disconnect();
  }, [active]);
  return (
    <span ref={anchorRef} hidden>
      {host
        ? createPortal(
            <>
              {active || leaving ? <span className="bf-assistant-glow" data-leaving={!active || undefined} data-dim={dim || undefined} aria-hidden="true" /> : null}
              <span className="bf-assistant__sr" role="status" aria-live="polite">
                {active && say ? sayText : ""}
              </span>
            </>,
            host,
          )
        : null}
    </span>
  );
}

function edgeSlots(n: number, frame: number): { x: number; y: number; edge: "left" | "top" }[] {
  const STEP = 44;
  const out: { x: number; y: number; edge: "left" | "top" }[] = [];
  for (let y = frame - STEP; y > 30 && out.length < n; y -= STEP) out.push({ x: 0, y, edge: "left" });
  if (out.length < n) out.push({ x: 0, y: 0, edge: "left" });
  for (let x = STEP; x <= frame - 8 && out.length < n; x += STEP) out.push({ x, y: 0, edge: "top" });
  return out;
}

/**
 * 丸の枠に付いた印の置き場（同じ座標・中心は丸の縁の線の上）。左（少し下）〜上（少し右）の弧に等しい間で置く。右と下は画面の端なので使わない。
 * 間の角度は、40px の印がぶつからない長さ（46px）が取れる角度以上
 */
function circleSlots(n: number, d: number): { x: number; y: number; edge: "left" | "top" }[] {
  const r = d / 2;
  const step = Math.max(45, ((46 / r) * 180) / Math.PI);
  const end = d < 110 ? 318 : 335;
  const start = Math.min(200, end - step * Math.max(0, n - 1));
  const GAP = 70;
  const left = Math.ceil(n / 2);
  const degOf = (i: number): number =>
    d >= 110 && n >= 2 ? (i < left ? 270 - GAP / 2 - step * (left - 1 - i) : 270 + GAP / 2 + step * (i - left)) : start + step * i;
  const out: { x: number; y: number; edge: "left" | "top" }[] = [];
  for (let i = 0; i < n; i++) {
    const deg = degOf(i);
    const rad = (deg * Math.PI) / 180;
    out.push({ x: Math.round(r + r * Math.cos(rad)), y: Math.round(r + r * Math.sin(rad)), edge: deg < 235 ? "left" : "top" });
  }
  return out;
}

/** 行動の記録の 1 行（話し言葉の短い行。時刻・送り手は持たない） */
export type AssistantWorkStep = { id: string; text: string };

export function AssistantWorkDialog({
  open,
  onClose,
  title,
  opener,
  status,
  steps,
  children,
  onStop,
  onOpenResult,
  onUndo,
  width = "wide",
}: {
  open: boolean;
  onClose: () => void;
  /** 「CoCo（居宅）の作業」 */
  title: string;
  /** 開いたボタン（テーマの根を探す・閉じたらフォーカスを戻す） */
  opener: HTMLElement | null;
  status: "running" | "done" | "stopped";
  steps: readonly AssistantWorkStep[];
  /** 作業画面（紙・読むだけ）。無ければ行動の記録だけ（「今日の記録」として開くとき） */
  children?: ReactNode;
  onStop?: () => void;
  onOpenResult?: () => void;
  onUndo?: () => void;
  width?: "wide" | "full";
}) {
  if (!open) return null;
  const host = (opener?.closest(".bf-root, [class*='bf-theme-']") as HTMLElement | null) ?? (typeof document !== "undefined" ? document.body : null);
  const shown = steps.slice(-10);
  const dialog = (
    <FullscreenDialog
      open={open}
      title={title}
      onClose={onClose}
      width={width}
      returnFocusTo={() => opener}
      actions={
        <span className="bf-assistant-work__bar">
          {status === "running" && onStop ? (
            <button type="button" className="bf-assistant-work__btn" onClick={onStop}>
              止める
            </button>
          ) : null}
          {status === "done" && onUndo ? (
            <button type="button" className="bf-assistant-work__btn" onClick={onUndo}>
              元に戻す
            </button>
          ) : null}
          {status === "done" && onOpenResult ? (
            <button type="button" className="bf-assistant-work__btn" data-primary="" onClick={onOpenResult}>
              できた物を開く
            </button>
          ) : null}
        </span>
      }
    >
      <div className="bf-assistant-work" data-log-only={children ? undefined : ""}>
        {children ? <ScaledPaper>{children}</ScaledPaper> : null}
        <ol className="bf-assistant-work__steps" aria-label="行動の記録" aria-live="polite">
          {shown.map((st, i) => (
            <li key={st.id} className="bf-assistant-work__step" data-current={(status === "running" && i === shown.length - 1) || undefined}>
              {st.text}
            </li>
          ))}
        </ol>
      </div>
    </FullscreenDialog>
  );
  return host ? createPortal(dialog, host) : dialog;
}

/** 紙を枠の幅に合わせて縮めて全体を見せる（読むだけ・倍率の下限 0.5。拡大はしない） */
function ScaledPaper({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ scale: 1, height: 0 });
  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const ro = new ResizeObserver(() => {
      const scale = Math.max(0.5, Math.min(1, o.clientWidth / Math.max(1, i.scrollWidth)));
      setView({ scale, height: i.scrollHeight * scale });
    });
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} className="bf-assistant-work__paper" style={{ height: view.height || undefined }} aria-label="作業画面（読むだけ）" role="group">
      <div ref={inner} className="bf-assistant-work__paper-inner" style={{ transform: `scale(${view.scale})` }} inert>
        {children}
      </div>
    </div>
  );
}

/** 今日の記録の 1 行（時刻・した事・頼まれた言葉〔短く〕）。欄に入れた中身（本文）は入れない */
export type AssistantLogEntry = { id: string; time?: string; text: string; request?: string };

export function AssistantLogDialog({
  open,
  onClose,
  title,
  origin,
  entries,
  emptyText = "今日はまだ何もしておりません",
  closeLabel = "閉じる",
}: {
  open: boolean;
  onClose: () => void;
  /** 「CoCo（居宅）の今日の記録」 */
  title: string;
  /** ログの印（広がって開く元・閉じたらフォーカスを戻す） */
  origin: HTMLElement | null;
  /** 古い順（表示は新しい物が上） */
  entries: readonly AssistantLogEntry[];
  emptyText?: string;
  closeLabel?: string;
}) {
  const host = (origin?.closest(".bf-root, [class*='bf-theme-']") as HTMLElement | null) ?? (typeof document !== "undefined" ? document.body : null);
  const shown = [...entries].reverse();
  const dialog = (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="md"
      origin={origin}
      body={
        shown.length === 0 ? (
          <p className="bf-assistant-log__empty">{emptyText}</p>
        ) : (
          <ol className="bf-assistant-log">
            {shown.map((e) => (
              <li key={e.id} className="bf-assistant-log__item">
                {e.time ? <span className="bf-assistant-log__time">{e.time}</span> : null}
                <span className="bf-assistant-log__text">{e.text}</span>
                {e.request ? <span className="bf-assistant-log__req">頼まれた言葉: {e.request}</span> : null}
              </li>
            ))}
          </ol>
        )
      }
    >
      <button type="button" className="bf-assistant-work__btn" onClick={onClose}>
        {closeLabel}
      </button>
    </Dialog>
  );
  return host ? createPortal(dialog, host) : dialog;
}
