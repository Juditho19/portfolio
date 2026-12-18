import type { Project, SiteContent } from "@/types";

/** One control in the panel. path is its place in site.json. */
export type Field = { path: string; label: string; help?: string } & (
  | { kind: "text" | "long" | "link" | "caps" | "shown" }
  /** One entry per line. */
  | { kind: "lines" }
  | {
      kind: "picture"; optional?: boolean;
      /** What stands there while no picture is chosen. */
      original?: string;
      /** Cut to the shape of the hero portrait when it is uploaded. */
      portrait?: boolean;
      /** Not read out to anyone, so it needs no description. */
      decorative?: boolean;
    }
  /** The portrait in the hero: the original, one photo, or a zip of frames. */
  | { kind: "hero"; original: string }
  | { kind: "slider"; min: number; max: number }
  | { kind: "pictures"; most: number }
  | { kind: "choice"; options: { value: string; label: string }[] }
  | { kind: "rows"; add: string; blank: Record<string, string>; columns: { key: string; label: string; link?: boolean }[] }
);

export interface FieldGroup {
  id: string;
  title: string;
  fields: Field[];
  /** The list this group is an item of, so it can be moved and removed. */
  item?: { list: "projects" | "services" | "testimonials"; index: number };
  hidden?: boolean;
}

type Simple = "text" | "long" | "link" | "caps" | "lines" | "shown";
const field = (kind: Simple, path: string, label: string, help?: string) =>
  ({ kind, path, label, help }) as Field;

const projectFields = (project: Project, at: string): Field[] => [
  field("shown", `${at}.status`, "Show on the site"),
  field("text", `${at}.title`, "Title"),
  field("long", `${at}.summary`, "What it is"),
  field("text", `${at}.role`, "My role", "Leave empty to hide it"),
  field("lines", `${at}.stack`, "Built with", "One tool per line"),
  { kind: "pictures", path: `${at}.screens`, label: "Pictures", most: 6, help: "Wide screenshots look best" },
  field("link", `${at}.liveUrl`, "Link to the site"),
  field("link", `${at}.codeUrl`, "Link to the code"),
  field("link", `${at}.postUrl`, "Link to a post"),
  {
    kind: "choice", path: `${at}.kind`, label: "Kind",
    options: [{ value: "build", label: "Website or app" }, { value: "community", label: "Other work" }],
  },
];

/** Pictures, and the controls that belong to them, live in a tab of their own. */
export const isPictureField = ({ kind }: Field) => ["hero", "picture", "pictures", "slider"].includes(kind);

const FRAMES = "/frames/mobile/";
/** The originals on the dial, in the order they ride it. */
const DIAL_ORIGINALS = ["001", "012", "018", "024", "030", "006"];

/** Everything that can be edited, grouped the way it stands on the page. */
export const fieldGroups = (content: SiteContent): FieldGroup[] => [
  {
    id: "hero", title: "Hero",
    fields: [
      { kind: "hero", path: "portraits.hero", label: "Hero portrait", original: `${FRAMES}001.webp` },
      {
        kind: "picture", path: "portraits.heroScroll", label: "Second hero portrait", optional: true, portrait: true, decorative: true,
        help: "Fades in as people scroll. Only used together with one photo above, not with a ZIP",
      },
      { kind: "slider", path: "portraits.heroSize", label: "Portrait size", min: 60, max: 130 },
      { kind: "slider", path: "portraits.heroShift", label: "Move it left or right", min: -30, max: 30 },
      field("caps", "heroLines.0", "Giant name"),
      field("caps", "heroLines.1", "Second line"),
      field("text", "identity.role", "Job title"),
      field("text", "identity.tagline", "Tagline"),
      field("text", "copy.hero.viewWork", "First button"),
      field("text", "copy.hero.hireMe", "Second button"),
      field("text", "copy.hero.availableLabel", "Small line in the panel"),
      field("text", "copy.hero.availableFor", "Available for"),
      field("text", "copy.hero.bookCall", "Call button"),
      field("link", "bookingUrl", "Call button opens"),
    ],
  },
  {
    id: "menu", title: "Name, menu and footer",
    fields: [
      field("text", "identity.name", "Full name", "Used in the menu, the footer and search results"),
      field("text", "copy.nav.work", "Menu: work"),
      field("text", "copy.nav.about", "Menu: about"),
      field("text", "copy.nav.services", "Menu: services"),
      field("text", "copy.nav.contact", "Menu: contact"),
      field("text", "copy.footer.top", "Footer link"),
      field("text", "credit.label", "Creator: words before the button"),
      field("text", "credit.name", "Creator: button", "Leave empty to hide it"),
      field("link", "credit.href", "Creator: button opens"),
    ],
  },
  {
    id: "statement", title: "Color statement",
    fields: [
      field("lines", "copy.statement.lines", "Big text", "One line each, 6 at most"),
      field("text", "copy.statement.repaint", "Line beside the colors"),
    ],
  },
  {
    id: "work", title: "Work: titles and buttons",
    fields: [
      field("text", "copy.work.title", "Giant word"),
      field("text", "copy.work.visit", "Button to a site"),
      field("text", "copy.work.code", "Button to code"),
      field("text", "copy.work.post", "Button to a post"),
      field("text", "copy.work.nextTitle", "Last card: title"),
      field("long", "copy.work.nextText", "Last card: text"),
      field("text", "copy.work.nextAction", "Last card: button"),
    ],
  },
  ...content.projects.map((project, index): FieldGroup => ({
    id: `projects.${index}`,
    title: `Project: ${project.title || "New"}`,
    hidden: project.status !== "approved",
    item: { list: "projects", index },
    fields: projectFields(project, `projects.${index}`),
  })),
  {
    id: "about", title: "About me",
    fields: [
      field("text", "copy.about.title", "Title"),
      { kind: "picture", path: "about.photo", label: "Photo", optional: true, original: `${FRAMES}001.webp`, help: "Takes the place of the portrait that smiles" },
      field("text", "copy.about.play", "Label on the portrait"),
      field("lines", "about.bio", "About text", "One paragraph per line. The first is set large"),
      {
        kind: "rows", path: "about.facts", label: "Facts", add: "Add a fact",
        blank: { label: "Label", value: "Fact" },
        columns: [{ key: "label", label: "Label" }, { key: "value", label: "Fact" }],
      },
      field("lines", "about.skills", "Skills", "One skill per line. Empty hides the row"),
      field("text", "copy.about.skillsLabel", "Label for skills"),
    ],
  },
  {
    id: "services", title: "Services: titles and pictures",
    fields: [
      field("text", "copy.services.title", "Title"),
      field("text", "copy.services.action", "Button"),
      { kind: "picture", path: "dialScreens.0", label: "First screen on the dial", decorative: true },
      { kind: "picture", path: "dialScreens.1", label: "Second screen on the dial", decorative: true },
      { kind: "picture", path: "dialScreens.2", label: "Third screen on the dial", decorative: true },
      ...DIAL_ORIGINALS.map((frame, i): Field => ({
        kind: "picture", path: `portraits.dial.${i}`, label: `Portrait ${i + 1} on the dial`,
        optional: true, decorative: true, original: `${FRAMES}${frame}.webp`,
      })),
    ],
  },
  ...content.services.map((service, index): FieldGroup => ({
    id: `services.${index}`,
    title: `Service: ${service.title || "New"}`,
    hidden: service.status !== "approved",
    item: { list: "services", index },
    fields: [
      field("shown", `services.${index}.status`, "Show on the site"),
      field("text", `services.${index}.title`, "Service"),
      field("long", `services.${index}.outcome`, "What people get"),
    ],
  })),
  {
    id: "contact", title: "Contact",
    fields: [
      field("text", "copy.contact.title", "Big title"),
      field("long", "copy.contact.intro", "Intro"),
      {
        kind: "rows", path: "contactLinks", label: "Links", add: "Add a link",
        blank: { kind: "linkedin", label: "LinkedIn", href: "https://" },
        columns: [{ key: "label", label: "Name" }, { key: "href", label: "Opens", link: true }],
      },
      field("text", "copy.contact.topicsTitle", "Message box title"),
      {
        kind: "rows", path: "copy.contact.topics", label: "Topics", add: "Add a topic",
        blank: { label: "New topic", about: "a new topic" },
        columns: [{ key: "label", label: "Button" }, { key: "about", label: "In the message" }],
      },
      field("text", "copy.contact.message", "Message", "{about} becomes the topic"),
      field("text", "copy.contact.sendWhatsApp", "WhatsApp button"),
      field("text", "copy.contact.sendEmail", "Email button"),
      field("text", "copy.contact.copyEmail", "Copy button"),
    ],
  },
  ...content.testimonials.map((quote, index): FieldGroup => ({
    id: `testimonials.${index}`,
    title: `Testimonial: ${quote.name || "New"}`,
    hidden: quote.status !== "approved",
    item: { list: "testimonials", index },
    fields: [
      field("shown", `testimonials.${index}.status`, "Show on the site"),
      field("long", `testimonials.${index}.quote`, "What they said"),
      field("text", `testimonials.${index}.name`, "Their name"),
      field("text", `testimonials.${index}.role`, "Who they are"),
    ],
  })),
];

/** The group and field for a clicked element, or the closest one around it. */
export const findField = (groups: FieldGroup[], path: string) => {
  for (let at = path; at; at = at.split(".").slice(0, -1).join(".")) {
    for (const group of groups) {
      const exact = group.fields.find((item) => item.path === at);
      if (exact) return { group: group.id, field: exact.path };
      const below = group.fields.find((item) => item.path.startsWith(`${at}.`));
      if (below) return { group: group.id, field: below.path };
    }
  }
  return null;
};

/** New things start hidden, so a half-finished one can never go live by accident. */
export const blankItem = {
  projects: (taken: string[]) => {
    let number = 1;
    while (taken.includes(`project-${number}`)) number += 1;
    return {
      slug: `project-${number}`, kind: "build" as const, title: "New project", summary: "What it does, in a sentence or two.",
      role: "", stack: [], screens: [], liveUrl: "", codeUrl: "", postUrl: "", status: "draft" as const,
    };
  },
  services: () => ({ title: "New service", outcome: "What people get.", status: "draft" as const }),
  testimonials: () => ({ quote: "Their own words.", name: "Their name", role: "", status: "draft" as const }),
};
