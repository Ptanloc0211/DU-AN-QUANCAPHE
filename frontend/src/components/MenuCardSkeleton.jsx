export default function MenuCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-coffee-200 overflow-hidden shadow-sm animate-pulse">
      <div className="w-full h-48 bg-stone-200" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-20 bg-stone-200 rounded" />
        <div className="h-5 w-3/4 bg-stone-200 rounded" />
        <div className="h-3 w-full bg-stone-100 rounded" />
        <div className="h-3 w-2/3 bg-stone-100 rounded" />
        <div className="pt-2 flex items-center justify-between">
          <div className="h-6 w-24 bg-stone-200 rounded" />
          <div className="h-9 w-24 bg-stone-200 rounded-xl" />
        </div>
      </div>
    </div>
  )
}
