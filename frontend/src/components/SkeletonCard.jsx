export default function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-coffee-200 bg-white p-3 shadow-sm">
      <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-stone-200" />
      <div className="mt-3 space-y-2 p-2">
        <div className="h-3 w-1/3 animate-pulse rounded bg-stone-200" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-stone-200" />
        <div className="h-3 w-full animate-pulse rounded bg-stone-100" />
        <div className="flex items-center justify-between pt-3">
          <div className="h-5 w-20 animate-pulse rounded bg-stone-200" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-stone-200" />
        </div>
      </div>
    </div>
  )
}
