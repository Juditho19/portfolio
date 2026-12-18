"use client";

import { useMemo, useRef, type CSSProperties } from "react";
import { ButtonLink } from "@/components/shared/ButtonLink";
import { Magnetic } from "@/components/shared/Magnetic";
import { edit, editPicture, useSite } from "@/components/site/SiteContext";
import type { HeroLook } from "@/types";
import manifest from "../../../public/frames/manifest.json";
import styles from "./hero.module.css";
import { frameUrl, LARGE_FRAMES } from "./media";
import { useHeroStage } from "./useHeroStage";

export function Hero() {
  const { content, design } = useSite();
  const identity = content.identity();
  const copy = content.copy().hero;
  const lines = content.heroLines();
  const { hero, heroReel, heroScroll, heroSize, heroShift } = content.portraits();
  const photo = heroReel?.poster ?? hero;
  const look = useMemo<HeroLook>(
    () => ({ lines, size: heroSize / 100, shift: heroShift / 100, ...design.hero() }),
    [lines, design, heroSize, heroShift],
  );
  const first = photo?.src;
  const second = heroScroll?.src;
  const photos = useMemo(() => (first ? [first, ...(second ? [second] : [])] : []), [first, second]);
  const track = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const { playing, panelGone } = useHeroStage(track, canvas, spot, photos, heroReel, manifest, look);
  const { desktop, mobile } = manifest;

  return (
    <section id="top" ref={track} aria-labelledby="hero-title" className={styles.track} style={design.heroText() as CSSProperties}>
      <div className={styles.stage}>
        <div
          className={styles.field}
          data-playing={playing}
          style={{ "--size": heroSize / 100, "--shift": `${heroShift}%` } as CSSProperties}
          {...edit("heroLines")}
        >
          {/* The opening picture, complete without script or motion. */}
          <div className={styles.still}>
            <div className={styles.panel} />
            <p aria-hidden="true" className={styles.name}>{lines[0]}</p>
            <p aria-hidden="true" className={styles.surname}>{lines[1]}</p>
            <picture>
              {photo ? null : <source media={LARGE_FRAMES} srcSet={frameUrl(desktop, 1)} />}
              <img
                src={photo?.src ?? frameUrl(mobile, 1)}
                width={desktop.width}
                height={desktop.height}
                alt={photo?.alt || copy.portraitAlt}
                fetchPriority="high"
              />
            </picture>
          </div>
          <canvas ref={canvas} aria-hidden="true" className={styles.canvas} />
          <div ref={spot} className={styles.spot} {...editPicture("portraits.hero")} />

          <div className={styles.words}>
            <h1 id="hero-title" className={styles.role} {...edit("identity.role")}>
              <span className="sr-only">{identity.name}, </span>
              {identity.role}
            </h1>
            <p className={styles.tagline} {...edit("identity.tagline")}>{identity.tagline}</p>
            <div className={styles.actions}>
              <Magnetic><ButtonLink href="#work" {...edit("copy.hero.viewWork")}>{copy.viewWork}</ButtonLink></Magnetic>
              <Magnetic>
                <ButtonLink href="#contact" variant="outline" {...edit("copy.hero.hireMe")}>{copy.hireMe}</ButtonLink>
              </Magnetic>
            </div>
          </div>

          <div className={styles.available} data-gone={panelGone} inert={panelGone}>
            <div>
              <p {...edit("copy.hero.availableLabel")}>{copy.availableLabel}</p>
              <p className={styles.offer} {...edit("copy.hero.availableFor")}>{copy.availableFor}</p>
            </div>
            <Magnetic>
              <ButtonLink href={content.bookingUrl()} external arrow {...edit("bookingUrl")}>{copy.bookCall}</ButtonLink>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
