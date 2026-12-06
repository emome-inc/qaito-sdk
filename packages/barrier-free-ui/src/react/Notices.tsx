"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { FeedbackIcon } from "./Feedback";

export type NotifyTone = "success" | "info";

export interface NotifyInput {
  /** 何をしたか（太字の 1 行）。例:「未提出にもどしました」 */
  title: ReactNode;
  /** 対象・結果の補足（1〜2 行） */
  body?: ReactNode;
  /**
   * 次に行く先（リンク 1 つ）や、この結果への操作（「元に戻す」など）。
   * 関数で渡すと、その通知を閉じる関数を受け取れる（押したら閉じて、二度押しさせないため）
   */
  action?: ReactNode | ((close: () => void) => ReactNode);
  tone?: NotifyTone;
}

interface NoticeItem extends NotifyInput {
  id: number;
  createdAt: number;
}

type Notify = (notice: NotifyInput) => void;

const NoticeContext = createContext<Notify | null>(null);

/**
 * 通知を出す関数。NoticeProvider の外（テスト・単体の部品）では null を返すので、
 * 呼び出し側はそのときだけその場の Feedback に戻す。
 */
export function useNotify(): Notify | null {
  return useContext(NoticeContext);
}

/** 画面が移った直前（この時間内）に出した通知は、移った先でも残す（保存してから移る操作のため） */
const CARRY_OVER_MS = 1500;

export function NoticeProvider({
  children,
  resetKey,
  max = 3,
  duration = 3000,
}: {
  children: ReactNode;
  /** 画面が変わったことを表す値（Next.js なら pathname）。変わると古い通知を閉じる */
  resetKey?: string;
  /** 同時に出す数の上限 */
  max?: number;
  /** 自分で閉じるまでの時間（ミリ秒）。null なら自分では閉じない */
  duration?: number | null;
}) {
  const [items, setItems] = useState<NoticeItem[]>([]);
  const nextId = useRef(1);

  const notify = useCallback<Notify>((notice) => {
    const item = { ...notice, id: nextId.current++, createdAt: Date.now() };
    setItems((prev) => [item, ...prev].slice(0, max));
  }, [max]);
  const close = useCallback((id: number) => setItems((prev) => prev.filter((n) => n.id !== id)), []);

  const firstKey = useRef(resetKey);
  useEffect(() => {
    if (resetKey === firstKey.current) return;
    firstKey.current = resetKey;
    const now = Date.now();
    setItems((prev) => prev.filter((n) => now - n.createdAt < CARRY_OVER_MS));
  }, [resetKey]);

  const value = useMemo(() => notify, [notify]);
  return (
    <NoticeContext.Provider value={value}>
      {children}
      {}
      <div className="bf-notices" role="status" aria-live="polite">
        {items.map((n) => <Notice key={n.id} notice={n} duration={duration} onClose={() => close(n.id)} />)}
      </div>
    </NoticeContext.Provider>
  );
}

/** 通知 1 件。duration で自分で閉じる。ポインタを載せている間・中にフォーカスがある間は数えない */
function Notice({ notice: n, duration, onClose }: { notice: NoticeItem; duration: number | null; onClose: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (duration === null || hovered || focused) return;
    const timer = window.setTimeout(() => closeRef.current(), duration);
    return () => window.clearTimeout(timer);
  }, [duration, hovered, focused]);
  return (
    <div className="bf-notice" data-tone={n.tone ?? "success"}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false); }}>
      <span className="bf-notice__icon" aria-hidden="true"><FeedbackIcon tone={n.tone ?? "success"} /></span>
      <div className="bf-notice__body">
        <div className="bf-notice__title">{n.title}</div>
        {n.body && <div className="bf-notice__text">{n.body}</div>}
        {n.action && <div className="bf-notice__action">{typeof n.action === "function" ? n.action(onClose) : n.action}</div>}
      </div>
      <button type="button" className="bf-notice__close" aria-label="お知らせを閉じる" onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
