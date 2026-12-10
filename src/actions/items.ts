"use server";

import { auth } from "@/auth";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  updateItem as updateItemQuery,
} from "@/lib/db/items";
import { getThumbnailKey, isUploadKind } from "@/lib/file-upload";
import { checkRateLimit, getRateLimitErrorMessage } from "@/lib/rate-limit";
import { deleteFiles } from "@/lib/storage";
import {
  createItemSchema,
  itemIdSchema,
  toFieldErrors,
  updateItemSchema,
  type CreateItemFieldErrors,
  type CreateItemInput,
  type UpdateItemInput,
} from "@/lib/item-schema";
import type { Item } from "@/types/dashboard";

// Per-user limit on creating, editing and deleting items (tags are a shared table,
// so unlimited writes could flood it). Returns the error to show when over it.
async function checkItemWriteLimit(userId: string): Promise<string | null> {
  const rateLimit = await checkRateLimit("itemWrite", `user:${userId}`);
  return rateLimit.success ? null : getRateLimitErrorMessage(rateLimit.reset).message;
}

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

    const limitError = await checkItemWriteLimit(userId);
    if (limitError) {
      return { success: false, error: limitError };
    }

    const parsedId = itemIdSchema.safeParse(itemId);
    if (!parsedId.success) {
      return { success: false, error: "Item not found" };
    }

    const parsed = updateItemSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item data",
        fieldErrors: toFieldErrors<keyof UpdateItemInput>(parsed.error.issues),
      };
    }

    // Scoped by owner: a missing item and someone else's item look the same
    const updated = await updateItemQuery(parsedId.data, userId, parsed.data);
    if (!updated) {
      return { success: false, error: "Item not found" };
    }

    return { success: true, data: updated };
  } catch (error) {
    console.error("[ITEM_UPDATE]", error);
    return { success: false, error: "Could not save the item. Please try again." };
  }
}

export type DeleteItemResult =
  | { success: true; data: { id: string }; error?: undefined }
  | { success: false; data?: undefined; error: string };

export async function deleteItem(itemId: string): Promise<DeleteItemResult> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "You must be signed in to delete items" };
    }

    const limitError = await checkItemWriteLimit(userId);
    if (limitError) {
      return { success: false, error: limitError };
    }

    const parsedId = itemIdSchema.safeParse(itemId);
    if (!parsedId.success) {
      return { success: false, error: parsedId.error.issues[0]?.message ?? "Invalid item id" };
    }

    // Scoped by owner: a missing item and someone else's item look the same
    const deleted = await deleteItemQuery(parsedId.data, userId);
    if (!deleted) {
      return { success: false, error: "Item not found" };
    }

    // The item is gone either way; a file left in storage is logged, not surfaced.
    // An image's thumbnail goes with it (deleting a missing key is a no-op).
    if (deleted.fileKey) {
      try {
        await deleteFiles([deleted.fileKey, getThumbnailKey(deleted.fileKey)]);
      } catch (error) {
        console.error("[ITEM_DELETE_FILE]", deleted.fileKey, error);
      }
    }

    return { success: true, data: { id: parsedId.data } };
  } catch (error) {
    console.error("[ITEM_DELETE]", error);
    return { success: false, error: "Could not delete the item. Please try again." };
  }
}

export type CreateItemResult =
  | { success: true; data: Item; error?: undefined }
  | { success: false; data?: undefined; error: string; fieldErrors?: CreateItemFieldErrors };

export async function createItem(data: CreateItemInput): Promise<CreateItemResult> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "You must be signed in to create items" };
    }

    const limitError = await checkItemWriteLimit(userId);
    if (limitError) {
      return { success: false, error: limitError };
    }

    const parsed = createItemSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item data",
        fieldErrors: toFieldErrors<keyof CreateItemInput>(parsed.error.issues),
      };
    }

    // Files and images are uploaded and created together by POST /api/items
    if (isUploadKind(parsed.data.type)) {
      return { success: false, error: "Upload the file to create this item", fieldErrors: { type: ["Upload the file to create this item"] } };
    }

    const created = await createItemQuery(userId, parsed.data);
    if (!created) {
      return { success: false, error: "Item type not found" };
    }

    return { success: true, data: created };
  } catch (error) {
    console.error("[ITEM_CREATE]", error);
    return { success: false, error: "Could not create the item. Please try again." };
  }
}
