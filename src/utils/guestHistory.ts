import type { ChatMessage } from '@/types/chat'

export function guestHistory(messages: ChatMessage[]) {
  const history: ChatMessage[] = []
  let budget = 6500
  for (const message of messages.slice(-16).reverse()) {
    budget -= message.content.length
    if (budget < 0 || message.content.length > 8000) break
    history.unshift(message)
  }
  return history
}
