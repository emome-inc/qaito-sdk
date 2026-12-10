import type { ReactNode } from "react";

export function FieldGrid({ children, min = "md" }: { children: ReactNode; min?: "sm" | "md" }) {
  return (
    <div className="bf-fieldgrid" data-min={min === "sm" ? "sm" : undefined}>
      {children}
    </div>
  );
}
