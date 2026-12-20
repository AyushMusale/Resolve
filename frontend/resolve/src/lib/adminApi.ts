import { refreshAdminSession } from './auth'
import {
  API_BASE_URL,
  type EmployeeItem,
  type TicketItem,
  type TicketStatus,
} from './tickets'

interface ApiResultBase {
  success: boolean
  message: string
}

interface TicketsResponse extends ApiResultBase {
  tickets?: TicketItem[]
}

interface EmployeesResponse extends ApiResultBase {
  employees?: EmployeeItem[]
}

interface TicketResponse extends ApiResultBase {
  ticket?: TicketItem
}

interface CompletedReportResponse extends ApiResultBase {
  count?: number
  tickets?: TicketItem[]
}

export type AdminApiResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'unauthorized' }
  | { status: 'error'; message: string }

async function fetchWithRefresh(
  path: string,
  init?: RequestInit
): Promise<Response | null> {
  const options: RequestInit = {
    ...init,
    credentials: 'include',
  }
  let res = await fetch(`${API_BASE_URL}${path}`, options)
  if (res.status === 401) {
    const refreshed = await refreshAdminSession()
    if (!refreshed) return null
    res = await fetch(`${API_BASE_URL}${path}`, options)
  }
  return res
}

export async function fetchActiveTicketsApi(): Promise<
  AdminApiResult<TicketItem[]>
> {
  try {
    const res = await fetchWithRefresh('/tickets')
    if (!res || res.status === 401 || res.status === 403) {
      return { status: 'unauthorized' }
    }
    const data = (await res.json().catch(() => null)) as TicketsResponse | null
    if (!res.ok || !data?.success) {
      return {
        status: 'error',
        message: data?.message ?? 'Unable to load active tickets',
      }
    }
    return { status: 'ok', data: data.tickets ?? [] }
  } catch {
    return { status: 'error', message: 'Could not reach the help desk server' }
  }
}

export async function fetchEmployeesApi(): Promise<
  AdminApiResult<EmployeeItem[]>
> {
  try {
    const res = await fetchWithRefresh('/employees')
    if (!res || res.status === 401 || res.status === 403) {
      return { status: 'unauthorized' }
    }
    const data = (await res.json().catch(() => null)) as EmployeesResponse | null
    if (!res.ok || !data?.success) {
      return {
        status: 'error',
        message: data?.message ?? 'Unable to load employees',
      }
    }
    return { status: 'ok', data: data.employees ?? [] }
  } catch {
    return { status: 'error', message: 'Could not reach the help desk server' }
  }
}

export async function fetchCompletedReportApi(): Promise<
  AdminApiResult<{ count: number; tickets: TicketItem[] }>
> {
  try {
    const res = await fetchWithRefresh('/reports/completed')
    if (!res || res.status === 401 || res.status === 403) {
      return { status: 'unauthorized' }
    }
    const data = (await res.json().catch(() => null)) as CompletedReportResponse | null
    if (!res.ok || !data?.success) {
      return {
        status: 'error',
        message: data?.message ?? 'Unable to load completed tickets report',
      }
    }
    return {
      status: 'ok',
      data: {
        count: data.count ?? 0,
        tickets: data.tickets ?? [],
      },
    }
  } catch {
    return { status: 'error', message: 'Could not reach the help desk server' }
  }
}

export async function updateTicketApi(payload: {
  id: string
  assignedTo?: string | null
  status?: TicketStatus
}): Promise<AdminApiResult<TicketItem>> {
  try {
    const res = await fetchWithRefresh('/create-ticket', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res || res.status === 401) {
      return { status: 'unauthorized' }
    }
    const data = (await res.json().catch(() => null)) as TicketResponse | null
    if (!res.ok || !data?.success || !data.ticket) {
      return {
        status: 'error',
        message: data?.message ?? 'Could not update ticket',
      }
    }
    return { status: 'ok', data: data.ticket }
  } catch {
    return {
      status: 'error',
      message: 'Could not reach the server to save changes',
    }
  }
}

export function toLocalDateKey(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
