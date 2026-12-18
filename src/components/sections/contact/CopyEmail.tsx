"use client";

import { useState } from "react";
import { useSite } from "@/components/site/SiteContext";
import styles from "./contact.module.css";

type State = "ready" | "copied" | "failed";

export function CopyEmail({ address }: { address: string }) {
  const { copyEmail, copied, copyFailed } = useSite().content.copy().contact;
  const [state, setState] = useState<State>("ready");
  const labels: Record<State, string> = { ready: copyEmail, copied, failed: copyFailed };
  return (
    <button
      type="button"
      className={styles.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(address);
          setState("copied");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("ready"), 2500);
      }}
    >
      <span aria-live="polite">{labels[state]}</span>
    </button>
  );
}
