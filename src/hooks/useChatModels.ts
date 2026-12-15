import { useEffect, useState } from 'react'
import { getChatModels } from '@/api/http'
import type { ChatModel } from '@/types/chat'

export function useChatModels() {
  const [allowGuests, setAllowGuests] = useState(false)
  const [guestHourlyLimit, setGuestHourlyLimit] = useState<number | null>(null)
  const [models, setModels] = useState<ChatModel[]>([])
  const [selectedId, selectModel] = useState<string>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getChatModels(controller.signal).then(catalog => {
      if (controller.signal.aborted) return
      setModels(catalog.models)
      setAllowGuests(catalog.allow_guests === true)
      setGuestHourlyLimit(catalog.guest_hourly_limit ?? null)
      selectModel(previous => catalog.models.some(model => model.id === previous) ? previous : catalog.default_model_id)
      setFailed(!catalog.models.length)
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setFailed(false)
    setAttempt(previous => previous + 1)
  }

  const selected = models.find(model => model.id === selectedId)
  return { models, allowGuests, guestHourlyLimit, selected, selectModel, loading: !models.length && !failed, failed, retry }
}
