// Shared sign-in settings for the e2e tests and playwright.config.ts.

export const AUTH_STATE = "e2e/.auth/user.json";

export const E2E_EMAIL = process.env.E2E_EMAIL ?? "demo@devstash.io";

export function getE2EPassword(): string {
  const password = process.env.E2E_PASSWORD;
  if (!password) {
    throw new Error(
      "E2E_PASSWORD is not set. Add it to .env (local) or the CI secrets: the password of the seeded demo user."
    );
  }
  return password;
}
