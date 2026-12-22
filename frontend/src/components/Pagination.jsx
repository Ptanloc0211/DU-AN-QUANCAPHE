import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null

  return (
    <div className="mt-8 flex items-center justify-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className="p-2 rounded-xl border border-coffee-200 bg-white text-stone-700 hover:bg-coffee-50 disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Trang trước"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
        <button
          key={pageNum}
          type="button"
          onClick={() => onPageChange(pageNum)}
          className={`min-w-[38px] h-[38px] px-3 rounded-xl text-sm font-medium transition ${
            pageNum === page
              ? 'bg-coffee-700 text-white'
              : 'bg-white border border-coffee-200 text-stone-700 hover:bg-coffee-50'
          }`}
        >
          {pageNum}
        </button>
      ))}

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        className="p-2 rounded-xl border border-coffee-200 bg-white text-stone-700 hover:bg-coffee-50 disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Trang sau"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  )
}
