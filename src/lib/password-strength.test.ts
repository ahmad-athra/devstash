import { describe, it, expect } from 'vitest';
import { getPasswordStrength, MIN_PASSWORD_LENGTH } from './password-strength';

describe('getPasswordStrength', () => {
  it('returns an empty label for an empty password', () => {
    expect(getPasswordStrength('')).toEqual({ score: 0, label: '' });
  });

  it('flags passwords shorter than the minimum', () => {
    expect(getPasswordStrength('a'.repeat(MIN_PASSWORD_LENGTH - 1))).toEqual({ score: 0, label: 'Too short' });
  });

  it('accepts the minimum length used by registration (6)', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(6);
    expect(getPasswordStrength('abcdef').label).toBe('Weak');
  });

  it('rates a plain lowercase 8-char password as weak', () => {
    expect(getPasswordStrength('password')).toEqual({ score: 1, label: 'Weak' });
  });

  it('gives a point each for length 12+, mixed case, digits and symbols', () => {
    expect(getPasswordStrength('passwordlong').score).toBe(2);
    expect(getPasswordStrength('Password').score).toBe(2);
    expect(getPasswordStrength('Password1').score).toBe(3);
  });

  it('caps the score at 4 (strong)', () => {
    expect(getPasswordStrength('Correct-Horse-9-Battery')).toEqual({ score: 4, label: 'Strong' });
  });

  it('keeps repetitive passwords weak even when long', () => {
    expect(getPasswordStrength('aaaaaaaaaaaaaaaa')).toEqual({ score: 1, label: 'Weak' });
    expect(getPasswordStrength('abababababababab').score).toBe(1);
  });

  it('counts unicode and spaces as symbols', () => {
    expect(getPasswordStrength('pässword').score).toBe(2);
    expect(getPasswordStrength('pass word').score).toBe(2);
  });
});
