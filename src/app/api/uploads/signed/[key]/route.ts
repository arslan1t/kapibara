import { NextResponse } from "next/server";
import { readUpload, isValidKey } from "@/lib/storage";
import { verifyUploadSignature } from "@/lib/storage/signing";
import { logger } from "@/lib/logger";

/**
 * Serves a private object to a holder of a valid signature.
 *
 * The sibling route at /api/uploads/[key] authorizes a person — a session or a
 * preview claim — and is the only way a browser reads these files. This one
 * authorizes a link instead, which is what a machine with no session can
 * present: the illustration provider fetches the child's photograph from its
 * own servers and has nothing else to offer.
 *
 * The signature covers the key and the expiry together and is minted only
 * after that same person-level check has already passed, so this adds no way
 * in that did not exist; it moves an existing grant onto a link that expires
 * in minutes. Keys are unguessable and never logged — the key is the address
 * of a child's photograph.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;

  if (!isValidKey(key)) return new NextResponse(null, { status: 404 });

  const url = new URL(request.url);
  const valid = verifyUploadSignature(
    key,
    url.searchParams.get("exp"),
    url.searchParams.get("sig")
  );

  if (!valid) {
    // 404 rather than 403, as the sibling route does: a different answer for a
    // real key would turn this endpoint into a way to discover which exist.
    logger.warn("uploads.signed_denied", {});
    return new NextResponse(null, { status: 404 });
  }

  const file = await readUpload(key);
  if (!file) return new NextResponse(null, { status: 404 });

  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.contentType,
      // The link is short-lived and the content is private: no shared cache
      // may keep a copy, and the expiry must not be worked around by one.
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
