"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  DraftShelf, DraftStore, EditorApi, EditorApiError, ElementPicker, fieldGroups, findField,
} from "@/modules/editor";
import type { SiteContent } from "@/types";
import { ContentTab } from "./ContentTab";
import { DesignTab } from "./DesignTab";
import styles from "./editor.module.css";
import { SectionsTab } from "./SectionsTab";

export interface EditorProps {
  published: SiteContent;
  open: boolean;
  demo: boolean;
  onDraft: (draft: SiteContent | null) => void;
  onClose: () => void;
  onLeave: () => void;
}

type Start = { store: DraftStore; base: string; conflict: boolean };

/** Fetches the newest saved version, and picks up a draft left in this browser. */
export default function Editor(props: EditorProps) {
  const { published, demo } = props;
  const [start, setStart] = useState<Start | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const api = useMemo(() => new EditorApi(), []);
  const shelf = useMemo(() => new DraftShelf(), []);

  useEffect(() => {
    let current = true;
    const load = async () => {
      const latest = demo ? { content: published, base: "demo" } : await api.latest();
      const saved = await shelf.take();
      if (!current) return;
      setStart({
        store: new DraftStore(latest.content, saved?.content ?? latest.content),
        base: latest.base,
        conflict: Boolean(saved && saved.base !== latest.base),
      });
    };
    load().catch((error: Error) => current && setProblem(error.message));
    return () => {
      current = false;
    };
  }, [api, shelf, demo, published]);

  if (problem) {
    return props.open ? (
      <aside aria-label="Editor" className={styles.panel}>
        <p className={styles.message}>{problem}</p>
        <button type="button" className={styles.plain} onClick={props.onLeave}>Close</button>
      </aside>
    ) : null;
  }
  return start ? <Desk {...props} start={start} api={api} shelf={shelf} /> : null;
}

type Tab = "content" | "sections" | "design";
const TABS: { id: Tab; label: string }[] = [
  { id: "content", label: "Content" },
  { id: "sections", label: "Sections" },
  { id: "design", label: "Design" },
];

type Publishing =
  | { step: "idle" | "saving" | "building" | "live" | "slow" | "conflict" }
  | { step: "failed"; message: string };

const DATA_PICTURE = /"data:image\/webp;base64,[^"]+"/g;

function Desk({ open, demo, onDraft, onClose, onLeave, start, api, shelf }: EditorProps & { start: Start; api: EditorApi; shelf: DraftShelf }) {
  const { store } = start;
  const content = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  const [base, setBase] = useState(start.base);
  const [tab, setTab] = useState<Tab>("content");
  const [left, setLeft] = useState(false);
  const [target, setTarget] = useState<{ group: string; field: string; turn: number } | null>(null);
  const [publishing, setPublishing] = useState<Publishing>({ step: start.conflict ? "conflict" : "idle" });
  const groups = useMemo(() => fieldGroups(content), [content]);
  const changed = store.changed();
  const busy = publishing.step === "saving" || publishing.step === "building";

  useEffect(() => onDraft(content), [content, onDraft]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void (store.changed() ? shelf.put({ content, base }) : shelf.clear());
    }, 500);
    return () => clearTimeout(timer);
  }, [content, base, shelf, store]);

  const pick = useCallback(
    (path: string) => {
      const found = findField(fieldGroups(store.snapshot()), path);
      if (!found) return;
      setTab("content");
      setTarget((before) => ({ ...found, turn: (before?.turn ?? 0) + 1 }));
    },
    [store],
  );

  useEffect(() => {
    if (!open) return;
    const picker = new ElementPicker(pick);
    return () => picker.destroy();
  }, [open, pick]);

  const set = useCallback((path: string, value: unknown) => store.set(path, value), [store]);

  const fail = (message: string, path?: string) => {
    setPublishing({ step: "failed", message });
    if (path) pick(path);
  };

  const publish = async (from: string) => {
    const draft = store.snapshot();
    const { siteSchema } = await import("@/modules/content/schema");
    const check = siteSchema.safeParse(
      JSON.parse(JSON.stringify(draft).replace(DATA_PICTURE, '"/images/new.webp"')),
    );
    if (!check.success) {
      const [issue] = check.error.issues;
      const path = issue.path.join(".");
      const found = findField(groups, path);
      const group = groups.find((item) => item.id === found?.group);
      const label = group?.fields.find((item) => item.path === found?.field)?.label;
      fail(label ? `${group?.title}, ${label}: ${readable(issue.message)}` : readable(issue.message), path);
      return;
    }
    if (demo) {
      fail("This is the preview copy. Publishing works on your live site, after you sign in with GitHub.");
      return;
    }
    setPublishing({ step: "saving" });
    try {
      const { commit, content: saved } = await api.publish(draft, from);
      const latest = await api.latest();
      store.accept(saved);
      setBase(latest.base);
      setPublishing({ step: "building" });
      setPublishing({ step: (await api.live(commit)) ? "live" : "slow" });
    } catch (error) {
      if (error instanceof EditorApiError && error.status === 409) setPublishing({ step: "conflict" });
      else fail((error as Error).message, error instanceof EditorApiError ? error.path : undefined);
    }
  };

  const publishMine = async () => {
    try {
      const latest = await api.latest();
      setBase(latest.base);
      await publish(latest.base);
    } catch (error) {
      fail((error as Error).message);
    }
  };

  const takeLive = async () => {
    try {
      const latest = await api.latest();
      store.accept(latest.content);
      setBase(latest.base);
      setPublishing({ step: "idle" });
    } catch (error) {
      fail((error as Error).message);
    }
  };

  if (!open) return null;

  return (
    <aside aria-label="Editor" className={styles.panel} data-left={left}>
      <header className={styles.top}>
        <p className={styles.heading}>Edit your site</p>
        <div className={styles.row}>
          <button type="button" className={`${styles.plain} ${styles.side}`} onClick={() => setLeft(!left)}>
            {left ? "Right side" : "Left side"}
          </button>
          <button type="button" className={styles.plain} onClick={onClose}>Hide</button>
        </div>
      </header>
      <p className={styles.hint}>Click anything on the page, or find it here.</p>

      <div role="tablist" aria-label="What to edit" className={styles.tabs}>
        {TABS.map(({ id, label }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className={styles.body}>
        {tab === "content" ? <ContentTab groups={groups} content={content} target={target} set={set} /> : null}
        {tab === "sections" ? <SectionsTab content={content} set={set} /> : null}
        {tab === "design" ? <DesignTab design={content.design} set={set} /> : null}
      </div>

      <footer className={styles.bottom}>
        <div role="status" className={styles.message}>
          {publishing.step === "saving" ? "Saving to GitHub…" : null}
          {publishing.step === "building" ? "Saved. Your site is being updated, which takes a minute or two…" : null}
          {publishing.step === "live" ? "Your changes are live." : null}
          {publishing.step === "slow" ? "Saved to GitHub, but the update is taking long. Check the project on Vercel." : null}
          {publishing.step === "failed" ? publishing.message : null}
          {publishing.step === "conflict" ? "The live site changed since you started this draft." : null}
        </div>
        {publishing.step === "conflict" ? (
          <div className={styles.row}>
            <button type="button" className={styles.plain} onClick={takeLive}>Drop my draft</button>
            <button type="button" className={styles.plain} onClick={publishMine}>Publish mine over it</button>
          </div>
        ) : null}
        <div className={styles.row}>
          <button type="button" className={styles.plain} disabled={!store.canUndo() || busy} onClick={() => store.undo()}>Undo</button>
          <button type="button" className={styles.plain} disabled={!store.canRedo() || busy} onClick={() => store.redo()}>Redo</button>
          <button type="button" className={styles.plain} disabled={!changed || busy} onClick={() => store.discard()}>Discard</button>
          <button type="button" className={styles.publish} disabled={!changed || busy} onClick={() => publish(base)}>Publish</button>
        </div>
        {demo ? null : (
          <button
            type="button"
            className={styles.signOut}
            onClick={() => api.signOut().catch(() => undefined).then(onLeave)}
          >
            Sign out
          </button>
        )}
      </footer>
    </aside>
  );
}

/** Our own messages are written for people; the library's are not. */
const readable = (message: string) => {
  if (/too small|>=1|at least 1/i.test(message)) return "this can't be empty.";
  if (/too big|<=/i.test(message)) return "this is too long.";
  return /^(Invalid|Expected)/i.test(message) ? "please check this." : message;
};
