"use client";

import { cloneElement, isValidElement, useId, useState, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Lock, Send } from "lucide-react";
import { Button, buttonLinkProps } from "./Button";
import { Dialog } from "./Dialog";
import { Textarea } from "./Input";

export type PermissionRequestProps = {
  /** 送る（ひと言は空でもよい）。false を返すと送れなかった扱い（もう一度押せる） */
  onRequest: (note: string) => Promise<boolean | void> | boolean | void;
  /** もうお願いしてある（開いたときから「お願い済みです」） */
  requested?: boolean;
  label?: string;
  noteLabel?: string;
  doneText?: string;
  failText?: string;
};

export function PermissionRequest({
  onRequest,
  requested = false,
  label = "管理者にお願いする",
  noteLabel = "管理者へのひと言（任意）",
  doneText = "お願い済みです",
  failText = "送れませんでした。もう一度お試しください",
}: PermissionRequestProps): ReactNode {
  const [state, setState] = useState<"idle" | "open" | "sending" | "done" | "failed">(requested ? "done" : "idle");
  const [note, setNote] = useState("");
  const noteId = useId();
  if (state === "done") {
    return (
      <p className="bf-permreq bf-permreq--done" role="status">
        {doneText}
      </p>
    );
  }
  if (state === "idle") {
    return (
      <div className="bf-permreq">
        <Button variant="secondary" onClick={() => setState("open")}>
          {label}
        </Button>
      </div>
    );
  }
  const send = async () => {
    setState("sending");
    try {
      const r = await onRequest(note.trim());
      setState(r === false ? "failed" : "done");
    } catch {
      setState("failed");
    }
  };
  return (
    <div className="bf-permreq bf-permreq--open">
      <label className="bf-permreq__label" htmlFor={noteId}>
        {noteLabel}
      </label>
      <Textarea id={noteId} rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="bf-permreq__actions">
        <Button variant="primary" loading={state === "sending"} onClick={() => void send()}>
          <Send aria-hidden="true" />
          送る
        </Button>
      </div>
      {state === "failed" ? (
        <p className="bf-permreq__fail" role="alert">
          {failText}
        </p>
      ) : null}
    </div>
  );
}

export type PermissionNeededDialogProps = {
  open: boolean;
  onClose: () => void;
  /** 開くもの（アプリの名前など）。題は「〜は開けません」 */
  name: string;
  /** 理由（「今の権限では開けません。〜の閲覧の権限が要ります。」） */
  reason: string;
  /** 押した印（広がる・縮む中心） */
  origin?: HTMLElement | null;
  /** お願いの口（渡したときだけ〔管理者にお願いする〕を出す） */
  request?: PermissionRequestProps;
  /** 管理者向けの権限管理の画面（権限管理に入れる人にだけ使う側が渡す） */
  adminHref?: string;
  adminLabel?: string;
  closeLabel?: string;
};

export function PermissionNeededDialog({
  open,
  onClose,
  name,
  reason,
  origin,
  request,
  adminHref,
  adminLabel = "権限管理を開く",
  closeLabel = "閉じる",
}: PermissionNeededDialogProps): ReactNode {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      origin={origin ?? null}
      title={`${name}は開けません`}
      description={reason}
      body={request ? <PermissionRequest {...request} /> : undefined}
    >
      {adminHref ? (
        <a href={adminHref} {...buttonLinkProps("ghost")}>
          {adminLabel}
        </a>
      ) : null}
      <Button variant="secondary" onClick={onClose}>
        {closeLabel}
      </Button>
    </Dialog>
  );
}

type EntryChildProps = {
  className?: string;
  href?: string;
  onClick?: (e: MouseEvent) => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  "aria-disabled"?: boolean | "true" | "false";
  "aria-describedby"?: string;
  role?: string;
  tabIndex?: number;
};

export type GatedEntryProps = {
  /** 開けない理由（null なら子をそのまま描く＝開ける） */
  reason: string | null | undefined;
  /** 入口の名前（箱の題） */
  name: string;
  request?: PermissionRequestProps;
  adminHref?: string;
  adminLabel?: string;
  /** 入口 1 つ（a / button / カード）。移動先（href）は外す */
  children: ReactElement;
};

export function GatedEntry({ reason, name, request, adminHref, adminLabel, children }: GatedEntryProps): ReactNode {
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const descId = useId();
  if (!reason || !isValidElement<EntryChildProps>(children)) return children;
  const show = (el: HTMLElement) => {
    setOpener(el);
    setOpen(true);
  };
  const child = cloneElement(children, {
    className: `${children.props.className ?? ""} bf-gated-entry`.trim(),
    href: undefined,
    role: children.props.role ?? "button",
    tabIndex: 0,
    "aria-disabled": "true",
    "aria-describedby": descId,
    onClick: (e: MouseEvent) => {
      e.preventDefault();
      show(e.currentTarget as HTMLElement);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        show(e.currentTarget as HTMLElement);
      }
    },
  });
  return (
    <span className="bf-gated-entry__wrap">
      {child}
      {}
      <span className="bf-gated-entry__lock" aria-hidden="true">
        <Lock />
      </span>
      {}
      <span id={descId} className="bf-gated-entry__sr">
        開けません。{reason}
      </span>
      {open && typeof document !== "undefined"
        ? createPortal(
            <PermissionNeededDialog
              open={open}
              onClose={() => setOpen(false)}
              name={name}
              reason={reason}
              origin={opener}
              {...(request ? { request } : {})}
              {...(adminHref ? { adminHref } : {})}
              {...(adminLabel ? { adminLabel } : {})}
            />,
            opener?.closest<HTMLElement>(".bf-root, [class*='bf-theme-']") ?? document.body,
          )
        : null}
    </span>
  );
}
