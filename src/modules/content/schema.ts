import { z } from "zod";
import { PICTURE_FOLDER, PICTURE_HOST, REEL_FOLDER } from "@/modules/storage/host";

/**
 * The shape of src/content/site.json, the one file that holds everything Judith
 * can edit. The editor, the server and the tests all check against it.
 */

const line = z.string().trim().min(1).max(300);
const optionalLine = z.string().trim().max(300);
const paragraph = z.string().trim().min(1).max(2000);

/** Only addresses a visitor can safely open: no javascript: or data: links. */
const href = z
  .string()
  .trim()
  .max(2000)
  .regex(/^(https?:\/\/\S+|mailto:\S+|tel:[+\d\s()-]+|#[\w-]+)$/i, "Start with https://, mailto:, tel: or #");
const optionalHref = z.union([z.literal(""), href]);

const status = z.enum(["approved", "draft", "placeholder"]);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a color such as #a54424");
const percent = (min: number, max: number) => z.number().int().min(min).max(max);

const SITE_PICTURE = /^\/images\/[\w./-]+\.(webp|png|jpe?g)$/i;
const STORED_PICTURE = /^[0-9a-f]{32}\.webp$/;
const storeAddress = `https://${PICTURE_HOST}/${PICTURE_FOLDER}/`;

/** Pictures come from public/images or from Judith's own picture store, nowhere else. */
const isOwnPicture = (src: string) =>
  SITE_PICTURE.test(src) ||
  (src.startsWith(storeAddress) && STORED_PICTURE.test(src.slice(storeAddress.length)));

const picture = z.object({
  src: z.string().refine(isOwnPicture, "The picture has not been uploaded yet"),
  alt: optionalLine,
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
});

const reelAddress = `https://${PICTURE_HOST}/${REEL_FOLDER}/`;
const reel = z.object({
  count: z.number().int().min(2).max(97),
  /** The first part holds a few frames of the whole sequence. */
  parts: z.array(z.string().refine(
    (src) => src.startsWith(reelAddress) && /^[0-9a-f]{32}\.reel$/.test(src.slice(reelAddress.length)),
    "The frames have not been uploaded yet",
  )).min(1).max(8),
});

const project = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  /** "build" is front-end work; "community" is leadership and volunteering. */
  kind: z.enum(["build", "community"]),
  title: line,
  summary: paragraph,
  role: optionalLine,
  stack: z.array(line).max(20),
  screens: z.array(picture).max(6),
  liveUrl: optionalHref,
  codeUrl: optionalHref,
  postUrl: optionalHref,
  status,
});

export const SECTION_IDS = ["statement", "work", "about", "services", "contact"] as const;
const sectionId = z.enum(SECTION_IDS);

const colors = z.object({
  night: hex, navy: hex, oliveDeep: hex, olive: hex, sand: hex, beige: hex,
  terracottaDeep: hex, terracotta: hex, charcoal: hex, linen: hex, cloth: hex,
});
const colorName = colors.keyof();
export const FONT_NAMES = ["archivo", "instrument", "sora", "playfair"] as const;
const font = z.enum(FONT_NAMES);

const sectionDesign = z.object({
  /** "auto" follows the color the visitor picks. */
  ground: z.union([z.literal("auto"), colorName]),
  headingSize: percent(60, 140),
  spacing: percent(50, 160),
});

export const siteSchema = z.object({
  identity: z.object({ name: line, role: line, tagline: optionalLine }),
  /** First name giant, the rest below it. Only letters that have an outline in glyphs.ts. */
  heroLines: z.tuple([
    z.string().regex(/^[A-Z0-9 '&.-]{1,14}$/, "Up to 14 capitals, digits or spaces"),
    z.string().regex(/^[A-Z0-9 '&.-]{1,30}$/, "Up to 30 capitals, digits or spaces"),
  ]),
  copy: z.object({
    nav: z.object({ work: line, about: line, services: line, contact: line }),
    hero: z.object({
      viewWork: line, hireMe: line, availableLabel: line, availableFor: line, bookCall: line, portraitAlt: line,
    }),
    statement: z.object({ lines: z.array(line).min(1).max(6), repaint: line }),
    work: z.object({
      title: line, visit: line, code: line, post: line, nextTitle: line, nextText: paragraph, nextAction: line,
    }),
    about: z.object({ title: line, play: line, skillsLabel: line }),
    services: z.object({ title: line, action: line }),
    contact: z.object({
      title: line, intro: paragraph, topicsTitle: line,
      topics: z.array(z.object({ label: line, about: line })).min(1).max(8),
      message: line.refine((text) => text.includes("{about}"), "Keep {about} where the topic goes"),
      sendWhatsApp: line, sendEmail: line, copyEmail: line, copied: line, copyFailed: line,
    }),
    footer: z.object({ top: line }),
  }),
  /** Pictures that take the place of the moving portrait. null keeps the original. */
  portraits: z.object({
    hero: picture.nullable(),
    /** Frames uploaded as a zip. They win over the single picture. */
    heroReel: z.object({ large: reel, small: reel, poster: picture }).nullable().default(null),
    /** Fades in over the first one as the page scrolls. */
    heroScroll: picture.nullable(),
    heroSize: percent(60, 130),
    heroShift: percent(-30, 30),
    /** The portraits that ride the dial, two for each of its three screens. */
    dial: z.array(picture.nullable()).length(6),
  }),
  projects: z.array(project).max(40).refine(
    (list) => new Set(list.map((item) => item.slug)).size === list.length, "Two projects share a name",
  ),
  about: z.object({
    bio: z.array(paragraph).min(1).max(8),
    facts: z.array(z.object({ label: line, value: line })).max(12),
    skills: z.array(line).max(40),
    /** Takes the place of the moving portrait. */
    photo: picture.nullable(),
  }),
  services: z.array(z.object({ title: line, outcome: paragraph, status })).max(6),
  /** Screens that ride the dial between the portraits. */
  dialScreens: z.array(picture).length(3),
  testimonials: z.array(z.object({ quote: paragraph, name: line, role: optionalLine, status })).max(12),
  contactLinks: z.array(z.object({
    kind: z.enum(["email", "whatsapp", "github", "linkedin"]), label: line, href,
  })).max(8),
  /** Who made the site. An empty name hides it. The default keeps it when an older open editor publishes. */
  credit: z.object({ label: optionalLine, name: optionalLine, href }).default({
    label: "Portfolio created by", name: "@Bagsgraphics", href: "https://bagsgraphics.vercel.app",
  }),
  bookingUrl: href,
  sections: z.array(z.object({ id: sectionId, hidden: z.boolean() })).length(SECTION_IDS.length).refine(
    (list) => new Set(list.map((item) => item.id)).size === SECTION_IDS.length, "Each section appears once",
  ),
  design: z.object({
    colors,
    headingFont: font,
    bodyFont: font,
    textScale: percent(85, 125),
    roundness: percent(0, 160),
    hero: z.object({ field: colorName, panel: colorName, letters: colorName }),
    sections: z.record(sectionId, sectionDesign),
  }),
});

export type SiteContent = z.infer<typeof siteSchema>;
