import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { signUploadUrl, verifyUploadSignature } from "../src/lib/storage/signing";

/**
 * A signed upload link is a bearer token for one child's photograph, so the
 * cases that matter are the ones where it must NOT open: a key that was swapped
 * after signing, an expiry pushed into the future, a signature from a different
 * secret, and one that has simply run out.
 */

const KEY = "0f3c2a1b-4d5e-6f70-8192-a3b4c5d6e7f8.jpg";
const OTHER_KEY = "11112222-3333-4444-5555-666677778888.jpg";
const BASE = "https://capibara.uz";

function parse(url: string): { exp: string; sig: string } {
  const parsed = new URL(url);
  return {
    exp: parsed.searchParams.get("exp") ?? "",
    sig: parsed.searchParams.get("sig") ?? "",
  };
}

describe("Signed links to a private upload", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret-for-upload-signing";
  });

  it("opens the object it was minted for", () => {
    const url = signUploadUrl(KEY, 900, BASE);
    assert.ok(url, "a URL should be produced when a secret is configured");

    const { exp, sig } = parse(url);
    assert.equal(verifyUploadSignature(KEY, exp, sig), true);
  });

  it("is absolute, so a third party can fetch it", () => {
    const url = signUploadUrl(KEY, 900, BASE)!;
    assert.ok(url.startsWith("https://capibara.uz/api/uploads/signed/"));
  });

  it("does not open a different object", () => {
    const { exp, sig } = parse(signUploadUrl(KEY, 900, BASE)!);
    assert.equal(verifyUploadSignature(OTHER_KEY, exp, sig), false);
  });

  it("does not open with the expiry pushed out", () => {
    const url = signUploadUrl(KEY, 60, BASE)!;
    const { exp, sig } = parse(url);
    const later = String(Number(exp) + 86_400);
    assert.equal(verifyUploadSignature(KEY, later, sig), false);
  });

  it("stops opening once it has expired", () => {
    const url = signUploadUrl(KEY, 1, BASE)!;
    const { sig } = parse(url);
    const past = String(Math.floor(Date.now() / 1000) - 10);
    assert.equal(verifyUploadSignature(KEY, past, sig), false);
  });

  it("does not open with a signature from another secret", () => {
    const { exp, sig } = parse(signUploadUrl(KEY, 900, BASE)!);
    process.env.AUTH_SECRET = "a-different-secret";
    assert.equal(verifyUploadSignature(KEY, exp, sig), false);
  });

  it("refuses a missing or malformed signature", () => {
    const { exp } = parse(signUploadUrl(KEY, 900, BASE)!);
    assert.equal(verifyUploadSignature(KEY, exp, null), false);
    assert.equal(verifyUploadSignature(KEY, exp, ""), false);
    assert.equal(verifyUploadSignature(KEY, exp, "not-a-signature"), false);
    assert.equal(verifyUploadSignature(KEY, "not-a-number", "x"), false);
  });

  it("mints nothing at all without a secret", () => {
    delete process.env.AUTH_SECRET;
    assert.equal(signUploadUrl(KEY, 900, BASE), null);
    assert.equal(verifyUploadSignature(KEY, "9999999999", "x"), false);
  });
});
