const BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`)
  return res.json() as Promise<T>
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  // multipart/form-data: sin encabezado Content-Type para que el navegador
  // genere el boundary automáticamente
  upload: async <T>(path: string, body: FormData): Promise<T> => {
    const res = await fetch(`${BASE}${path}`, { method: 'POST', body })
    if (!res.ok) throw new Error(`API ${res.status}: ${path}`)
    return res.json() as Promise<T>
  },
}

export interface Expense {
  id: number
  detail: string
  category: string
  paid_by: string
  amount: number
  status: string
  date: string
}

export interface InventoryItem {
  id: number
  name: string
  quantity: string
  consumption: string
  next_purchase: string
  stock_pct: number
  status: string
}

export interface Member {
  id: number
  name: string
  email: string
  role: string
  status: string
  balance: number
}

export interface Household {
  id: number
  name: string
  invite_code: string
  budget_limit: number
  currency: string
  push_notifications?: number
  whatsapp_notifications?: number
  wa_token?: string
  wa_phone_id?: string
  wa_recipient?: string
}

export interface DocumentFolder {
  id: number
  name: string
  category: string
  files: number
  size: string
}

export interface Summary {
  totalMonth: number
  pendingDebts: number
  lowStock: number
  notifications: number
}

export function getCurrentUser(): Member {
  const stored = localStorage.getItem('currentUser')
  if (stored) {
    try {
      return JSON.parse(stored)
    } catch {
      // ignore
    }
  }
  return { id: 1, name: 'Esteban Larrea', email: 'esteban@roomsync.com', role: 'ADMIN', status: 'Pagado', balance: 0 }
}
