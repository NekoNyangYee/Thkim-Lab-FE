import { useEffect, useRef, useState } from 'react'

const BATCH_MS = 32
const RECENT_BATCHES = 10

export type TextBatch = { start: number; end: number; shownAt: number }

export function useStreamingText(text: string, streaming: boolean) {
  const latest = useRef(text)
  const shown = useRef(text)
  const [draft, setDraft] = useState<{ text: string; batches: TextBatch[] }>(() => ({
    text,
    batches: text ? [{ start: 0, end: text.length, shownAt: performance.now() }] : [],
  }))

  useEffect(() => { latest.current = text }, [text])

  useEffect(() => {
    if (!streaming) return
    const timer = window.setInterval(() => {
      const next = latest.current
      const previous = shown.current
      if (next === previous) return

      shown.current = next
      const append = next.startsWith(previous)
      const batch = { start: append ? previous.length : 0, end: next.length, shownAt: performance.now() }
      setDraft(current => ({
        text: next,
        batches: append ? [...current.batches.slice(1 - RECENT_BATCHES), batch] : [batch],
      }))
    }, BATCH_MS)

    return () => window.clearInterval(timer)
  }, [streaming])

  return streaming ? draft : { text, batches: [] }
}
