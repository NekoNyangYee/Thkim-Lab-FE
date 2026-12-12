import type { ChatEvent } from '@/types/chat'

const backend = import.meta.env.MODE === 'vercel'
  ? import.meta.env.VITE_API_URL || 'https://thkim.tail969319.ts.net'
  : window.location.origin

export const remoteChatSocket = new URL(backend).origin !== window.location.origin

export function openChatSocket() {
  const url = new URL('/api/chat', backend)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return new WebSocket(url)
}

export function parseChatEvent(raw: string): ChatEvent | null {
  try {
    const event: unknown = JSON.parse(raw)
    if (!event || typeof event !== 'object' || !('type' in event)) return null
    if (event.type === 'chat' && 'id' in event && (typeof event.id === 'string' || event.id === null)) {
      return { type: 'chat', id: event.id }
    }
    if (event.type === 'delta' && 'text' in event && typeof event.text === 'string') {
      return { type: 'delta', text: event.text }
    }
    if (event.type === 'error' && 'message' in event && typeof event.message === 'string') {
      return { type: 'error', message: event.message }
    }
    return event.type === 'done' ? { type: 'done' } : null
  } catch {
    return null
  }
}
