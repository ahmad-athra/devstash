import { cn } from '@/lib/utils';
import { getPasswordStrength } from '@/lib/password-strength';

const BAR_COLORS = ['bg-red-500', 'bg-red-500', 'bg-command', 'bg-note', 'bg-link'];
const TEXT_COLORS = ['text-red-400', 'text-red-400', 'text-command', 'text-note', 'text-link'];

// Visual hint only; registration rules are enforced by the form and the API
export default function PasswordStrengthMeter({ password, id }: { password: string; id: string }) {
  const { score, label } = getPasswordStrength(password);
  if (!label) return null;

  return (
    <div id={id} className="space-y-1" aria-live="polite">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn('h-1 flex-1 rounded-full transition-colors', step <= score ? BAR_COLORS[score] : 'bg-zinc-800')}
          />
        ))}
      </div>
      <p className={cn('text-[11px] font-medium', TEXT_COLORS[score])}>Password strength: {label}</p>
    </div>
  );
}
