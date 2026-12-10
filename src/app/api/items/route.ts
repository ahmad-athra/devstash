import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { createFileItem } from "@/lib/file-items";
import { MAX_UPLOAD_SIZE } from "@/lib/file-upload";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { BodyTooLargeError, checkContentLength, readBodyWithLimit } from "@/lib/request-body";

// Room for the multipart boundaries and the item fields
const MAX_REQUEST_SIZE = MAX_UPLOAD_SIZE + 256 * 1024;

function tooLargeResponse() {
  return NextResponse.json({ error: "The file is too large", fieldErrors: { file: ["The file is too large"] } }, { status: 413 });
}

function lengthRequiredResponse() {
  return NextResponse.json({ error: "The upload must include its size (Content-Length)" }, { status: 411 });
}

// Create a file / image item together with its file, in one request: the file is
// only stored when the user clicks Create. Multipart form: `data` (the item fields
// as JSON, like the createItem action's payload) and `file`. Other item types use
// the createItem server action. Uploaded with XHR so the dialog can show progress.
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Per user, not per IP: creating items needs a session anyway
    const rateLimit = await checkRateLimit("upload", `user:${userId}`);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit);
    }

    // Reject bodies without a valid length (e.g. chunked) or over the limit before
    // reading them, then read no more than the declared length
    const lengthCheck = checkContentLength(req.headers.get("content-length"), MAX_REQUEST_SIZE);
    if (!lengthCheck.ok) {
      return lengthCheck.status === 411 ? lengthRequiredResponse() : tooLargeResponse();
    }

    let body: Uint8Array<ArrayBuffer>;
    try {
      body = await readBodyWithLimit(req.body, lengthCheck.length);
    } catch (error) {
      if (error instanceof BodyTooLargeError) return tooLargeResponse();
      throw error;
    }

    const contentType = req.headers.get("content-type") ?? "";
    const form = await new Response(body, { headers: { "content-type": contentType } }).formData().catch(() => null);
    const data = form?.get("data");
    const file = form?.get("file");
    if (typeof data !== "string") {
      return NextResponse.json({ error: "Invalid item data" }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a file to upload", fieldErrors: { file: ["Choose a file to upload"] } }, { status: 400 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(data);
    } catch {
      return NextResponse.json({ error: "Invalid item data" }, { status: 400 });
    }

    const result = await createFileItem(userId, payload, file);
    if (!result.success) {
      return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors }, { status: result.status });
    }
    return NextResponse.json(result.data, { status: 201 });
  } catch (error) {
    console.error("[ITEM_CREATE_FILE]", error);
    return NextResponse.json({ error: "Could not create the item. Please try again." }, { status: 500 });
  }
}
