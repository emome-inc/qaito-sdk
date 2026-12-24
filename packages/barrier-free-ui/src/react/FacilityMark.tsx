"use client";

import { Building2 } from "lucide-react";
import { Tooltip } from "./Tooltip";

export type FacilityMarkProps = {
  /** 事業所の名前 */
  name: string;
  /** 事業所を選ぶ画面 */
  href?: string;
  /** 押したとき（その場で選ぶ。`href` より優先） */
  onSelect?: (button: HTMLButtonElement) => void;
};

export function FacilityMark({ name, href, onSelect }: FacilityMarkProps) {
  const icon = <Building2 aria-hidden="true" />;
  return (
    <Tooltip id="bf-facility-tip" label={name}>
      {onSelect ? (
        <button
          type="button"
          className="bf-iconbutton"
          aria-haspopup="dialog"
          aria-label={`事業所: ${name}（押すと設定事業所を選ぶ）`}
          onClick={(e) => onSelect(e.currentTarget)}
        >
          {icon}
        </button>
      ) : href ? (
        <a href={href} className="bf-iconbutton" aria-label={`事業所: ${name}（押すと設定事業所を開く）`}>
          {icon}
        </a>
      ) : (
        <span className="bf-iconbutton bf-iconbutton--static" role="img" tabIndex={0} aria-label={`事業所: ${name}`}>
          {icon}
        </span>
      )}
    </Tooltip>
  );
}
