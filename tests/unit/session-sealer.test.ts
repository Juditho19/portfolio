// @vitest-environment node
import { expect, it } from "vitest";
import { SessionSealer } from "@/modules/auth";

const secret = "a-secret-that-is-long-enough-for-this";
const session = { login: "Juditho19", token: "gho_private", expires: Date.now() + 60_000 };

it("opens only what it sealed itself, unchanged and in time", () => {
  const sealer = new SessionSealer(secret);
  const sealed = sealer.seal(session);
  expect(sealed).not.toContain("gho_private");
  expect(sealer.open(sealed)).toEqual(session);
  const raw = Buffer.from(sealed, "base64url");
  raw[raw.length - 1] ^= 1;
  expect(sealer.open(raw.toString("base64url"))).toBeNull();
  expect(new SessionSealer(`${secret}!`).open(sealed)).toBeNull();
  expect(sealer.open(sealer.seal({ ...session, expires: Date.now() - 1 }))).toBeNull();
  expect(sealer.open("")).toBeNull();
});

it("refuses a short secret", () => {
  expect(() => new SessionSealer("short")).toThrow();
});
