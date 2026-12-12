import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ApiError, deleteChat, getAccount, getChat, getChats, getSocketTicket, logoutAccount, stopChat } from '@/api/http'
import { openChatSocket, parseChatEvent, remoteChatSocket } from '@/api/chatSocket'
import type { Account, ChatMessage, ChatRequest, ChatSummary } from '@/types/chat'
import { guestHistory } from '@/utils/guestHistory'

export function useChat(account: Account | null, onLogout: () => void, onChatMissing: (id: string) => void) {
  const [profile, setProfile] = useState(account)
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [chatId, setChatId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [loadingChat, setLoadingChat] = useState(false)
  const [chatUnavailable, setChatUnavailable] = useState(false)
  const [error, setError] = useState('')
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

  function disconnect() {
    const active = socket.current
    socket.current = null
    generatingId.current = null
    stopOnAccept.current = false
    active?.close()
    setStreaming(false)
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
    if (!account) disconnect()
    else if (generatingId.current) void requestStop(generatingId.current)
    else if (socket.current) stopOnAccept.current = true
  }

  function connect(payload: ChatRequest, onAccepted?: (id: string | null) => void) {
    const active = openChatSocket()
    const version = navigation.current
    socket.current = active
    generatingId.current = 'watch_chat_id' in payload ? payload.watch_chat_id : null
    let reply = ''
    setPending('')
    setStreaming(true)

    function finish(message?: string) {
      if (socket.current !== active) return
      const id = generatingId.current
      disconnect()
      if (message) setError(message)
      if (reply.trim() && (id || !message)) {
        setMessages(previous => [...previous, { role: 'assistant', content: reply }])
      }
      if (id) void loadView(id, version, false)
      void refresh()
    }

    const timer = window.setTimeout(() => finish('연결 시간이 초과됐어요.'), 10000)
    active.onopen = async () => {
      try {
        const auth = account && remoteChatSocket ? await getSocketTicket() : null
        if (socket.current !== active) return
        active.send(JSON.stringify(auth ? { ...payload, socket_ticket: auth.ticket } : payload))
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
      if (event.type === 'chat') {
        generatingId.current = event.id
        currentChat.current = event.id
        setChatId(event.id)
        onAccepted?.(event.id)
        if (event.id && stopOnAccept.current) void requestStop(event.id)
        void refresh()
      } else if (event.type === 'delta') {
        reply += event.text
        setPending(reply)
      } else if (event.type === 'done') {
        finish()
      } else {
        finish(event.message)
      }
    }
    active.onerror = () => finish('채팅 서버에 연결할 수 없어요.')
    active.onclose = () => {
      window.clearTimeout(timer)
      finish('응답 도중 연결이 끊겼어요.')
    }
  }

  function send(text: string, modelId: string, onAccepted: (id: string | null) => void) {
    const content = text.trim()
    if (!content || socket.current || loadingChat || chatUnavailable || hasBackgroundJob) return
    setError('')
    const payload: ChatRequest = account
      ? { chat_id: chatId, content, model_id: modelId }
      : { content, history: guestHistory(messages), model_id: modelId }
    connect(payload, id => {
      setMessages(previous => [...previous, { role: 'user', content }])
      onAccepted(id)
    })
  }

  return {
    profile, chats, chatId, messages, pending, streaming, loadingChat, chatUnavailable, hasBackgroundJob,
    error, openChat, syncRoute, removeChat, logout, send, stop,
  }
}
