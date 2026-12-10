import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { changeUserPassword, type ChangePasswordResult } from "@/lib/db/users";
import { changePasswordSchema } from "@/lib/password-schema";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

const FAILURES: Record<Exclude<ChangePasswordResult, "ok">, { error: string; status: number }> = {
  not_found: { error: "User not found", status: 404 },
  no_password: { error: "Cannot change password for OAuth users", status: 400 },
  invalid_current: { error: "Invalid current password", status: 401 },
};

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return errorResponse("Unauthorized", 401);
    }

    // Per user: limits guessing the current password from a hijacked session
    const rateLimit = await checkRateLimit("changePassword", `user:${userId}`);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit);
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid request", 400);
    }

    const result = await changeUserPassword(userId, parsed.data.currentPassword, parsed.data.newPassword);
    if (result !== "ok") {
      return errorResponse(FAILURES[result].error, FAILURES[result].status);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PASSWORD_PATCH]", error);
    return errorResponse("Internal Error", 500);
  }
}
