import { CalendarPlus, History } from 'lucide-react';
import { formatRelativeTime, formatShortDate } from '@/lib/date';

interface ItemMetaFooterProps {
  createdAt: string;
  updatedAt: string;
}

// Low-priority metadata, kept out of the reading flow at the bottom of the drawer
export default function ItemMetaFooter({ createdAt, updatedAt }: ItemMetaFooterProps) {
  const created = formatShortDate(createdAt);
  const updated = formatRelativeTime(updatedAt);

  return (
    <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 border-t border-zinc-800/80 bg-zinc-950/40 text-[11px] text-zinc-500">
      <span className="flex items-center gap-1.5 min-w-0 truncate" title={`Created ${created}`}>
        <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">Created {created}</span>
      </span>
      <span className="flex items-center gap-1.5 shrink-0" title={`Updated ${formatShortDate(updatedAt)}`}>
        <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Updated {updated}</span>
      </span>
    </div>
  );
}
