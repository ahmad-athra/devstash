"use server";

import { auth } from "@/auth";
import type { z } from "zod";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  updateItem as updateItemQuery,
} from "@/lib/db/items";
import {
  createItemSchema,
  itemIdSchema,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemInput,
} from "@/lib/item-schema";
import type { Item } from "@/types/dashboard";

export type ItemFieldErrors = Partial<Record<keyof UpdateItemInput, string[]>>;
export type CreateItemFieldErrors = Partial<Record<keyof CreateItemInput, string[]>>;

// Group Zod issues by their top-level field
function toFieldErrors<K extends string>(issues: z.core.$ZodIssue[]): Partial<Record<K, string[]>> {
  const fieldErrors: Partial<Record<K, string[]>> = {};
  for (const issue of issues) {
    const field = issue.path[0] as K;
    (fieldErrors[field] ??= []).push(issue.message);
  }
  return fieldErrors;
}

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
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item data",
        fieldErrors: toFieldErrors<keyof UpdateItemInput>(parsed.error.issues),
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

    const parsedId = itemIdSchema.safeParse(itemId);
    if (!parsedId.success) {
      return { success: false, error: parsedId.error.issues[0]?.message ?? "Invalid item id" };
    }

    // Scoped by owner: a missing item and someone else's item look the same
    const deleted = await deleteItemQuery(parsedId.data, userId);
    if (!deleted) {
      return { success: false, error: "Item not found" };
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

    const parsed = createItemSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item data",
        fieldErrors: toFieldErrors<keyof CreateItemInput>(parsed.error.issues),
      };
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
