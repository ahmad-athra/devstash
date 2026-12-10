import { describe, expect, it } from 'vitest';
import { changePasswordSchema, MAX_PASSWORD_BYTES } from './password-schema';

const firstError = (input: unknown) => {
  const result = changePasswordSchema.safeParse(input);
  return result.success ? null : result.error.issues[0]?.message;
};

describe('changePasswordSchema', () => {
  it('accepts a valid current and new password', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'old-pass', newPassword: 'new-pass' })).toEqual({
      success: true,
      data: { currentPassword: 'old-pass', newPassword: 'new-pass' },
    });
  });

  it('rejects missing fields and non-object bodies', () => {
    expect(firstError({})).toBe('Missing required fields');
    expect(firstError({ currentPassword: 'old-pass' })).toBe('Missing required fields');
    expect(firstError({ currentPassword: '', newPassword: 'new-pass' })).toBe('Missing required fields');
    expect(firstError(null)).not.toBeNull();
    expect(firstError('text')).not.toBeNull();
  });

  it('rejects non-string passwords instead of throwing', () => {
    expect(firstError({ currentPassword: 'old-pass', newPassword: 123456 })).toBe('Missing required fields');
    expect(firstError({ currentPassword: ['x'], newPassword: 'new-pass' })).toBe('Missing required fields');
  });

  it('requires at least 6 characters for the new password', () => {
    expect(firstError({ currentPassword: 'old-pass', newPassword: '12345' })).toBe(
      'New password must be at least 6 characters long',
    );
    expect(firstError({ currentPassword: 'old-pass', newPassword: '123456' })).toBeNull();
  });

  it('rejects new passwords bcrypt would truncate (over 72 bytes)', () => {
    const tooLong = 'New password must be at most 72 characters long';
    expect(firstError({ currentPassword: 'old-pass', newPassword: 'a'.repeat(MAX_PASSWORD_BYTES) })).toBeNull();
    expect(firstError({ currentPassword: 'old-pass', newPassword: 'a'.repeat(MAX_PASSWORD_BYTES + 1) })).toBe(tooLong);
    // 37 two-byte characters = 74 bytes
    expect(firstError({ currentPassword: 'old-pass', newPassword: 'é'.repeat(37) })).toBe(tooLong);
  });
});
