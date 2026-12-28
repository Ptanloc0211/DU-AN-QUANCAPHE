import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function ErrorState({ message = 'Đã xảy ra lỗi khi tải dữ liệu.', onRetry }) {
  return (
    <div role="alert" className="mx-auto my-8 max-w-md rounded-2xl border border-red-200 bg-red-50/70 p-6 text-center">
      <AlertTriangle className="mx-auto h-9 w-9 text-red-600" />
      <p className="mt-3 text-sm font-semibold text-red-900">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          <RefreshCw className="h-4 w-4" />
          Thử lại
        </button>
      )}
    </div>
  )
}
