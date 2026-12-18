import { useState } from "react";
import { EditorApi, PictureShrinker, ReelMaker, type Field } from "@/modules/editor";
import type { Portraits } from "@/types";
import styles from "./editor.module.css";
import type { SetField } from "./FieldInput";

interface HeroFieldProps {
  field: Extract<Field, { kind: "hero" }>;
  portraits: Portraits;
  set: SetField;
}

interface Work {
  text: string;
  /** 0 to 1 */
  share: number;
}

/** One place for the hero portrait: the original, a photo of hers, or a zip of frames. */
export function HeroField({ field, portraits, set }: HeroFieldProps) {
  const [work, setWork] = useState<Work | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { hero, heroReel } = portraits;
  const current = heroReel?.poster ?? hero;

  const run = async (job: () => Promise<Pick<Portraits, "hero" | "heroReel">>) => {
    setProblem(null);
    setWork({ text: "Getting ready…", share: 0 });
    try {
      const change = await job();
      set("portraits", { ...portraits, ...change });
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setWork(null);
    }
  };

  const takePhoto = (file: File) =>
    run(async () => ({ hero: await new PictureShrinker().shrink(file, current?.alt ?? "", true), heroReel: null }));

  const takeFrames = (files: File[]) =>
    run(async () => {
      const reel = await new ReelMaker().make(files, (done, total) =>
        setWork({ text: `Preparing frame ${Math.min(done + 1, total)} of ${total}`, share: (0.8 * done) / total }),
      );
      const stored = await new EditorApi().storeReel(reel, (done, total) =>
        setWork({ text: "Uploading your moving portrait", share: 0.8 + (0.2 * done) / total }),
      );
      return { hero: null, heroReel: { ...stored, poster: { ...stored.poster, alt: current?.alt ?? "" } } };
    });

  const describe = (alt: string) =>
    set("portraits", heroReel
      ? { ...portraits, heroReel: { ...heroReel, poster: { ...heroReel.poster, alt } } }
      : { ...portraits, hero: hero && { ...hero, alt } });

  const chooser = (label: string, accept: string, many: boolean, use: (files: File[]) => void) => (
    <label className={styles.upload}>
      {label}
      <input
        type="file" accept={accept} multiple={many} disabled={Boolean(work)}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length) use(files);
        }}
      />
    </label>
  );

  return (
    <div data-field={field.path} role="group" aria-label={field.label} className={styles.field}>
      <p className={styles.label}>{field.label}</p>
      <div className={styles.picture}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current?.src ?? field.original} alt="" />
        <p>{heroReel ? `Your ZIP, ${heroReel.large.count} frames` : hero ? "Your photo" : "The original moving portrait"}</p>
        {current ? (
          <label>
            Describe it for people who can&apos;t see it
            <input type="text" value={current.alt} onChange={(event) => describe(event.target.value)} />
          </label>
        ) : null}
        {work ? (
          <div className={styles.progress}>
            <p role="status">{work.text}</p>
            <progress aria-label="Hero portrait" value={work.share} max={1} />
          </div>
        ) : (
          <div className={styles.row}>
            {chooser("Upload a ZIP of frames", ".zip,application/zip,image/jpeg,image/png,image/webp,.heic", true, takeFrames)}
            {chooser("Upload one photo", "image/*,.heic,.heif", false, ([file]) => takePhoto(file))}
            {current ? (
              <button type="button" className={styles.remove} onClick={() => set("portraits", { ...portraits, hero: null, heroReel: null })}>
                Bring back the original
              </button>
            ) : null}
          </div>
        )}
      </div>
      {problem ? <p role="alert" className={styles.problem}>{problem}</p> : null}
      <small>
        A ZIP of numbered frames moves as people scroll, like the original. You can choose several ZIPs at once.
        Pictures with the background removed stand free in front of your name; whole photos show as a card.
      </small>
    </div>
  );
}
