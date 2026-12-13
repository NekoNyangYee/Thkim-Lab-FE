import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { matchPath, useLocation, useMatch, useNavigate } from 'react-router'
import ChatComposer from '@/components/ChatComposer'
import ChatSidebar from '@/components/ChatSidebar'
import { ChatSuggestions, ChatWelcome } from '@/components/ChatWelcome'
import Conversation from '@/components/Conversation'
import type { MessageDialogData } from '@/components/MessageDialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { pickWelcomePrompt } from '@/constants/welcomePrompts'
import { useChat } from '@/hooks/useChat'
import { useChatModels } from '@/hooks/useChatModels'
import { cn } from '@/lib/utils'
import type { Account } from '@/types/chat'
import { chatPath, parseChatId } from '@/utils/chatPath'

type Props = {
  account: Account | null
  checkingSession: boolean
  onLogin: () => void
  onLogout: () => void
  onShowModal: (data: MessageDialogData) => void
}

export default function ChatWorkspace({ account, checkingSession, onLogin, onLogout, onShowModal }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  const match = useMatch('/chat/:chatId')
  const routedChatId = parseChatId(match?.params.chatId)
  const chat = useChat(account, onLogout, id => {
    const currentRoute = matchPath('/chat/:chatId', window.location.pathname)
    if (id === parseChatId(currentRoute?.params.chatId)) void navigate('/', { replace: true })
  })
  const unknownRoute = location.pathname !== '/' && !routedChatId
  const needsLogin = Boolean(routedChatId && !account && !checkingSession)
  const waitingForRoute = Boolean(routedChatId && (checkingSession || (account && routedChatId !== chat.chatId)))
  const unavailable = unknownRoute || needsLogin || waitingForRoute
  const [draft, setDraft] = useState('')
  const [welcomePrompt, setWelcomePrompt] = useState(() => pickWelcomePrompt())
  const input = useRef<HTMLTextAreaElement>(null)
  const showWelcome = location.pathname === '/' && !unavailable && !chat.loadingChat && !chat.streaming && !chat.messages.length
  const catalog = useChatModels()
  const disabled = checkingSession || chat.loadingChat || chat.chatUnavailable || chat.hasBackgroundJob || unavailable || !catalog.selected
  const savedTitle = chat.chats.find(item => item.id === routedChatId)?.title
  const firstPrompt = waitingForRoute ? undefined : chat.messages.find(message => message.role === 'user')?.content
  const chatTitle = savedTitle || firstPrompt?.trim().replace(/\s+/g, ' ').slice(0, 56) || (routedChatId ? '대화' : '새 채팅')

  const synchronizeChat = useEffectEvent((id: string | null) => {
    setDraft('')
    chat.syncRoute(id)
  })

  useEffect(() => {
    if (account) synchronizeChat(routedChatId)
  }, [account, routedChatId])

  function newChat() {
    setDraft('')
    setWelcomePrompt(previous => pickWelcomePrompt(previous))
    void chat.openChat(null)
    if (location.pathname !== '/') void navigate('/')
    window.scrollTo({ top: 0, behavior: 'auto' })
    input.current?.focus()
  }

  function send(content: string) {
    if (disabled || !catalog.selected) return
    chat.send(content, catalog.selected.id, id => {
      setDraft('')
      if (id && id !== routedChatId) void navigate(chatPath(id))
    })
  }

  async function removeChat(id: string) {
    await chat.removeChat(id)
    if (id === routedChatId) newChat()
  }

  return (
    <SidebarProvider className="min-h-dvh">
      <ChatSidebar account={chat.profile} chats={chat.chats} chatId={chat.chatId}
        onNewChat={newChat} onDeleteChat={removeChat} onLogin={onLogin} onLogout={chat.logout} onShowModal={onShowModal} />
      <SidebarInset className="isolate min-h-dvh min-w-0">
        <div className="chat-welcome-glow" data-visible={showWelcome} aria-hidden="true" />
        <header className="chat-header sticky top-0 z-30 flex min-w-0 shrink-0 items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger aria-label="사이드바 전환" className="chat-header-control shrink-0 rounded-lg" />
            <h2 className="truncate text-sm font-semibold" title={chatTitle}>{chatTitle}</h2>
          </div>
          {!account && <Button className="chat-header-control chat-login-control rounded-lg text-primary hover:text-primary" variant="ghost" size="sm"
            onClick={onLogin} disabled={checkingSession}>로그인</Button>}
        </header>
        <div className={cn('@container relative z-10 flex min-w-0 flex-1 flex-col px-3 sm:px-6', showWelcome && 'justify-center py-10')}>
          <div className={cn('chat-layout', !showWelcome && 'flex-1')}>
            {showWelcome ? <ChatWelcome prompt={welcomePrompt} /> : unavailable ? (
              <section className="py-4">
                <Alert>
                  <AlertDescription>
                    {unknownRoute ? '대화 주소를 확인해 주세요.' : needsLogin ? '저장된 대화를 보려면 로그인해 주세요.' : '대화 기록을 확인하고 있어요.'}
                  </AlertDescription>
                </Alert>
              </section>
            ) : (
              <Conversation chatId={chat.chatId} messages={chat.messages} pending={chat.pending} streaming={chat.streaming}
                error={chat.error} />
            )}
            <footer data-testid="chat-composer" className={cn('col-start-1 row-start-2 min-w-0',
              !showWelcome && 'chat-composer-dock sticky bottom-0 z-20 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]')}>
              {chat.hasBackgroundJob && <p role="status" className="mb-2 text-center text-xs text-muted-foreground">
                다른 대화에서 답변을 생성하고 있어요.
              </p>}
              {showWelcome && chat.error && <Alert className="mx-auto mb-2 max-w-[42rem]" variant="destructive">
                <AlertDescription>{chat.error}</AlertDescription>
              </Alert>}
              {catalog.failed && <div className="mb-1 flex justify-center gap-2 text-xs text-muted-foreground">
                <span className="self-center">모델 목록을 불러오지 못했어요.</span>
                <Button size="sm" variant="link" onClick={catalog.retry}>다시 시도</Button>
              </div>}
              <ChatComposer inputRef={input} draft={draft} setDraft={setDraft} disabled={disabled} streaming={chat.streaming}
                models={catalog.models} selectedModel={catalog.selected} loadingModels={catalog.loading}
                onSelectModel={catalog.selectModel} onSend={send} onStop={chat.stop} />
              {showWelcome && <ChatSuggestions onSend={send} disabled={disabled} />}
              {showWelcome && !account && <p className="mt-3 text-center text-xs text-muted-foreground">
                로그인하면 대화를 저장할 수 있어요.
              </p>}
            </footer>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
