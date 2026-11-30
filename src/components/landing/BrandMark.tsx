import Link from 'next/link';
import { Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  href?: string;
  className?: string;
}

// DevStash logo + wordmark, linking home
export function BrandMark({ href = '/', className }: BrandMarkProps) {
  return (
    <Link href={href} aria-label="DevStash home" className={cn('flex items-center gap-2.5 rounded-lg', className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-tr from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/20">
        <Layers className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-bold tracking-tight text-white">DevStash</span>
    </Link>
  );
}
