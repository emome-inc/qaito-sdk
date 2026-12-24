"use client";
import { useId, type ReactNode } from "react";
import { useBubbleDismiss } from "./useBubbleDismiss";

export function Tooltip({
  id: idProp,
  label,
  quiet = false,
  children,
}: {
  id?: string;
  label: ReactNode;
  /** 出さない（対象を押して開いた箱に重ねないとき） */
  quiet?: boolean;
  children: ReactNode;
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const dismiss = useBubbleDismiss();
  return (
    <span className="bf-tooltip" {...dismiss} {...(quiet ? { "data-bf-dismissed": "" } : {})}>
      <span aria-describedby={id}>{children}</span>
      <span className="bf-tooltip__bubble" role="tooltip" id={id}>
        {label}
      </span>
    </span>
  );
}
