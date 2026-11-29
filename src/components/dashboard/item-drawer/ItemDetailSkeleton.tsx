const BLOCK = 'rounded-md bg-zinc-800/50 animate-pulse';

// Placeholder shown in the drawer body while the item's full detail is fetched
export default function ItemDetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading item details">
      <div className="space-y-2">
        <div className={`${BLOCK} h-2.5 w-20`} />
        <div className={`${BLOCK} h-14 w-full rounded-xl`} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className={`${BLOCK} h-2.5 w-24`} />
          <div className={`${BLOCK} h-7 w-16`} />
        </div>
        <div className={`${BLOCK} h-56 w-full rounded-xl`} />
      </div>

      <div className="space-y-2">
        <div className={`${BLOCK} h-2.5 w-12`} />
        <div className="flex gap-2">
          <div className={`${BLOCK} h-6 w-16`} />
          <div className={`${BLOCK} h-6 w-14`} />
          <div className={`${BLOCK} h-6 w-20`} />
        </div>
      </div>

      <div className="space-y-2">
        <div className={`${BLOCK} h-2.5 w-24`} />
        <div className="flex gap-2">
          <div className={`${BLOCK} h-8 w-32 rounded-lg`} />
          <div className={`${BLOCK} h-8 w-28 rounded-lg`} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className={`${BLOCK} h-14 rounded-lg`} />
        <div className={`${BLOCK} h-14 rounded-lg`} />
      </div>
    </div>
  );
}
