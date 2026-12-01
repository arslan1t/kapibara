import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed links to private objects held on this server's own disk.
 *
 * Object storage mints these itself; a filesystem cannot, so the local driver
 * returned null and every caller that genuinely needed a URL — rather than a
 * stream to a logged-in browser — simply failed. The illustration provider is
 * exactly that caller: it fetches both images by URL from its own machines,
 * carrying no session and no cookie, so "stream it to the authorized viewer"
 * is not a path it can take. The result was a feature that could never work
 * on this deployment, failing with a message about the photograph.
 *
 * What a signed link is: a bearer token for one object, valid for minutes. The
 * signature covers the key and the expiry together, so neither can be changed
 * without invalidating it, and it is issued only after the caller has already
 * been authorized by other means. That is the same bargain object storage
 * offers; the only difference is which machine does the serving.
 *
 * The secret is the application's own AUTH_SECRET, bound to this purpose by a
 * prefix so a signature minted here cannot be replayed anywhere else that key
 * is used.
 */

const PURPOSE = "upload-url:v1";

function secret(): string | null {
  const value = process.env.AUTH_SECRET?.trim();
  return value ? value : null;
}

function digest(key: string, expiresAt: number, withSecret: string): string {
  return createHmac("sha256", withSecret)
    .update(`${PURPOSE}:${key}:${expiresAt}`)
    .digest("base64url");
}

/**
 * An absolute, expiring URL for a private object, or null when unavailable.
 *
 * Absolute because the consumer is a third-party service, not the browser:
 * a relative path means nothing to it.
 */
export function signUploadUrl(key: string, ttlSeconds: number, baseUrl: string): string | null {
  const withSecret = secret();
  if (!withSecret) return null;

  const expiresAt = Math.floor(Date.now() / 1000) + Math.max(1, Math.floor(ttlSeconds));
  const signature = digest(key, expiresAt, withSecret);
  const base = baseUrl.replace(/\/$/, "");

  return `${base}/api/uploads/signed/${encodeURIComponent(key)}?exp=${expiresAt}&sig=${signature}`;
}

/** Whether this signature was minted here, for this key, and has not expired. */
export function verifyUploadSignature(
  key: string,
  expiresAt: string | null,
  signature: string | null
): boolean {
  const withSecret = secret();
  if (!withSecret || !expiresAt || !signature) return false;

  const expiry = Number(expiresAt);
  if (!Number.isSafeInteger(expiry)) return false;
  if (expiry * 1000 <= Date.now()) return false;

  const expected = Buffer.from(digest(key, expiry, withSecret));
  const presented = Buffer.from(signature);

  // Lengths must match before timingSafeEqual will look at the contents, and
  // comparing them is not itself a leak: the length of a SHA-256 digest is
  // not a secret.
  if (expected.length !== presented.length) return false;
  return timingSafeEqual(expected, presented);
}
