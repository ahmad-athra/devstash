import { describe, expect, it, vi } from "vitest";

const { signIn } = vi.hoisted(() => ({ signIn: vi.fn() }));

vi.mock("@/auth", () => ({ signIn }));

import { signInWithGithub } from "@/actions/auth";

describe("signInWithGithub", () => {
  it("starts the GitHub OAuth flow and redirects to the dashboard", async () => {
    await signInWithGithub();

    expect(signIn).toHaveBeenCalledWith("github", { redirectTo: "/dashboard" });
  });

  it("rethrows errors so Next.js redirects propagate", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    signIn.mockRejectedValueOnce(redirect);

    await expect(signInWithGithub()).rejects.toBe(redirect);
  });
});
