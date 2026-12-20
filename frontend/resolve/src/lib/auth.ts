import { API_BASE_URL } from './tickets'

export interface AdminProfile {
  id: string
  email: string
  role: 'admin'
  createdAt: string
  updatedAt: string
}

interface AuthResponse {
  success: boolean
  message: string
  admin?: AdminProfile
}

export const ADMIN_EMAIL_DOMAIN = (
  (import.meta.env.VITE_ADMIN_EMAIL_DOMAIN as string | undefined) ?? '@company.xyz'
)
  .trim()
  .toLowerCase()

export function isAllowedAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase()
  return (
    normalized.endsWith(ADMIN_EMAIL_DOMAIN) &&
    normalized.length > ADMIN_EMAIL_DOMAIN.length
  )
}

export async function refreshAdminSession(): Promise<AdminProfile | null> {
  const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
  if (!res.ok) return null
  const data = (await res.json().catch(() => null)) as AuthResponse | null
  return data?.success && data.admin ? data.admin : null
}

export async function verifyAdminSession(): Promise<AdminProfile | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: 'GET',
      credentials: 'include',
    })
    if (res.ok) {
      const data = (await res.json().catch(() => null)) as AuthResponse | null
      return data?.success && data.admin ? data.admin : null
    }
    if (res.status === 401) {
      return await refreshAdminSession()
    }
    return null
  } catch {
    return null
  }
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ ok: true; admin: AdminProfile } | { ok: false; message: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    })
    const data = (await res.json().catch(() => null)) as AuthResponse | null
    if (!res.ok || !data?.success || !data.admin) {
      return {
        ok: false,
        message: data?.message ?? 'Invalid email or password',
      }
    }
    return { ok: true, admin: data.admin }
  } catch {
    return {
      ok: false,
      message: 'Could not reach the server. Check your connection and try again.',
    }
  }
}

export async function logoutAdmin(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })
  } catch {
    // Redirecting to /login still clears local UI state if network fails.
  }
}
