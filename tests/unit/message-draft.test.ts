import { expect, it } from "vitest";
import { MessageDraft } from "@/modules/contact";

const draft = new MessageDraft("Hi, about {about}.", "https://wa.me/1", "mailto:a@b.c");

it("writes the topic into the message", () => {
  expect(draft.text("a role")).toBe("Hi, about a role.");
});

it("puts the same message in both links, safely encoded", () => {
  expect(draft.whatsappUrl("this & that")).toBe("https://wa.me/1?text=Hi%2C%20about%20this%20%26%20that.");
  const url = new URL(draft.emailUrl("this & that"));
  expect(url.searchParams.get("body")).toBe("Hi, about this & that.");
  expect(url.searchParams.get("subject")).toBe("This & that");
});
