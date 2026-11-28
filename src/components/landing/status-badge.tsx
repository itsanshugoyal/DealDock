import type { ReactNode } from "react";
import b from "./status-badge.module.css";

export type StatusTone = "blue" | "teal";

/** A static status label: a soft text pill. Not a button. */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <em className={b.badge} data-tone={tone}>
      <span className={b.text}>{children}</span>
    </em>
  );
}
