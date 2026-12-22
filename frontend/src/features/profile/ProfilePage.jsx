import { useEffect, useState } from 'react'
import { Award, KeyRound, UserRound } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import { validateFullName, validatePassword, validatePhone } from '../../utils/validators'

const inputClass = (hasError) =>
  `w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 ${
    hasError ? 'border-red-400 focus:ring-red-300' : 'border-stone-300 focus:ring-coffee-500'
  }`

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

const ROLE_LABEL = { Customer: 'Khách hàng', Staff: 'Nhân viên', Admin: 'Quản trị viên' }

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)

  const [profile, setProfile] = useState({ fullName: '', phoneNumber: '' })
  const [profileErrors, setProfileErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [pwdErrors, setPwdErrors] = useState({})
  const [savingPwd, setSavingPwd] = useState(false)

  // Lấy dữ liệu mới nhất từ server (điểm tích lũy có thể đã thay đổi).
  useEffect(() => {
    let cancelled = false
    authApi
      .me()
      .then((res) => {
        if (cancelled) return
        updateUser(res.data)
        setProfile({ fullName: res.data.fullName, phoneNumber: res.data.phoneNumber })
      })
      .catch(() => {
        if (!cancelled && user) {
          setProfile({ fullName: user.fullName, phoneNumber: user.phoneNumber })
        }
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submitProfile = async (e) => {
    e.preventDefault()
    const errs = {
      fullName: validateFullName(profile.fullName),
      phoneNumber: validatePhone(profile.phoneNumber),
    }
    setProfileErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    setSavingProfile(true)
    try {
      const res = await authApi.updateProfile({
        fullName: profile.fullName.trim(),
        phoneNumber: profile.phoneNumber.trim(),
      })
      updateUser(res.data)
      toast.success('Đã cập nhật hồ sơ.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  const submitPassword = async (e) => {
    e.preventDefault()
    const errs = {
      currentPassword: pwd.currentPassword ? '' : 'Vui lòng nhập mật khẩu hiện tại.',
      newPassword: validatePassword(pwd.newPassword, 'Mật khẩu mới'),
      confirmPassword: pwd.confirmPassword === pwd.newPassword ? '' : 'Mật khẩu xác nhận không khớp.',
    }
    if (!errs.newPassword && pwd.newPassword === pwd.currentPassword) {
      errs.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.'
    }
    setPwdErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    setSavingPwd(true)
    try {
      await authApi.changePassword({
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      })
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' })
      toast.success('Đổi mật khẩu thành công.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingPwd(false)
    }
  }

  if (!user) return null

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-coffee-200 p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-coffee-100 flex items-center justify-center shrink-0">
          <UserRound className="w-7 h-7 text-coffee-700" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-coffee-900 truncate">{user.fullName}</h1>
          <p className="text-sm text-stone-500 truncate">{user.email}</p>
          <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-coffee-100 text-coffee-700">
            {ROLE_LABEL[user.role] || user.role}
          </span>
        </div>
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
          <Award className="w-6 h-6 text-amber-600" />
          <div>
            <p className="text-xs text-amber-700">Điểm tích lũy</p>
            <p className="text-xl font-bold text-amber-800">{user.loyaltyPoints ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <form
          onSubmit={submitProfile}
          noValidate
          className="bg-white rounded-2xl border border-coffee-200 p-6 space-y-4"
        >
          <h2 className="flex items-center gap-2 font-semibold text-coffee-900">
            <UserRound className="w-5 h-5 text-coffee-700" /> Thông tin cá nhân
          </h2>
          <Field label="Email">
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-stone-50 text-stone-500"
            />
          </Field>
          <Field label="Họ và tên" error={profileErrors.fullName}>
            <input
              type="text"
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className={inputClass(profileErrors.fullName)}
            />
          </Field>
          <Field label="Số điện thoại" error={profileErrors.phoneNumber}>
            <input
              type="tel"
              inputMode="tel"
              value={profile.phoneNumber}
              onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
              className={inputClass(profileErrors.phoneNumber)}
            />
          </Field>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 rounded-lg bg-coffee-700 text-white font-semibold hover:bg-coffee-900 transition disabled:opacity-50"
          >
            {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </form>

        <form
          onSubmit={submitPassword}
          noValidate
          className="bg-white rounded-2xl border border-coffee-200 p-6 space-y-4"
        >
          <h2 className="flex items-center gap-2 font-semibold text-coffee-900">
            <KeyRound className="w-5 h-5 text-coffee-700" /> Đổi mật khẩu
          </h2>
          <Field label="Mật khẩu hiện tại" error={pwdErrors.currentPassword}>
            <input
              type="password"
              autoComplete="current-password"
              value={pwd.currentPassword}
              onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
              className={inputClass(pwdErrors.currentPassword)}
            />
          </Field>
          <Field label="Mật khẩu mới" error={pwdErrors.newPassword}>
            <input
              type="password"
              autoComplete="new-password"
              value={pwd.newPassword}
              onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
              className={inputClass(pwdErrors.newPassword)}
            />
          </Field>
          <Field label="Nhập lại mật khẩu mới" error={pwdErrors.confirmPassword}>
            <input
              type="password"
              autoComplete="new-password"
              value={pwd.confirmPassword}
              onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })}
              className={inputClass(pwdErrors.confirmPassword)}
            />
          </Field>
          <button
            type="submit"
            disabled={savingPwd}
            className="w-full py-2.5 rounded-lg bg-stone-800 text-white font-semibold hover:bg-stone-900 transition disabled:opacity-50"
          >
            {savingPwd ? 'Đang xử lý...' : 'Đổi mật khẩu'}
          </button>
        </form>
      </div>
    </div>
  )
}
