export type ChatMessage = { role: 'user' | 'assistant'; content: string }

export type ChatModel = { id: string; name: string; description?: string }
export type ChatModelCatalog = { default_model_id: string; models: ChatModel[] }

export type Account = {
  username: string
  role: 'admin' | 'user'
  daily_limit: number | null
  used: number | null
  max_output_tokens: number | null
}

export type ChatSummary = { id: string; title: string; updated: number; generating: boolean }
export type SavedChat = Pick<ChatSummary, 'id' | 'title' | 'generating'> & { messages: ChatMessage[] }

export type ChatRequest =
  | { chat_id: string | null; content: string; model_id: string }
  | { content: string; history: ChatMessage[]; model_id: string }
  | { watch_chat_id: string }

export type ChatEvent =
  | { type: 'chat'; id: string | null }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string }
