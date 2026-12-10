import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { limitMock } = vi.hoisted(() => ({ limitMock: vi.fn() }));

vi.mock("@upstash/redis", () => ({
  Redis: vi.fn(function Redis() {
    return {};
  }),
}));

vi.mock("@upstash/ratelimit", () => {
  const Ratelimit = vi.fn(function Ratelimit() {
    return { limit: limitMock };
  });
  return {
    Ratelimit: Object.assign(Ratelimit, { slidingWindow: vi.fn() }),
  };
});

// rate-limit.ts caches its Redis client and limiters at module level,
// so each test imports a fresh copy.
async function loadModule() {
  vi.resetModules();
  return import("@/lib/rate-limit");
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("getClientIp", () => {
  it("uses the first x-forwarded-for address", async () => {
    const { getClientIp } = await loadModule();
    const headers = new Headers({ "x-forwarded-for": " 1.1.1.1 , 2.2.2.2" });
    expect(getClientIp(headers)).toBe("1.1.1.1");
  });

  it("falls back to x-real-ip, then localhost", async () => {
    const { getClientIp } = await loadModule();
    expect(getClientIp(new Headers({ "x-real-ip": "3.3.3.3" }))).toBe("3.3.3.3");
    expect(getClientIp(new Headers())).toBe("127.0.0.1");
    expect(getClientIp()).toBe("127.0.0.1");
  });

  it("reads headers from a Request", async () => {
    const { getClientIp } = await loadModule();
    const req = new Request("http://localhost", {
      headers: { "x-forwarded-for": "4.4.4.4" },
    });
    expect(getClientIp(req)).toBe("4.4.4.4");
  });
});

describe("getRateLimitKey", () => {
  it("returns the IP alone without an identifier", async () => {
    const { getRateLimitKey } = await loadModule();
    expect(getRateLimitKey(" 1.1.1.1 ")).toBe("1.1.1.1");
    expect(getRateLimitKey("")).toBe("127.0.0.1");
  });

  it("normalizes the identifier", async () => {
    const { getRateLimitKey } = await loadModule();
    expect(getRateLimitKey("1.1.1.1", " User@Example.COM ")).toBe(
      "1.1.1.1:user@example.com",
    );
  });
});

describe("getRateLimitErrorMessage", () => {
  it("rounds the wait up to whole minutes and seconds", async () => {
    const { getRateLimitErrorMessage } = await loadModule();
    expect(getRateLimitErrorMessage(Date.now() + 90_500)).toEqual({
      message: "Too many attempts. Please try again in 2 minutes.",
      retryAfterSeconds: 91,
    });
  });

  it("uses the singular form and a minimum of one second", async () => {
    const { getRateLimitErrorMessage } = await loadModule();
    expect(getRateLimitErrorMessage(Date.now() - 1000)).toEqual({
      message: "Too many attempts. Please try again in 1 minute.",
      retryAfterSeconds: 1,
    });
  });
});

describe("checkRateLimit", () => {
  it("fails open when Upstash is not configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("login", "key")).resolves.toEqual({
      success: true,
      remaining: 5,
      reset: Date.now(),
    });
    expect(limitMock).not.toHaveBeenCalled();
  });

  it("returns the limiter result when Upstash is configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    limitMock.mockResolvedValue({ success: false, remaining: 0, reset: 123 });
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("register", "key")).resolves.toEqual({
      success: false,
      remaining: 0,
      reset: 123,
    });
    expect(limitMock).toHaveBeenCalledWith("key");
  });

  it("fails open when the limiter throws", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    limitMock.mockRejectedValue(new Error("network down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("forgotPassword", "key")).resolves.toEqual({
      success: true,
      remaining: 3,
      reset: Date.now(),
    });
  });
});

describe("createRateLimitResponse", () => {
  it("returns a 429 with retry headers", async () => {
    const { createRateLimitResponse } = await loadModule();
    const reset = Date.now() + 30_000;
    const res = createRateLimitResponse({ success: false, remaining: 0, reset });

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("30");
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("0");
    expect(res.headers.get("X-RateLimit-Reset")).toBe(String(reset));
    await expect(res.json()).resolves.toEqual({
      error: "Too many attempts. Please try again in 1 minute.",
    });
  });
});

describe("rate limit configs for user-scoped types", () => {
  it.each([
    ["changePassword", 5, "15 m", "ratelimit:user:change-password"],
    ["deleteAccount", 3, "1 h", "ratelimit:user:delete-account"],
    ["itemWrite", 60, "1 m", "ratelimit:items:write"],
  ] as const)("%s uses %i requests per %s", async (type, requests, window, prefix) => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    limitMock.mockResolvedValue({ success: true, remaining: 1, reset: 1 });
    const { Ratelimit } = await import("@upstash/ratelimit");
    vi.mocked(Ratelimit.slidingWindow).mockClear();
    vi.mocked(Ratelimit).mockClear();
    const { checkRateLimit } = await loadModule();

    await checkRateLimit(type, "user:u1");

    const { Ratelimit: Fresh } = await import("@upstash/ratelimit");
    expect(Fresh.slidingWindow).toHaveBeenCalledWith(requests, window);
    expect(vi.mocked(Fresh).mock.calls[0][0]).toMatchObject({ prefix });
  });
});
