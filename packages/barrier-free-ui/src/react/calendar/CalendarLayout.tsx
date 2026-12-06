
import type { HTMLAttributes, ReactNode, Ref } from "react";

type DivProps = HTMLAttributes<HTMLDivElement> & {
  ref?: Ref<HTMLDivElement>;
} & Record<`data-${string}`, string | boolean | undefined>;

export function CalendarLayout({
  side,
  children,
  sideCollapsed = false,
  rootProps,
  mainProps,
}: {
  side: ReactNode;
  children: ReactNode;
  /** 柱を畳んだ（開くボタンの幅だけ残す） */
  sideCollapsed?: boolean;
  /** 枠に足すもの（class・data-*・ref） */
  rootProps?: DivProps;
  /** 本体に足すもの（class・読み込み中の印など） */
  mainProps?: DivProps;
}) {
  return (
    <div
      {...rootProps}
      className={["bf-cal-layout", rootProps?.className]
        .filter(Boolean)
        .join(" ")}
      data-side={sideCollapsed ? "collapsed" : undefined}
    >
      {side}
      <div
        {...mainProps}
        className={["bf-cal-main", mainProps?.className]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </div>
    </div>
  );
}
