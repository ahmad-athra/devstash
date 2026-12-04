import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getItemFile } from "@/lib/db/items";
import { buildContentDisposition, getStoredMimeType, getThumbnailKey, THUMBNAIL_MIME_TYPE } from "@/lib/file-upload";
import { getFile } from "@/lib/storage";

// Download proxy for a file / image item: streams the file from storage through the
// app, so the bucket stays private and the browser never makes a cross-origin request.
// `?download=1` always saves the original file. `?variant=thumb` serves an image's small
// WebP thumbnail (cards, drawer preview), falling back to the original when an image
// has none. Otherwise images are shown inline and other files are saved.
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

    const inline = !download && isImage;
    const headers = new Headers({
      // From the stored extension (never from the uploader); thumbnails are always WebP
      "Content-Type": thumbnail ? THUMBNAIL_MIME_TYPE : getStoredMimeType(itemFile.fileName),
      "Content-Disposition": buildContentDisposition(itemFile.fileName, inline ? "inline" : "attachment"),
      // A stored file never changes: its key is new for every upload
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      // An SVG opened directly can't run scripts or load anything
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
