"use client";

import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type { SiteContent } from "@/types";
import styles from "./gate.module.css";

/** Loaded only for Judith, so visitors never download the editor. */
const Editor = lazy(() => import("./Editor"));

const DOUBLE_MS = 450;
/** The preview copy of the site has no server: editing can be tried, not published. */
const DEMO = process.env.NEXT_PUBLIC_EDITOR_DEMO === "1";

const NOTES: Record<string, string> = {
  refused: "This GitHub account can't edit this site.",
  failed: "GitHub sign-in didn't finish. Double-click the name to try again.",
  setup: "Editing isn't set up on this site yet. The steps are in the README.",
};

const signedIn = () =>
  fetch("/api/editor/session", { cache: "no-store" }).then((answer) => answer.ok, () => false);

interface EditorGateProps {
  published: SiteContent;
  onDraft: (draft: SiteContent | null) => void;
}

/** The way in: a double click on the name at the top, then GitHub, then the pencil. */
export function EditorGate({ published, onDraft }: EditorGateProps) {
  const [allowed, setAllowed] = useState(false);
  const [open, setOpen] = useState(false);
  /** Stays mounted once opened, so closing the panel keeps the draft on the page. */
  const [started, setStarted] = useState(false);
  /** The preview and the publishing show have controls of their own. */
  const [showing, setShowing] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let last = -Infinity;
    const onClick = (event: MouseEvent) => {
      if (!(event.target as Element).closest("[data-brand]")) return;
      const now = event.timeStamp;
      const twice = now - last < DOUBLE_MS;
      last = twice ? -Infinity : now;
      if (!twice) return;
      if (DEMO) setAllowed(true);
      else {
        signedIn().then((yes) => {
          if (yes) setAllowed(true);
          // A server route that leads on to GitHub, not a page the router knows.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          else window.location.assign("/api/editor/login");
        });
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const reason = url.searchParams.get("editor");
    if (reason) {
      url.searchParams.delete("editor");
      window.history.replaceState(window.history.state, "", url);
    }
    const hinted = !DEMO && document.cookie.includes("judith_editor_hint=1");
    const check = hinted ? signedIn() : Promise.resolve(false);
    check.then((yes) => {
      if (yes) setAllowed(true);
      if (reason) setNote(NOTES[reason] ?? null);
    });
  }, []);

  const close = useCallback(() => setOpen(false), []);
  const reopen = useCallback(() => setOpen(true), []);
  const leave = useCallback(() => {
    setOpen(false);
    setStarted(false);
    setAllowed(false);
    onDraft(null);
  }, [onDraft]);

  return (
    <div data-editor="">
      {note ? (
        <p role="status" className={styles.note}>
          {note}
          <button type="button" onClick={() => setNote(null)}>Close</button>
        </p>
      ) : null}
      {allowed && !open && !showing ? (
        <button
          type="button"
          aria-label="Edit the site"
          title="Edit the site"
          className={styles.pencil}
          onClick={() => {
            setStarted(true);
            setOpen(true);
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
            <path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 3 0l.5.5a2 2 0 0 1 0 3L8.5 19zM14 6.5l3.5 3.5" />
          </svg>
        </button>
      ) : null}
      {started ? (
        <Suspense fallback={null}>
          <Editor published={published} open={open} demo={DEMO} onDraft={onDraft} onShowing={setShowing} onClose={close} onOpen={reopen} onLeave={leave} />
        </Suspense>
      ) : null}
    </div>
  );
}
