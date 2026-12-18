import { useEffect, useState } from 'react'
import { getChatModels } from '@/api/http'
import type { ChatModel } from '@/types/chat'

const MODEL_STORAGE_KEY = 'neko-chat-model'

function readSavedModel() {
  try {
    return localStorage.getItem(MODEL_STORAGE_KEY) ?? undefined
  } catch {
    return undefined
  }
}

export function useChatModels() {
  const [allowGuests, setAllowGuests] = useState(false)
  const [guestHourlyLimit, setGuestHourlyLimit] = useState<number | null>(null)
  const [models, setModels] = useState<ChatModel[]>([])
  const [selectedId, setSelectedId] = useState<string | undefined>(readSavedModel)
  const [defaultModelId, setDefaultModelId] = useState<string>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getChatModels(controller.signal).then(catalog => {
      if (controller.signal.aborted) return
      setModels(catalog.models)
      setAllowGuests(catalog.allow_guests === true)
      setGuestHourlyLimit(catalog.guest_hourly_limit ?? null)
      setDefaultModelId(catalog.default_model_id)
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

  function selectModel(id: string) {
    setSelectedId(id)
    try {
      localStorage.setItem(MODEL_STORAGE_KEY, id)
    } catch {
      // The current selection remains usable when storage is disabled.
    }
  }

  const selected = models.find(model => model.id === selectedId)
    ?? models.find(model => model.id === defaultModelId)
    ?? models[0]
  return { models, allowGuests, guestHourlyLimit, selected, selectModel, loading: !models.length && !failed, failed, retry }
}
