import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { deleteUserAccount } from "@/lib/db/users";
import { sendAccountDeletionEmail } from "@/lib/mail";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function DELETE() {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return errorResponse("Unauthorized", 401);
    }

    const rateLimit = await checkRateLimit("deleteAccount", `user:${userId}`);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit);
    }

    // Deletes the user (the cascade takes their data) and their stored files
    const deleted = await deleteUserAccount(userId);
    if (!deleted) {
      return errorResponse("User not found", 404);
    }

    const userEmail = session.user?.email;
    if (userEmail) {
      await sendAccountDeletionEmail(userEmail);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[USER_DELETE]", error);
    return errorResponse("Internal Error", 500);
  }
}
