export type PasswordStrengthLabel = '' | 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong';

export interface PasswordStrength {
  /** 0 (empty / too short) to 4 (strong) */
  score: 0 | 1 | 2 | 3 | 4;
  label: PasswordStrengthLabel;
}

// Must match the registration rule (RegisterForm and /api/auth/register reject shorter passwords)
export const MIN_PASSWORD_LENGTH = 6;

const LABELS: PasswordStrengthLabel[] = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

// Client-side hint only: it never changes what the server accepts.
// Points for length (8+, 12+), mixed case, digits and symbols, capped at 4.
export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: '' };
  if (password.length < MIN_PASSWORD_LENGTH) return { score: 0, label: 'Too short' };

  let points = 1;
  if (password.length >= 12) points++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points++;
  if (/\d/.test(password)) points++;
  if (/[^A-Za-z0-9]/.test(password)) points++;

  // Long but single-class passwords (e.g. "aaaaaaaaaaaaaa") stay weak
  if (new Set(password).size <= 2) points = 1;

  const score = Math.min(points, 4) as PasswordStrength['score'];
  return { score, label: LABELS[score] };
}
