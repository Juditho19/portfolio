import { describe, expect, it } from "vitest";
import { siteContent } from "@/modules/content/published";
import { DraftStore, fieldGroups, findField, move, read, write } from "@/modules/editor";

describe("paths", () => {
  it("changes one place and leaves the rest as the same objects", () => {
    const next = write(siteContent, "projects.0.title", "New");
    expect(read(next, "projects.0.title")).toBe("New");
    expect(next.projects[1]).toBe(siteContent.projects[1]);
    expect(Array.isArray(next.projects)).toBe(true);
    expect(read(siteContent, "projects.0.title")).not.toBe("New");
  });

  it("moves items and ignores moves past the ends", () => {
    expect(move([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
});

describe("DraftStore", () => {
  const setup = () => {
    let time = 0;
    const store = new DraftStore(siteContent, siteContent, () => time);
    return { store, wait: (ms: number) => (time += ms) };
  };

  it("takes typing in one field as one step", () => {
    const { store, wait } = setup();
    wait(5000);
    store.set("identity.role", "A");
    wait(100);
    store.set("identity.role", "AB");
    store.undo();
    expect(store.snapshot()).toBe(siteContent);
    store.redo();
    expect(store.snapshot().identity.role).toBe("AB");
  });

  it("can take back a discard", () => {
    const { store } = setup();
    store.set("identity.role", "Mine");
    store.discard();
    expect(store.changed()).toBe(false);
    store.undo();
    expect(store.snapshot().identity.role).toBe("Mine");
  });
});

describe("fields", () => {
  it("every field points at something in the content", () => {
    for (const group of fieldGroups(siteContent)) {
      for (const field of group.fields) expect(read(siteContent, field.path), field.path).toBeDefined();
    }
  });

  it("finds the field for a clicked place, or the one around it", () => {
    const groups = fieldGroups(siteContent);
    expect(findField(groups, "projects.1.title")).toEqual({ group: "projects.1", field: "projects.1.title" });
    expect(findField(groups, "contactLinks.2.href")).toEqual({ group: "contact", field: "contactLinks" });
    expect(findField(groups, "heroLines")).toEqual({ group: "hero", field: "heroLines.0" });
  });
});
