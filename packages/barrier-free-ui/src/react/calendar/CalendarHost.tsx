"use client";

import {
  createContext,
  useContext,
  type CSSProperties,
  type MouseEventHandler,
  type ReactNode,
} from "react";

/** カレンダーの上の段のリンクに渡すもの */
export type CalendarLinkProps = {
  href: string;
  children: ReactNode;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-current"?: "page";
};

type CalendarHost = {
  /** 祝日か（日・祝の字を赤にする） */
  isHoliday: (ymd: string) => boolean;
  /** リンクの描き方（Next の `Link` など） */
  renderLink: (props: CalendarLinkProps) => ReactNode;
};

const DEFAULT_HOST: CalendarHost = {
  isHoliday: () => false,
  renderLink: (props) => <a {...props} />,
};

const CalendarHostContext = createContext<CalendarHost>(DEFAULT_HOST);

export function CalendarHostProvider({
  isHoliday,
  renderLink,
  children,
}: Partial<CalendarHost> & { children: ReactNode }) {
  return (
    <CalendarHostContext.Provider
      value={{
        isHoliday: isHoliday ?? DEFAULT_HOST.isHoliday,
        renderLink: renderLink ?? DEFAULT_HOST.renderLink,
      }}
    >
      {children}
    </CalendarHostContext.Provider>
  );
}

export function useCalendarHost(): CalendarHost {
  return useContext(CalendarHostContext);
}
