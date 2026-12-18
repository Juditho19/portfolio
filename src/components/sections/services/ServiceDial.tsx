"use client";

import { useCallback, useRef, useState, type CSSProperties } from "react";
import { ButtonLink } from "@/components/shared/ButtonLink";
import { useMotion } from "@/components/shared/motion";
import { edit, editPicture, useSite } from "@/components/site/SiteContext";

import { ViewProgress } from "@/modules/scroll";
import { dialCards } from "./cards";
import styles from "./services.module.css";

const CARDS_PER_SERVICE = 3;

/** Cards ride around a dial as the page scrolls; the service at the top is spelled out below. */
export function ServiceDial() {
  const { content } = useSite();
  const services = content.services();
  const copy = content.copy().services;
  const track = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const last = services.length - 1;

  const turn = useCallback(
    (element: HTMLElement) =>
      new ViewProgress(element, "pin", (progress) => setActive(Math.round(progress * last))),
    [last],
  );
  useMotion(track, turn);

  /** The dial follows the scroll, so choosing a service scrolls to its place. */
  const show = (index: number) => {
    const element = track.current;
    if (!element) return;
    const distance = element.offsetHeight - window.innerHeight;
    const top = element.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (distance * index) / Math.max(1, last), behavior: "smooth" });
  };

  const cards = dialCards(content.dialScreens(), content.portraits().dial, services.length);

  return (
    <section
      id="services"
      ref={track}
      aria-labelledby="services-title"
      className={styles.track}
      style={{ "--count": services.length } as CSSProperties}
    >
      <div className={styles.stage}>
        <div aria-hidden="true" className={styles.dial}>
          <div className={styles.ticks} />
          {cards.map((card, i) => (
            <div key={i} className={styles.arm} style={{ "--i": i } as CSSProperties}>
              <div
                className={styles.card}
                style={card.ground ? { background: `var(--color-${card.ground})` } : undefined}
                {...editPicture(card.path)}
                onClick={() => show(Math.floor(i / CARDS_PER_SERVICE))}
              >
                {/* Small, already compressed pictures: the image service would add nothing. */}
                {card.kind === "portrait" ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={card.still} alt="" loading="lazy" className={styles.portrait} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={card.smile} alt="" loading="lazy" className={`${styles.portrait} ${styles.smile}`} />
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={card.picture.src} alt="" loading="lazy" className={styles.screen} />
                )}
              </div>
            </div>
          ))}
        </div>

        <div className={styles.words}>
          <h2 id="services-title" className={styles.title} {...edit("copy.services.title")}>{copy.title}</h2>
          <ul className={styles.list}>
            {services.map((service, i) => (
              <li key={service.path} data-active={i === active} className={styles.service}>
                <h3 {...edit(`${service.path}.title`)}>{service.title}</h3>
                <p {...edit(`${service.path}.outcome`)}>{service.outcome}</p>
              </li>
            ))}
          </ul>
          <div role="group" aria-label="Choose a service" className={styles.tabs}>
            {services.map((service, i) => (
              <button key={service.path} type="button" aria-pressed={i === active} onClick={() => show(i)}>
                {service.title}
              </button>
            ))}
          </div>
          <ButtonLink href="#contact" arrow {...edit("copy.services.action")}>{copy.action}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
