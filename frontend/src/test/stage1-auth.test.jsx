import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { isValidEmail, isValidPhone } from '../utils/format'
import { mockBackend } from '../api/mockDb'
import { useAuthStore } from '../stores/authStore'
import ProtectedRoute from '../routes/ProtectedRoute'

describe('Stage 1 — Auth, Validation & ProtectedRoute', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth()
  })

  it('validates email and Vietnam phone numbers', () => {
    expect(isValidEmail('admin@coffeeshop.vn')).toBe(true)
    expect(isValidEmail('invalid-email')).toBe(false)
    expect(isValidPhone('0901234567')).toBe(true)
    expect(isValidPhone('+84901234567')).toBe(true)
    expect(isValidPhone('12345')).toBe(false)
  })

  it('logs in seeded Admin account and rejects wrong password', async () => {
    const res = await mockBackend.login({ email: 'admin@coffeeshop.vn', password: 'Admin@123' })
    expect(res.success).toBe(true)
    expect(res.data.user.role).toBe('Admin')
    expect(res.data.accessToken).toBeTruthy()

    await expect(
      mockBackend.login({ email: 'admin@coffeeshop.vn', password: 'wrong' })
    ).rejects.toThrow()
  })

  it('registers new customer and updates profile', async () => {
    const email = `test_${Date.now()}@coffeeshop.vn`
    const reg = await mockBackend.register({
      fullName: 'Khách Kiểm Thử',
      email,
      phoneNumber: '0912345678',
      password: 'Password123',
    })
    expect(reg.data.user.role).toBe('Customer')

    const updated = await mockBackend.updateProfile(reg.data.user.id, {
      fullName: 'Khách Đã Đổi Tên',
      phoneNumber: '0987654321',
    })
    expect(updated.data.fullName).toBe('Khách Đã Đổi Tên')
  })

  it('redirects unauthenticated user to /login and blocks Customer from Admin route', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <div>Admin Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Login Screen')).toBeInTheDocument()

    useAuthStore.getState().setAuth({
      accessToken: 'tok',
      refreshToken: 'ref',
      user: { id: 'u1', fullName: 'Khách', role: 'Customer' },
    })

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <div>Admin Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText(/Không có quyền truy cập/i)).toBeInTheDocument()
  })
})
