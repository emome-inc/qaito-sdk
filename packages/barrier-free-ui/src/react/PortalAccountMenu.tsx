"use client";

import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { ModuleIcon } from "../icons";
import { useOptionalBfSize } from "./SizeProvider";
import { SizeToggle } from "./SizeToggle";
import { AvatarMenu, AvatarMenuSetting, type AvatarMenuItem, type AvatarMenuProps } from "./AvatarMenu";

export type PortalAccountMenuEntry = {
  key: string;
  label: string;
  href: string;
  iconName: string;
  separatorBefore?: boolean;
};

export type PortalAccountMenuProps = {
  name: string;
  avatarUrl?: string | null;
  /** 名前の下（事業所名など） */
  sub?: ReactNode;
  /** 吹き出しと読み上げ名で氏名に添える文字（`AvatarMenu` の `tipSub`） */
  tipSub?: string | null;
  entries: readonly PortalAccountMenuEntry[];
  /** アプリだけの操作（書き出し・設定など）。サインアウトの前に区切って並べる */
  extraItems?: readonly AvatarMenuItem[];
  onSignout: () => void;
  signoutLabel?: string;
  /** 名前の下・行の上の表示の設定（画面の明るさなど）。文字の大きさはこの箱がいつもその下に足す */
  settings?: ReactNode;
  /** 文字の大きさの行の名前 */
  sizeLabel?: string;
  renderLink?: AvatarMenuProps["renderLink"];
  /** 顔の代わりの押す面（`AvatarMenu` の `trigger`） */
  trigger?: AvatarMenuProps["trigger"];
  /** 箱の開く向き（`AvatarMenu` の `placement`） */
  placement?: AvatarMenuProps["placement"];
};

export function PortalAccountMenu({
  name,
  avatarUrl,
  sub,
  tipSub,
  entries,
  extraItems = [],
  onSignout,
  signoutLabel = "サインアウト",
  settings,
  sizeLabel = "文字の大きさ",
  renderLink,
  trigger,
  placement,
}: PortalAccountMenuProps) {
  const hasSize = useOptionalBfSize() !== null;
  const items: AvatarMenuItem[] = [
    ...entries.map((e) => ({
      label: e.label,
      href: e.href,
      icon: <ModuleIcon name={e.iconName} size={16} aria-hidden="true" />,
      separatorBefore: e.separatorBefore,
    })),
    ...extraItems.map((it, i) => (i === 0 && entries.length > 0 ? { ...it, separatorBefore: true } : it)),
    {
      label: signoutLabel,
      icon: <LogOut size={16} aria-hidden="true" />,
      danger: true,
      separatorBefore: true,
      onClick: onSignout,
    },
  ];
  return (
    <AvatarMenu
      name={name}
      avatarUrl={avatarUrl}
      sub={sub}
      tipSub={tipSub}
      items={items}
      settings={
        settings != null || hasSize ? (
          <>
            {settings}
            {hasSize ? (
              <AvatarMenuSetting label={sizeLabel}>
                <SizeToggle />
              </AvatarMenuSetting>
            ) : null}
          </>
        ) : undefined
      }
      renderLink={renderLink}
      {...(trigger ? { trigger } : {})}
      {...(placement ? { placement } : {})}
    />
  );
}
