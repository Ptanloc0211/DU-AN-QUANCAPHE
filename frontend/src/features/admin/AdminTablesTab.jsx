import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, Edit2, Plus, Printer, QrCode, Trash2, X } from 'lucide-react'
import { tableApi } from '../../api/coffeeApi'
import { TABLE_STATUS_META } from '../../utils/format'
import { buildTableQrUrl } from './adminHelpers'

const STATUS_NUM_MAP = {
  Available: 0,
  Occupied: 1,
  Reserved: 2,
}

export default function AdminTablesTab() {
  const queryClient = useQueryClient()
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    tableCode: '',
    name: '',
    capacity: 4,
    status: 0,
  })
  const [error, setError] = useState('')
  const [qrTable, setQrTable] = useState(null)
  const [copied, setCopied] = useState(false)

  const { data: tablesRes, isLoading } = useQuery({
    queryKey: ['admin-tables'],
    queryFn: tableApi.getTables,
  })

  const refreshTables = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-tables'] })
    queryClient.invalidateQueries({ queryKey: ['pos-tables'] })
    queryClient.invalidateQueries({ queryKey: ['tables'] })
  }

  const createMutation = useMutation({
    mutationFn: tableApi.createTable,
    onSuccess: () => {
      setError('')
      setForm({ tableCode: '', name: '', capacity: 4, status: 0 })
      refreshTables()
    },
    onError: (err) => setError(err.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => tableApi.updateTable(id, payload),
    onSuccess: () => {
      setError('')
      setEditingId(null)
      setForm({ tableCode: '', name: '', capacity: 4, status: 0 })
      refreshTables()
    },
    onError: (err) => setError(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: tableApi.deleteTable,
    onSuccess: () => {
      setError('')
      refreshTables()
    },
    onError: (err) => setError(err.message),
  })

  const tables = tablesRes?.data || []

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        payload: {
          tableCode: form.tableCode,
          name: form.name,
          capacity: Number(form.capacity),
          status: Number(form.status),
        },
      })
    } else {
      createMutation.mutate({
        tableCode: form.tableCode,
        name: form.name,
        capacity: Number(form.capacity),
      })
    }
  }

  const startEdit = (table) => {
    setEditingId(table.id)
    setError('')
    setForm({
      tableCode: table.tableCode,
      name: table.name,
      capacity: table.capacity,
      status: STATUS_NUM_MAP[table.status] ?? 0,
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setError('')
    setForm({ tableCode: '', name: '', capacity: 4, status: 0 })
  }

  const qrUrl = qrTable ? buildTableQrUrl(window.location.origin, qrTable.id) : ''

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API may be blocked in non-HTTPS contexts
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-2xl border border-coffee-200 space-y-4 h-fit"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-coffee-900 flex items-center gap-2">
            <Plus className="w-5 h-5" />
            <span>{editingId ? 'Cập nhật bàn' : 'Thêm bàn mới'}</span>
          </h2>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="text-xs text-stone-500 underline">
              Hủy sửa
            </button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Mã bàn (VD: B07)</label>
          <input
            type="text"
            required
            value={form.tableCode}
            onChange={(e) => setForm({ ...form, tableCode: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm uppercase"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Tên bàn (VD: Bàn 07)</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Số chỗ ngồi</label>
          <input
            type="number"
            min={1}
            required
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
          />
        </div>

        {editingId && (
          <div>
            <label className="block text-sm font-medium mb-1">Trạng thái</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
            >
              <option value={0}>Trống</option>
              <option value={1}>Có khách</option>
              <option value={2}>Đã đặt trước</option>
            </select>
          </div>
        )}

        <button
          type="submit"
          disabled={createMutation.isPending || updateMutation.isPending}
          className="w-full py-2.5 rounded-xl bg-coffee-700 text-white font-semibold hover:bg-coffee-900 transition disabled:opacity-50"
        >
          {editingId ? 'Lưu cập nhật' : 'Thêm bàn'}
        </button>
      </form>

      <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-coffee-200">
        <h2 className="text-lg font-bold text-coffee-900 mb-4">
          Danh sách Bàn &amp; Mã QR đặt món ({tables.length})
        </h2>

        {isLoading ? (
          <div className="py-10 text-center text-sm text-stone-500">Đang tải danh sách bàn...</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tables.map((table) => {
              const meta = TABLE_STATUS_META[table.status] || {
                label: table.status,
                color: 'bg-stone-100 text-stone-800 border-stone-200',
              }
              return (
                <div
                  key={table.id}
                  className="p-4 rounded-xl border border-coffee-200 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-coffee-900">
                        {table.name}{' '}
                        <span className="text-xs font-normal text-stone-500">({table.tableCode})</span>
                      </div>
                      <div className="text-xs text-stone-500 mt-0.5">
                        Sức chứa: {table.capacity} chỗ
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                    <button
                      onClick={() => {
                        setCopied(false)
                        setQrTable(table)
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-coffee-50 text-coffee-800 text-xs font-semibold hover:bg-coffee-100"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Mã QR</span>
                    </button>
                    <button
                      onClick={() => startEdit(table)}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50"
                      title="Sửa bàn"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Xóa ${table.name}?`)) {
                          deleteMutation.mutate(table.id)
                        }
                      }}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      title="Xóa bàn"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {qrTable && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 relative shadow-xl">
            <button
              onClick={() => setQrTable(null)}
              className="no-print absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div id="admin-print-qr" className="text-center space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-coffee-700">
                Roast &amp; Brew
              </div>
              <h3 className="text-xl font-bold text-coffee-900">
                {qrTable.name} ({qrTable.tableCode})
              </h3>
              <p className="text-xs text-stone-500">Quét mã QR để xem Menu và gọi món tại bàn</p>

              <div className="flex justify-center py-3">
                <div className="p-3 bg-white border border-coffee-200 rounded-xl inline-block">
                  <QRCodeSVG value={qrUrl} size={180} fgColor="#3f200d" />
                </div>
              </div>

              <p className="text-[11px] text-stone-400 break-all">{qrUrl}</p>
            </div>

            <div className="no-print mt-5 flex gap-2">
              <button
                onClick={handleCopyUrl}
                className="flex-1 py-2 rounded-xl border border-coffee-300 text-coffee-800 text-xs font-semibold hover:bg-coffee-50 flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? 'Đã copy!' : 'Copy link'}</span>
              </button>
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-xl bg-coffee-700 text-white text-xs font-semibold hover:bg-coffee-900 flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In QR</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
