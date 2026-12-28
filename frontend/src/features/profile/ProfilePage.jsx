import { useState } from 'react'
import { Award, KeyRound, Save, User, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import { isValidPhone } from '../../utils/format'

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
  })
  const [savingProfile, setSavingProfile] = useState(false)

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!profile.fullName.trim()) {
      toast.error('Họ tên không được để trống.')
      return
    }
    if (!isValidPhone(profile.phoneNumber)) {
      toast.error('Số điện thoại không đúng định dạng.')
      return
    }
    setSavingProfile(true)
    try {
      const res = await authApi.updateProfile({
        fullName: profile.fullName.trim(),
        phoneNumber: profile.phoneNumber.trim(),
      })
      updateUser(res.data || profile)
      toast.success('Cập nhật hồ sơ thành công!')
    } catch (err) {
      toast.error(err.message || 'Cập nhật hồ sơ thất bại.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!pwd.currentPassword) return toast.error('Vui lòng nhập mật khẩu hiện tại.')
    if (pwd.newPassword.length < 6) return toast.error('Mật khẩu mới tối thiểu 6 ký tự.')
    if (pwd.newPassword !== pwd.confirmPassword) return toast.error('Xác nhận mật khẩu không khớp.')

    setSavingPwd(true)
    try {
      await authApi.changePassword({
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      })
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' })
      toast.success('Đổi mật khẩu thành công!')
    } catch (err) {
      toast.error(err.message || 'Đổi mật khẩu thất bại.')
    } finally {
      setSavingPwd(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-coffee-900 to-coffee-700 p-6 text-white sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <User className="h-7 w-7 text-coffee-100" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{user?.fullName}</h1>
            <p className="text-sm text-coffee-100">
              {user?.email} · Vai trò: <strong>{user?.role}</strong>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-3">
          <Award className="h-7 w-7 text-amber-300" />
          <div>
            <span className="block text-xs text-coffee-100">Điểm tích lũy</span>
            <span className="text-2xl font-bold text-amber-200">{user?.loyaltyPoints ?? 0} điểm</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-coffee-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-coffee-900">
            <User className="h-5 w-5 text-coffee-700" />
            Thông tin cá nhân
          </h2>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label htmlFor="prof-email" className="mb-1 block text-sm font-medium text-stone-600">
                Email
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-sm text-stone-500"
              />
            </div>
            <div>
              <label htmlFor="prof-name" className="mb-1 block text-sm font-medium">
                Họ và tên
              </label>
              <input
                id="prof-name"
                type="text"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="mb-1 block text-sm font-medium">
                Số điện thoại
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={profile.phoneNumber}
                onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-coffee-700 font-semibold text-white hover:bg-coffee-900 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-coffee-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-coffee-900">
              <KeyRound className="h-5 w-5 text-coffee-700" />
              Đổi mật khẩu
            </h2>
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-coffee-700 hover:underline"
            >
              {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPwd ? 'Ẩn' : 'Hiện'}
            </button>
          </div>
          <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
            <div>
              <label htmlFor="cur-pwd" className="mb-1 block text-sm font-medium">
                Mật khẩu hiện tại
              </label>
              <input
                id="cur-pwd"
                type={showPwd ? 'text' : 'password'}
                value={pwd.currentPassword}
                onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-pwd" className="mb-1 block text-sm font-medium">
                Mật khẩu mới
              </label>
              <input
                id="new-pwd"
                type={showPwd ? 'text' : 'password'}
                value={pwd.newPassword}
                onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cfm-pwd" className="mb-1 block text-sm font-medium">
                Nhập lại mật khẩu mới
              </label>
              <input
                id="cfm-pwd"
                type={showPwd ? 'text' : 'password'}
                value={pwd.confirmPassword}
                onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingPwd}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-coffee-700 bg-coffee-50 font-semibold text-coffee-900 hover:bg-coffee-100 disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              {savingPwd ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
