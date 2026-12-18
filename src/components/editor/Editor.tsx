"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  DraftShelf, DraftStore, EditorApi, EditorApiError, ElementPicker, fieldGroups, findField, isPictureField,
} from "@/modules/editor";
import type { SiteContent } from "@/types";
import { ContentTab } from "./ContentTab";
import { DesignTab } from "./DesignTab";
import styles from "./editor.module.css";
import { PicturesTab } from "./PicturesTab";
import { PreviewBar } from "./PreviewBar";
import { PublishShow, type Publishing } from "./PublishShow";
import { SectionsTab } from "./SectionsTab";
import type { Target } from "./useTarget";

export interface EditorProps {
  published: SiteContent;
  open: boolean;
  demo: boolean;
  onDraft: (draft: SiteContent | null) => void;
  /** Told when the preview or the publishing show has taken the place of the panel. */
  onShowing: (showing: boolean) => void;
  onClose: () => void;
  onOpen: () => void;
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
      // A draft from before a new kind of content was added still opens.
      const draft = saved ? { ...latest.content, ...saved.content } : latest.content;
      setStart({
        store: new DraftStore(latest.content, draft),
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

type Tab = "content" | "pictures" | "sections" | "design";
const TABS: { id: Tab; label: string }[] = [
  { id: "content", label: "Text" },
  { id: "pictures", label: "Pictures" },
  { id: "sections", label: "Sections" },
  { id: "design", label: "Design" },
];

/** Editing with the panel, looking at the saved draft, or on its way to the live site. */
type Stage = "edit" | "preview" | "publish";

const DATA_PICTURE = /"data:image\/webp;base64,[^"]+"/g;

function Desk({ open, demo, onDraft, onShowing, onClose, onOpen, onLeave, start, api, shelf }: EditorProps & { start: Start; api: EditorApi; shelf: DraftShelf }) {
  const { store } = start;
  const content = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  const [base, setBase] = useState(start.base);
  const [tab, setTab] = useState<Tab>("content");
  const [left, setLeft] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [stage, setStage] = useState<Stage>("edit");
  const [publishing, setPublishing] = useState<Publishing>({ step: "saving" });
  const [small, setSmall] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [conflict, setConflict] = useState(start.conflict);
  const groups = useMemo(() => fieldGroups(content), [content]);
  const changed = store.changed();

  useEffect(() => onDraft(content), [content, onDraft]);

  useEffect(() => {
    onShowing(stage !== "edit");
    return () => onShowing(false);
  }, [stage, onShowing]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void (store.changed() ? shelf.put({ content, base }) : shelf.clear());
    }, 500);
    return () => clearTimeout(timer);
  }, [content, base, shelf, store]);

  const pick = useCallback(
    (path: string) => {
      const all = fieldGroups(store.snapshot());
      const found = findField(all, path);
      if (!found) return;
      const field = all.flatMap((group) => group.fields).find((item) => item.path === found.field);
      setTab(field && isPictureField(field) ? "pictures" : "content");
      setTarget((before) => ({ ...found, turn: (before?.turn ?? 0) + 1 }));
    },
    [store],
  );

  useEffect(() => {
    if (!open || stage !== "edit") return;
    const picker = new ElementPicker(pick);
    return () => picker.destroy();
  }, [open, stage, pick]);

  const set = useCallback((path: string, value: unknown) => store.set(path, value), [store]);

  /** Back to the panel, with the reason and, if there is one, the field to look at. */
  const fail = (message: string, path?: string) => {
    setProblem(message);
    setStage("edit");
    onOpen();
    if (path) pick(path);
  };

  /** Checks everything first, so a draft that is shown as a preview can also be published. */
  const save = async () => {
    const draft = store.snapshot();
    setProblem(null);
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
    await shelf.put({ content: draft, base });
    setStage("preview");
  };

  const publish = async (from: string) => {
    if (demo) {
      fail("This is the preview copy. Publishing works on your live site, after you sign in with GitHub.");
      return;
    }
    setPublishing({ step: "pictures", done: 0, total: 0 });
    setSmall(false);
    setStage("publish");
    try {
      const { commit, content: saved } = await api.publish(store.snapshot(), from, (done, total) =>
        setPublishing(done < total ? { step: "pictures", done, total } : { step: "saving" }),
      );
      const latest = await api.latest();
      store.accept(saved);
      setBase(latest.base);
      setPublishing({ step: "building" });
      setPublishing({ step: (await api.live(commit)) ? "live" : "slow" });
    } catch (error) {
      if (error instanceof EditorApiError && error.status === 409) {
        setConflict(true);
        setStage("edit");
        onOpen();
      } else fail((error as Error).message, error instanceof EditorApiError ? error.path : undefined);
    }
  };

  const publishMine = async () => {
    try {
      const latest = await api.latest();
      setBase(latest.base);
      setConflict(false);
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
      setConflict(false);
    } catch (error) {
      fail((error as Error).message);
    }
  };

  const edit = () => {
    setStage("edit");
    onOpen();
  };

  if (stage === "preview") return <PreviewBar onEdit={edit} onPublish={() => publish(base)} />;
  if (stage === "publish") {
    return (
      <PublishShow publishing={publishing} colors={content.design.colors} small={small} onSmall={setSmall} onEdit={edit} />
    );
  }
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
        {tab === "pictures" ? <PicturesTab groups={groups} content={content} target={target} set={set} /> : null}
        {tab === "sections" ? <SectionsTab content={content} set={set} /> : null}
        {tab === "design" ? <DesignTab design={content.design} set={set} /> : null}
      </div>

      <footer className={styles.bottom}>
        <div role="status" className={styles.message}>
          {conflict ? "The live site changed since you started this draft." : problem}
        </div>
        {conflict ? (
          <div className={styles.row}>
            <button type="button" className={styles.plain} onClick={takeLive}>Drop my draft</button>
            <button type="button" className={styles.plain} onClick={publishMine}>Publish mine over it</button>
          </div>
        ) : null}
        <div className={styles.row}>
          <button type="button" className={styles.plain} disabled={!store.canUndo()} onClick={() => store.undo()}>Undo</button>
          <button type="button" className={styles.plain} disabled={!store.canRedo()} onClick={() => store.redo()}>Redo</button>
          <button type="button" className={styles.plain} disabled={!changed} onClick={() => store.discard()}>Discard</button>
          <button type="button" className={styles.publish} disabled={!changed || conflict} onClick={save}>Save</button>
        </div>
        <small>Save shows you a preview. Nothing is public until you publish it.</small>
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
