"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/shared/ButtonLink";
import { edit, useSite } from "@/components/site/SiteContext";
import { MessageDraft } from "@/modules/contact";
import styles from "./contact.module.css";

/** Choosing a topic writes the first line of the message; the visitor sends it themselves. */
export function TopicPicker() {
  const { content } = useSite();
  const { topics, topicsTitle, message, sendWhatsApp, sendEmail } = content.copy().contact;
  const whatsapp = content.contactHref("whatsapp") ?? content.bookingUrl();
  const email = content.contactHref("email");
  const [chosen, setChosen] = useState(0);
  const { about } = topics[Math.min(chosen, topics.length - 1)];
  const draft = new MessageDraft(message, whatsapp, email ?? "");

  return (
    <div className={styles.picker}>
      <h3 id="topics-title" {...edit("copy.contact.topicsTitle")}>{topicsTitle}</h3>
      <div role="group" aria-labelledby="topics-title" className={styles.topics} {...edit("copy.contact.topics")}>
        {topics.map((topic, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === chosen}
            onClick={() => setChosen(i)}
          >
            {topic.label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className={styles.draft} {...edit("copy.contact.message")}>{draft.text(about)}</p>
      <div className={styles.send}>
        <ButtonLink href={draft.whatsappUrl(about)} external arrow {...edit("copy.contact.sendWhatsApp")}>{sendWhatsApp}</ButtonLink>
        {email ? (
          <a href={draft.emailUrl(about)} {...edit("copy.contact.sendEmail")}>{sendEmail}</a>
        ) : null}
      </div>
    </div>
  );
}
