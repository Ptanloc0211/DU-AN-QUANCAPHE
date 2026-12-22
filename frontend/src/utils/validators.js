// Quy tắc validate dùng chung (khớp với InputRules phía BE).
export const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const PHONE_REGEX = /^(\+84|0)\d{9,10}$/
export const MIN_PASSWORD_LENGTH = 6

export const validateFullName = (v) =>
  (v || '').trim().length < 2 ? 'Họ tên phải có ít nhất 2 ký tự.' : ''

export const validateEmail = (v) =>
  EMAIL_REGEX.test((v || '').trim()) ? '' : 'Email không hợp lệ.'

export const validatePhone = (v) =>
  PHONE_REGEX.test((v || '').trim()) ? '' : 'Số điện thoại không hợp lệ (VD: 0901234567).'

export const validatePassword = (v, label = 'Mật khẩu') =>
  (v || '').length < MIN_PASSWORD_LENGTH
    ? `${label} tối thiểu ${MIN_PASSWORD_LENGTH} ký tự.`
    : ''
