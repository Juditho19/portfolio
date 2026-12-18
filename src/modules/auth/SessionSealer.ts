import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export interface Session {
  login: string;
  /** GitHub token. Only ever leaves the server sealed. */
  token: string;
  /** Milliseconds since 1970. */
  expires: number;
}

const ALGORITHM = "aes-256-gcm";

/** Encrypts a session for a cookie. A changed or expired one opens as null. */
export class SessionSealer {
  private readonly key: Buffer;

  constructor(secret: string) {
    if (secret.length < 32) throw new Error("SESSION_SECRET needs at least 32 characters");
    this.key = createHash("sha256").update(secret).digest();
  }

  seal(session: Session): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const body = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
  }

  open(sealed: string | undefined): Session | null {
    if (!sealed) return null;
    try {
      const raw = Buffer.from(sealed, "base64url");
      const decipher = createDecipheriv(ALGORITHM, this.key, raw.subarray(0, 12), { authTagLength: 16 });
      decipher.setAuthTag(raw.subarray(12, 28));
      const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
      const session = JSON.parse(text) as Session;
      return session.expires > Date.now() ? session : null;
    } catch {
      return null;
    }
  }
}
