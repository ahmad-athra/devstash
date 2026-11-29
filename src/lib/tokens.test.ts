import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { verificationToken } = vi.hoisted(() => ({
  verificationToken: {
    findFirst: vi.fn(),
    delete: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: { verificationToken } }));

import {
  generatePasswordResetToken,
  generateVerificationToken,
} from "@/lib/tokens";

const NOW = new Date("2026-01-01T00:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  verificationToken.create.mockImplementation(({ data }) =>
    Promise.resolve(data),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

describe.each([
  ["generateVerificationToken", generateVerificationToken],
  ["generatePasswordResetToken", generatePasswordResetToken],
])("%s", (_name, generate) => {
  it("creates a UUID token that expires in 24 hours", async () => {
    verificationToken.findFirst.mockResolvedValue(null);

    const token = await generate("user@example.com");

    expect(token.identifier).toBe("user@example.com");
    expect(token.token).toMatch(UUID_V4);
    expect(token.expires).toEqual(new Date(NOW.getTime() + DAY_MS));
    expect(verificationToken.delete).not.toHaveBeenCalled();
  });

  it("replaces an existing token for the same email", async () => {
    verificationToken.findFirst.mockResolvedValue({
      identifier: "user@example.com",
      token: "old-token",
      expires: NOW,
    });

    const token = await generate("user@example.com");

    expect(verificationToken.findFirst).toHaveBeenCalledWith({
      where: { identifier: "user@example.com" },
    });
    expect(verificationToken.delete).toHaveBeenCalledWith({
      where: { token: "old-token" },
    });
    expect(token.token).not.toBe("old-token");
  });
});
