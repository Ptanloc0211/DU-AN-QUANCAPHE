import { useEffect, useState } from 'react'
import {
  Award,
  KeyRound,
  UserRound,
  Mail,
  Phone,
  Eye,
  EyeOff,
  Crown,
  ShieldCheck,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import { validateFullName, validatePassword, validatePhone } from '../../utils/validators'

const ROLE_LABEL = { Customer: 'Khách hàng', Staff: 'Nhân viên', Admin: 'Quản trị viên' }

const getTier = (points = 0) => {
  if (points >= 500) return { name: 'VIP Gold', next: null, min: 500, accent: 'from-amber-500 to-amber-600' }
  if (points >= 200) return { name: 'Thành viên Vàng', next: 500, min: 200, accent: 'from-blue-600 to-indigo-700' }
  if (points >= 50) return { name: 'Thành viên Bạc', next: 200, min: 50, accent: 'from-sky-600 to-blue-700' }
  return { name: 'Thành viên Mới', next: 50, min: 0, accent: 'from-[#084298] via-[#0d6efd] to-[#1d8cf8]' }
}

const getInitials = (name) => {
  const parts = (name || 'U').trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-red-400 bg-red-50/40 focus:ring-red-200'
      : 'border-stone-300 bg-stone-50/50 focus:bg-white focus:border-coffee-500 focus:ring-coffee-200'
  }`

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-stone-700 mb-1.5">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)

  const [profile, setProfile] = useState({ fullName: '', phoneNumber: '' })
  const [profileErrors, setProfileErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [showPwd, setShowPwd] = useState({ cur: false, next: false, confirm: false })
  const [pwdErrors, setPwdErrors] = useState({})
  const [savingPwd, setSavingPwd] = useState(false)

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
      toast.success('Đã cập nhật hồ sơ thành công!')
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
      toast.success('Đổi mật khẩu thành công!')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingPwd(false)
    }
  }

  if (!user) return null

  const points = user.loyaltyPoints ?? 0
  const tier = getTier(points)
  const progress = tier.next
    ? Math.min(100, Math.round(((points - tier.min) / (tier.next - tier.min)) * 100))
    : 100

  const isDirty =
    profile.fullName.trim() !== (user.fullName || '').trim() ||
    profile.phoneNumber.trim() !== (user.phoneNumber || '').trim()

  const renderPwdInput = (key, showKey, autoComplete) => (
    <div className="relative">
      <input
        type={showPwd[showKey] ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={pwd[key]}
        onChange={(e) => {
          setPwd({ ...pwd, [key]: e.target.value })
          if (pwdErrors[key]) setPwdErrors({ ...pwdErrors, [key]: '' })
        }}
        className={`${inputClass(pwdErrors[key])} pr-10`}
      />
      <button
        type="button"
        onClick={() => setShowPwd((s) => ({ ...s, [showKey]: !s[showKey] }))}
        aria-label="Hiện/ẩn mật khẩu"
        className="absolute inset-y-0 right-0 px-3 text-stone-400 hover:text-coffee-700"
      >
        {showPwd[showKey] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-slide">
      {/* Thẻ thành viên Loyalty kiểu Roastery Dark Roast & Brushed Gold */}
      <div className="relative overflow-hidden rounded-3xl member-card-surface text-coffee-50 p-6 sm:p-8 shadow-lg border border-coffee-700/40">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 relative">
          <div className="w-16 h-16 rounded-2xl bg-coffee-500/25 border border-amber-200/30 flex items-center justify-center font-editorial text-2xl font-bold text-amber-100 shrink-0">
            {getInitials(user.fullName)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.22em] text-amber-200/80 font-semibold mb-1">
              Roast &amp; Brew Membership
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-editorial text-2xl font-bold truncate text-white">{user.fullName}</h1>
              <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-white/15 border border-white/15 text-coffee-50">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-200" />
                {ROLE_LABEL[user.role] || user.role}
              </span>
            </div>
            <p className="text-sm text-coffee-100/80 truncate mt-1 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 shrink-0" /> {user.email}
            </p>
            <div className="mt-4 max-w-md">
              <div className="flex items-center justify-between text-xs text-coffee-100/90 mb-1.5">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                  <Crown className="w-3.5 h-3.5" /> {tier.name}
                </span>
                <span>
                  {tier.next ? `Còn ${tier.next - points} điểm lên hạng tiếp theo` : 'Hạng cao nhất'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-coffee-500 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="sm:text-right bg-white/5 border border-white/15 rounded-2xl px-5 py-3.5 shrink-0">
            <div className="flex sm:justify-end items-center gap-1.5 text-xs text-amber-200 font-medium">
              <Award className="w-4 h-4" /> Điểm tích lũy
            </div>
            <p className="font-editorial text-3xl font-bold tracking-tight mt-0.5 text-white">{points}</p>
          </div>
        </div>
      </div>

      {/* Form sửa thông tin & Đổi mật khẩu */}
      <div className="grid md:grid-cols-2 gap-6">
        <form
          onSubmit={submitProfile}
          noValidate
          className="bg-white rounded-2xl border border-coffee-200/80 shadow-sm p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-coffee-900">
              <UserRound className="w-5 h-5 text-coffee-700" /> Thông tin cá nhân
            </h2>
            {isDirty && (
              <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                Chưa lưu
              </span>
            )}
          </div>
          <Field label="Email đăng nhập">
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-100 text-stone-500 text-sm cursor-not-allowed"
            />
          </Field>
          <Field label="Họ và tên" error={profileErrors.fullName}>
            <input
              type="text"
              value={profile.fullName}
              onChange={(e) => {
                setProfile({ ...profile, fullName: e.target.value })
                if (profileErrors.fullName) setProfileErrors({ ...profileErrors, fullName: '' })
              }}
              className={inputClass(profileErrors.fullName)}
            />
          </Field>
          <Field label="Số điện thoại" error={profileErrors.phoneNumber}>
            <div className="relative">
              <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                inputMode="tel"
                value={profile.phoneNumber}
                onChange={(e) => {
                  setProfile({ ...profile, phoneNumber: e.target.value })
                  if (profileErrors.phoneNumber) setProfileErrors({ ...profileErrors, phoneNumber: '' })
                }}
                className={`${inputClass(profileErrors.phoneNumber)} pl-10`}
              />
            </div>
          </Field>
          <button
            type="submit"
            disabled={savingProfile || !isDirty}
            className="w-full py-2.5 rounded-xl bg-coffee-700 text-white font-semibold hover:bg-coffee-900 shadow-sm transition disabled:opacity-50"
          >
            {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </form>

        <form
          onSubmit={submitPassword}
          noValidate
          className="bg-white rounded-2xl border border-coffee-200/80 shadow-sm p-6 space-y-4"
        >
          <h2 className="flex items-center gap-2 font-bold text-coffee-900">
            <KeyRound className="w-5 h-5 text-coffee-700" /> Bảo mật &amp; Đổi mật khẩu
          </h2>
          <Field label="Mật khẩu hiện tại" error={pwdErrors.currentPassword}>
            {renderPwdInput('currentPassword', 'cur', 'current-password')}
          </Field>
          <Field label="Mật khẩu mới" error={pwdErrors.newPassword}>
            {renderPwdInput('newPassword', 'next', 'new-password')}
          </Field>
          <Field label="Nhập lại mật khẩu mới" error={pwdErrors.confirmPassword}>
            {renderPwdInput('confirmPassword', 'confirm', 'new-password')}
          </Field>
          <button
            type="submit"
            disabled={savingPwd}
            className="w-full py-2.5 rounded-xl bg-stone-800 text-white font-semibold hover:bg-stone-900 shadow-sm transition disabled:opacity-50"
          >
            {savingPwd ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </div>
    </div>
  )
}
