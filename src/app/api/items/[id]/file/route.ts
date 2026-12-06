import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getItemFile } from "@/lib/db/items";
import { buildContentDisposition, getThumbnailKey, THUMBNAIL_MIME_TYPE } from "@/lib/file-upload";
import { getFileResponseMode } from "@/lib/file-preview";
import { getFile } from "@/lib/storage";

// Download proxy for a file / image item: streams the file from storage through the
// app, so the bucket stays private and the browser never makes a cross-origin request.
// `?download=1` always saves the original file. `?variant=thumb` serves an image's small
// WebP thumbnail (cards, drawer preview), falling back to the original when an image
// has none. `?preview=1` shows a PDF in the browser's viewer and a text file as plain
// text (see getFileResponseMode). Otherwise images are shown inline and other files are saved.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/items/[id]/file">) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    // Same 404 for "missing", "not yours" and "no file" so ids can't be probed
    const itemFile = await getItemFile(id, userId);
    if (!itemFile) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const params = req.nextUrl.searchParams;
    const download = params.get("download") === "1";
    const isImage = itemFile.typeName === "image";
    const wantsThumbnail = !download && isImage && params.get("variant") === "thumb";

    const thumbnail = wantsThumbnail ? await getFile(getThumbnailKey(itemFile.key)) : null;
    const stored = thumbnail ?? (await getFile(itemFile.key));
    if (!stored) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const mode = getFileResponseMode(itemFile.typeName, itemFile.fileName, {
      download,
      preview: params.get("preview") === "1",
    });
    const headers = new Headers({
      // From the stored extension (never from the uploader); thumbnails are always WebP
      "Content-Type": thumbnail ? THUMBNAIL_MIME_TYPE : mode.contentType,
      "Content-Disposition": buildContentDisposition(itemFile.fileName, mode.inline ? "inline" : "attachment"),
      // A stored file never changes: its key is new for every upload
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      // A file opened directly (SVG, PDF, text preview) can't run scripts or load anything
      "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
    });
    const size = stored.size ?? (thumbnail ? null : itemFile.fileSize);
    if (size) headers.set("Content-Length", String(size));

    return new Response(stored.body, { headers });
  } catch (error) {
    console.error("[ITEM_FILE_GET]", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
