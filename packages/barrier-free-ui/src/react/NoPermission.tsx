import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { HoverHint } from "./HoverHint";
import { buttonLinkProps } from "./Button";
import { PermissionRequest, type PermissionRequestProps } from "./PermissionRequest";

export type NoPermissionSize = "screen" | "section" | "inline";

export type NoPermissionProps = {
  size?: NoPermissionSize;
  /** 足りない権限を言う文（サーバーで組んで渡す） */
  reason: string;
  /** screen の題。省略は「この画面は開けません」 */
  title?: string;
  /** screen の戻る先。無ければリンクを出さない */
  backHref?: string;
  backLabel?: string;
  /** screen の管理者向けリンク（権限管理の画面）。**権限管理に入れる人にだけ**サーバーで判定して渡す */
  adminHref?: string;
  adminLabel?: string;
  /** inline の印の文字。省略は「権限なし」 */
  label?: string;
  /** inline の吹き出しの安定 id（rewrite で配信される面では必須） */
  id?: string;
  /** screen の〔管理者にお願いする〕の口（渡したときだけ出す。送る口ができるまでは使う側が渡さない） */
  request?: PermissionRequestProps;
};

export function NoPermission({
  size = "screen",
  reason,
  title = "この画面は開けません",
  backHref,
  backLabel = "戻る",
  adminHref,
  adminLabel = "権限管理を開く",
  label = "権限なし",
  id,
  request,
}: NoPermissionProps): ReactNode {
  if (size === "inline") {
    const mark = (
      <span className="bf-noperm bf-noperm--inline" tabIndex={0}>
        <Lock size={12} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
    return id ? <HoverHint id={id} hint={reason}>{mark}</HoverHint> : <span title={reason}>{mark}</span>;
  }
  if (size === "section") {
    return (
      <div className="bf-noperm bf-noperm--section" role="note">
        <Lock size={16} aria-hidden="true" className="bf-noperm__icon" />
        <p className="bf-noperm__text">{reason}</p>
      </div>
    );
  }
  return (
    <EmptyState
      icon={<Lock size={28} aria-hidden="true" />}
      title={title}
      description={reason}
      action={
        backHref || adminHref || request ? (
          <div className="bf-noperm__actions">
            {request ? <PermissionRequest {...request} /> : null}
            {backHref ? (
              <a href={backHref} {...buttonLinkProps("secondary")}>
                {backLabel}
              </a>
            ) : null}
            {adminHref ? (
              <a href={adminHref} {...buttonLinkProps("ghost")}>
                {adminLabel}
              </a>
            ) : null}
          </div>
        ) : undefined
      }
    />
  );
}
