export default function Spinner({ label = 'Đang tải dữ liệu...' }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-12 text-stone-600">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-coffee-200 border-t-coffee-700" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}
