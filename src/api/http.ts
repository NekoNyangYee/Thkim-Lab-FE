import type { Account, ChatModelCatalog, ChatSummary, SavedChat } from '@/types/chat'

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api' + path, { cache: 'no-store', ...options })
  const data = await response.json()
  if (!response.ok) {
    const message = typeof data.detail === 'string' ? data.detail : '요청을 처리하지 못했어요.'
    throw new ApiError(message, response.status)
  }
  return data
}

export const getAccount = () => request<Account>('/me')
export const getChatModels = (signal: AbortSignal) => request<ChatModelCatalog>('/models', { signal })
export const getChats = () => request<ChatSummary[]>('/chats')
export const getChat = (id: string) => request<SavedChat>('/chats/' + encodeURIComponent(id))
export const deleteChat = (id: string) => request<{ ok: boolean }>('/chats/' + encodeURIComponent(id), { method: 'DELETE' })
export const stopChat = (id: string) => request<{ ok: boolean }>('/chats/' + encodeURIComponent(id) + '/stop', { method: 'POST' })
export const logoutAccount = () => request<{ ok: boolean }>('/logout', { method: 'POST' })
export const getSocketTicket = () => request<{ ticket: string }>('/socket-ticket', { method: 'POST' })

export function loginAccount(form: HTMLFormElement) {
  const { username, password } = Object.fromEntries(new FormData(form))
  return request<{ ok: boolean }>('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
}
