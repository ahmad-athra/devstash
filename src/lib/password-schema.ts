import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from './password-strength';

// bcrypt only uses the first 72 bytes of a password and ignores the rest
export const MAX_PASSWORD_BYTES = 72;

const utf8Length = (value: string) => new TextEncoder().encode(value).byteLength;

// Body of PATCH /api/user/password
export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ error: 'Missing required fields' })
    .min(1, 'Missing required fields')
    .max(1024, 'Invalid current password'),
  newPassword: z
    .string({ error: 'Missing required fields' })
    .min(1, 'Missing required fields')
    .min(MIN_PASSWORD_LENGTH, `New password must be at least ${MIN_PASSWORD_LENGTH} characters long`)
    .refine((value) => utf8Length(value) <= MAX_PASSWORD_BYTES, {
      message: `New password must be at most ${MAX_PASSWORD_BYTES} characters long`,
    }),
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
