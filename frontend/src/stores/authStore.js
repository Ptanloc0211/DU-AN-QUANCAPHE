import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setAuth: (authData) =>
        set({
          accessToken: authData.accessToken,
          refreshToken: authData.refreshToken,
          user: authData.user,
        }),
      // Cập nhật thông tin user (sau khi sửa hồ sơ) mà không đụng tới token.
      updateUser: (user) => set((state) => ({ user: { ...state.user, ...user } })),
      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
        }),
    }),
    {
      name: 'coffee-auth-storage',
    }
  )
)
