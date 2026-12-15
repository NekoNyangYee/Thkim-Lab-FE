export type ChatMessage = { role: 'user' | 'assistant'; content: string; truncated?: boolean }

export type ChatModel = { id: string; name: string; description?: string }
export type ChatModelCatalog = { default_model_id: string; allow_guests?: boolean; guest_hourly_limit?: number | null; models: ChatModel[] }

export type ChatMode = 'GENERAL' | 'DOCUMENT' | 'EDIT' | 'JSON' | 'TABLE' | 'SHORT' | 'CODE' | 'DESIGN' | 'USAGE'

export type Account = {
  username: string
  role: 'admin' | 'user'
  daily_limit: number | null
  used: number | null
  max_output_tokens: number | null
  default_model_output_cap?: number
  remaining_requests?: number | null
  reset_at?: string | null
}

export type AdminAccount = Account & {
  id: number
  enabled: boolean
  daily_request_limit: number | null
  output_token_limit: number | null
  created_at: number | null
  last_login_at: number | null
  active_sessions: number
  saved_chats: number
}

export type AdminAccountOverview = { day: string; accounts: AdminAccount[]; total: number }
export type IssuedAccount = { username: string; role: 'user'; password: string }
export type AdminLimits = {
  user: { daily_limit: number; max_output_tokens: number; timezone: string }
  guest: { hourly_limit: number; global_hourly_limit: number; max_output_tokens: number }
}
export type AdminAccountUpdate = Partial<Pick<AdminAccount, 'enabled' | 'daily_request_limit' | 'output_token_limit'>>

export type ChatSummary = { id: string; title: string; updated: number; generating: boolean }
export type SavedChat = Pick<ChatSummary, 'id' | 'title' | 'generating'> & { messages: ChatMessage[] }

export type SendChatRequest = {
  chat_id?: string | null
  content: string
  model_id: string
  mode?: ChatMode
  history?: ChatMessage[]
  request_id: string
  regenerate?: boolean
}

export type ChatRequest = SendChatRequest | { watch_chat_id: string }

export type ChatEvent =
  | { type: 'chat'; id: string | null; replayed?: boolean; guestRetryAfter?: number }
  | { type: 'queued'; position: number }
  | { type: 'generating' }
  | { type: 'delta'; text: string }
  | { type: 'done'; truncated?: boolean }
  | { type: 'error'; message: string; guestRetryAfter?: number }
