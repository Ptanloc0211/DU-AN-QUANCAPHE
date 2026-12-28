import { Coffee } from 'lucide-react'

export default function EmptyState({ title = 'Chưa có dữ liệu', description = '', action }) {
  return (
    <div className="rounded-2xl border border-dashed border-coffee-200 bg-white px-6 py-12 text-center">
      <Coffee className="mx-auto h-10 w-10 text-coffee-500" />
      <h3 className="mt-3 text-base font-semibold text-stone-800">{title}</h3>
      {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
