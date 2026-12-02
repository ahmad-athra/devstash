"use server";

import { auth } from "@/auth";
import { updateItem as updateItemQuery } from "@/lib/db/items";
import { updateItemSchema, type UpdateItemInput } from "@/lib/item-schema";
import type { Item } from "@/types/dashboard";

export type ItemFieldErrors = Partial<Record<keyof UpdateItemInput, string[]>>;

export type UpdateItemResult =
  | { success: true; data: Item; error?: undefined }
  | { success: false; data?: undefined; error: string; fieldErrors?: ItemFieldErrors };

export async function updateItem(itemId: string, data: UpdateItemInput): Promise<UpdateItemResult> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "You must be signed in to edit items" };
    }

    const parsed = updateItemSchema.safeParse(data);
    if (!parsed.success) {
      const fieldErrors: ItemFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof UpdateItemInput;
        (fieldErrors[field] ??= []).push(issue.message);
      }
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item data",
        fieldErrors,
      };
    }

    // Scoped by owner: a missing item and someone else's item look the same
    const updated = await updateItemQuery(itemId, userId, parsed.data);
    if (!updated) {
      return { success: false, error: "Item not found" };
    }

    return { success: true, data: updated };
  } catch (error) {
    console.error("[ITEM_UPDATE]", error);
    return { success: false, error: "Could not save the item. Please try again." };
  }
}
