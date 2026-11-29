import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getItemById } from "@/lib/db/items";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    const item = await getItemById(id, userId);

    // Same 404 for "missing" and "not yours" so ids can't be probed
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    return NextResponse.json(item);
  } catch (error) {
    console.error("[ITEM_GET]", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
