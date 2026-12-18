import { useEffect, useRef } from "react";
import { REDUCED } from "@/components/shared/motion";
import { PublishScene } from "@/modules/editor";
import type { Design } from "@/types";
import styles from "./show.module.css";

export type Publishing =
  | { step: "pictures"; done: number; total: number }
  | { step: "saving" | "building" | "slow" | "live" };

const STEPS = ["Pictures", "Saving", "Building", "Live"];
const AT: Record<Publishing["step"], number> = { pictures: 0, saving: 1, building: 2, slow: 2, live: 4 };
/** Vercel gives no percentage, so the letters fill at the pace a build usually takes. */
const USUAL_BUILD_MS = 40_000;

const title = (publishing: Publishing) => {
  if (publishing.step === "pictures") {
    const { done, total } = publishing;
    return total ? `Uploading picture ${Math.min(done + 1, total)} of ${total}` : "Getting ready";
  }
  return {
    saving: "Saving your changes",
    building: "Putting your new version together",
    slow: "Your changes are saved, but this is taking longer than usual",
    live: "Your changes are live",
  }[publishing.step];
};

interface PublishShowProps {
  publishing: Publishing;
  colors: Design["colors"];
  /** Out of the way while it works; the show comes back when the site is live. */
  small: boolean;
  onSmall: (small: boolean) => void;
  onEdit: () => void;
}

/** Fills the screen while the change travels to the live site. */
export function PublishShow({ publishing, colors, small, onSmall, onEdit }: PublishShowProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PublishScene | null>(null);
  const building = useRef<number | null>(null);
  const { step } = publishing;
  const live = step === "live";
  const shown = !small || live;

  useEffect(() => {
    if (!shown || !canvas.current) return;
    dialog.current?.showModal();
    const current = new PublishScene(canvas.current, colors, window.matchMedia(REDUCED).matches);
    scene.current = current;
    return () => {
      current.destroy();
      scene.current = null;
    };
  }, [shown, colors]);

  useEffect(() => {
    const show = () => {
      if (publishing.step === "pictures") {
        scene.current?.progress(publishing.total ? 0.04 + (0.2 * publishing.done) / publishing.total : 0.06);
      } else if (publishing.step === "saving") scene.current?.progress(0.3);
      else if (publishing.step === "live") scene.current?.progress(1);
      else {
        building.current ??= performance.now();
        const time = performance.now() - building.current;
        scene.current?.progress(0.36 + 0.56 * (1 - Math.exp(-time / USUAL_BUILD_MS)));
      }
    };
    show();
    const timer = setInterval(show, 400);
    return () => clearInterval(timer);
  }, [publishing, shown]);

  if (!shown) {
    return (
      <button type="button" className={styles.pill} onClick={() => onSmall(false)}>
        <span aria-hidden="true" />
        {step === "slow" ? "Still publishing" : "Publishing"}
      </button>
    );
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="publish-title"
      className={styles.show}
      data-live={live}
      onCancel={(event) => {
        event.preventDefault();
        if (live) onEdit();
        else onSmall(true);
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <div className={styles.caption}>
        <h2 id="publish-title" aria-live="polite">{title(publishing)}</h2>
        {live ? (
          <div className={styles.actions}>
            <button type="button" className={styles.go} onClick={() => window.location.reload()}>See my site</button>
            <button type="button" onClick={onEdit}>Keep editing</button>
          </div>
        ) : (
          <>
            <ol>
              {STEPS.map((name, i) => (
                <li key={name} data-state={i < AT[step] ? "done" : i === AT[step] ? "now" : "next"}>{name}</li>
              ))}
            </ol>
            <p>
              {step === "slow"
                ? "You can look at the project on Vercel to see what is holding it up."
                : "This usually takes a minute or two. Keep this page open."}
            </p>
            <div className={styles.actions}>
              {step === "slow" ? (
                <button type="button" onClick={onEdit}>Back to editing</button>
              ) : (
                <button type="button" onClick={() => onSmall(true)}>Continue in the background</button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
