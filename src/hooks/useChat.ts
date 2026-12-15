import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ApiError, deleteChat, getAccount, getChat, getChats, getSocketTicket, logoutAccount, stopChat } from '@/api/http'
import { openChatSocket, parseChatEvent, remoteChatSocket } from '@/api/chatSocket'
import type { Account, ChatMessage, ChatMode, ChatRequest, ChatSummary, SendChatRequest } from '@/types/chat'
import { guestHistory } from '@/utils/guestHistory'

export function useChat(account: Account | null, onLogout: () => void, onChatMissing: (id: string) => void) {
  const [profile, setProfile] = useState(account)
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [chatId, setChatId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [loadingChat, setLoadingChat] = useState(false)
  const [chatUnavailable, setChatUnavailable] = useState(false)
  const [error, setError] = useState('')
  const [queuePosition, setQueuePosition] = useState<number | null>(null)
  const [canRetry, setCanRetry] = useState(false)
  const [guestLimitUntil, setGuestLimitUntil] = useState(0)
  const guestLimitReached = !account && guestLimitUntil > Date.now()
  const retryRequest = useRef<{ payload: SendChatRequest; onAccepted: (id: string | null) => void } | null>(null)
  const socket = useRef<WebSocket | null>(null)
  const generatingId = useRef<string | null>(null)
  const stopOnAccept = useRef(false)
  const currentChat = useRef<string | null>(null)
  const navigation = useRef(0)
  const refreshVersion = useRef(0)
  const mounted = useRef(false)

  function handleError(err: unknown) {
    if (!mounted.current) return
    if (err instanceof ApiError && err.status === 401) onLogout()
    else setError(err instanceof ApiError ? err.message : '서버에 연결할 수 없어요.')
  }

  async function refresh() {
    if (!account) return
    const version = ++refreshVersion.current
    try {
      const [list, nextProfile] = await Promise.all([getChats(), getAccount()])
      if (!mounted.current || version !== refreshVersion.current) return
      setChats(list)
      setProfile(nextProfile)
    } catch (err) {
      if (version === refreshVersion.current) handleError(err)
    }
  }

  useEffect(() => {
    mounted.current = true
    void refresh()
    return () => {
      mounted.current = false
      navigation.current++
      const active = socket.current
      socket.current = null
      active?.close()
    }
  }, [])

  const hasBackgroundJob = chats.some(chat => chat.generating && chat.id !== chatId)
  const pollHistory = useEffectEvent(() => { void refresh() })

  useEffect(() => {
    if (!hasBackgroundJob) return
    const timer = window.setInterval(pollHistory, 2000)
    return () => window.clearInterval(timer)
  }, [hasBackgroundJob])

  useEffect(() => {
    if (!guestLimitUntil) return
    const timer = window.setTimeout(() => setGuestLimitUntil(0), Math.max(0, guestLimitUntil - Date.now()))
    return () => window.clearTimeout(timer)
  }, [guestLimitUntil])

  function disconnect() {
    const active = socket.current
    socket.current = null
    generatingId.current = null
    stopOnAccept.current = false
    active?.close()
    setStreaming(false)
    setRegenerating(false)
    setQueuePosition(null)
    setPending('')
  }

  async function loadView(id: string, version: number, follow: boolean) {
    setLoadingChat(true)
    try {
      const chat = await getChat(id)
      if (navigation.current !== version) return
      setChatId(chat.id)
      setMessages(chat.messages)
      if (follow && chat.generating) connect({ watch_chat_id: chat.id })
    } catch (err) {
      if (navigation.current === version) {
        setChatUnavailable(true)
        if (err instanceof ApiError && err.status === 404) onChatMissing(id)
        else handleError(err)
      }
    } finally {
      if (navigation.current === version) setLoadingChat(false)
    }
  }

  function openChat(id: string | null) {
    disconnect()
    const version = ++navigation.current
    currentChat.current = id
    setError('')
    retryRequest.current = null
    setCanRetry(false)
    setChatUnavailable(false)
    setChatId(id)
    setMessages([])
    void refresh()
    if (id) void loadView(id, version, true)
    else setLoadingChat(false)
  }

  function syncRoute(id: string | null) {
    if (id !== currentChat.current) openChat(id)
  }

  async function removeChat(id: string) {
    await deleteChat(id)
    setChats(list => list.filter(chat => chat.id !== id))
    void refresh()
  }

  async function logout() {
    try {
      await logoutAccount()
      disconnect()
      onLogout()
    } catch (err) {
      handleError(err)
    }
  }

  async function requestStop(id: string) {
    const version = navigation.current
    try {
      await stopChat(id)
    } catch (err) {
      if (navigation.current === version) handleError(err)
    }
  }

  function stop() {
    if (!account) {
      if (pending.trim()) setMessages(previous => [...previous, { role: 'assistant', content: pending }])
      disconnect()
    }
    else if (generatingId.current) void requestStop(generatingId.current)
    else if (socket.current) stopOnAccept.current = true
  }

  function connect(payload: ChatRequest, onAccepted?: (id: string | null) => void, optimistic = false) {
    const active = openChatSocket()
    const version = navigation.current
    socket.current = active
    generatingId.current = 'watch_chat_id' in payload ? payload.watch_chat_id : null
    let reply = ''
    let accepted = false
    setPending('')
    setStreaming(true)
    setRegenerating('regenerate' in payload && payload.regenerate === true)

    function finish(message?: string, transportFailure = false, truncated = false) {
      if (socket.current !== active) return
      const id = generatingId.current
      disconnect()
      if (message) setError(message)
      if (transportFailure && account && 'content' in payload && retryRequest.current) {
        setCanRetry(true)
      } else {
        retryRequest.current = null
        setCanRetry(false)
      }
      if (message && !accepted && optimistic && !transportFailure) {
        setMessages(previous => previous.slice(0, -1))
      }
      if (!id && reply.trim() && !message) {
        setMessages(previous => [...previous, { role: 'assistant', content: reply, truncated }])
      }
      if (id) void loadView(id, version, false)
      void refresh()
    }

    const timer = window.setTimeout(() => finish('연결 시간이 초과됐어요.', true), 10000)
    active.onopen = async () => {
      try {
        const auth = account && remoteChatSocket ? await getSocketTicket() : null
        if (socket.current !== active) return
        active.send(JSON.stringify({ ...payload, queue_events: true, ...(auth && { socket_ticket: auth.ticket }) }))
      } catch (err) {
        if (socket.current !== active) return
        finish(err instanceof ApiError ? err.message : '채팅 서버 인증에 실패했어요.')
        if (err instanceof ApiError && err.status === 401) onLogout()
      } finally {
        window.clearTimeout(timer)
      }
    }
    active.onmessage = ({ data }) => {
      if (socket.current !== active) return
      const event = typeof data === 'string' ? parseChatEvent(data) : null
      if (!event) return finish('채팅 서버에서 잘못된 응답을 받았어요.')
      if (!account && 'guestRetryAfter' in event && event.guestRetryAfter) {
        setGuestLimitUntil(Date.now() + event.guestRetryAfter * 1000)
      }
      if (event.type === 'chat') {
        accepted = true
        generatingId.current = event.id
        currentChat.current = event.id
        setChatId(event.id)
        onAccepted?.(event.id)
        if (event.id && stopOnAccept.current) void requestStop(event.id)
        void refresh()
      } else if (event.type === 'queued') {
        setQueuePosition(event.position)
      } else if (event.type === 'generating') {
        setQueuePosition(null)
      } else if (event.type === 'delta') {
        reply += event.text
        setPending(reply)
      } else if (event.type === 'done') {
        finish(undefined, false, event.truncated)
      } else {
        finish(event.message)
        if (!account && event.guestRetryAfter) setError('')
      }
    }
    active.onerror = () => finish('채팅 서버에 연결할 수 없어요.', true)
    active.onclose = () => {
      window.clearTimeout(timer)
      finish('응답 도중 연결이 끊겼어요.', true)
    }
  }

  function send(text: string, modelId: string, mode: ChatMode | undefined,
    onAccepted: (id: string | null) => void, regenerate = false) {
    const content = text.trim()
    if (!content || socket.current || loadingChat || chatUnavailable || hasBackgroundJob || guestLimitReached) return
    setError('')
    setCanRetry(false)
    const payload: SendChatRequest = {
      content, model_id: modelId, mode, request_id: crypto.randomUUID(),
      ...(account ? { chat_id: chatId, regenerate } : { history: guestHistory(messages) }),
    }
    retryRequest.current = { payload, onAccepted }
    if (!regenerate) setMessages(previous => [...previous, { role: 'user', content }])
    connect(payload, onAccepted, !regenerate)
  }

  function retry() {
    if (socket.current || !retryRequest.current) return
    const { payload, onAccepted } = retryRequest.current
    setCanRetry(false)
    setError('')
    connect(payload, onAccepted)
  }

  return {
    profile, chats, chatId, messages, pending, streaming, regenerating, loadingChat, chatUnavailable, hasBackgroundJob,
    error, queuePosition, canRetry, guestLimitReached, openChat, syncRoute, removeChat, logout, send, stop, retry,
  }
}
