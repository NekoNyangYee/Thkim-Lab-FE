import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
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
  const [showLatest, setShowLatest] = useState(false)
  const [welcomePrompt, setWelcomePrompt] = useState(() => pickWelcomePrompt())
  const input = useRef<HTMLTextAreaElement>(null)
  const viewport = useRef<HTMLElement>(null)
  const header = useRef<HTMLElement>(null)
  const composer = useRef<HTMLDivElement>(null)
  const showWelcome = location.pathname === '/' && !unavailable && !chat.loadingChat && !chat.streaming && !chat.messages.length
  const catalog = useChatModels()
  const loginRequired = !account && !catalog.allowGuests
  const exhausted = chat.profile?.remaining_requests === 0
  const disabled = loginRequired || chat.guestLimitReached || checkingSession || chat.loadingChat || chat.chatUnavailable || chat.hasBackgroundJob || unavailable || !catalog.selected
  const visibleMessages = chat.regenerating && chat.messages.at(-1)?.role === 'assistant'
    ? chat.messages.slice(0, -1)
    : chat.messages
  const canContinue = chat.messages.at(-1)?.role === 'assistant'
  const hasMessageLinks = !unavailable && visibleMessages.some(message => message.role === 'user')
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

  useEffect(() => {
    const scroller = viewport.current
    const headerElement = header.current
    const composerElement = composer.current
    if (!scroller || !headerElement || !composerElement) return
    const measure = () => {
      scroller.style.setProperty('--chat-header-height', `${headerElement.offsetHeight}px`)
      scroller.style.setProperty('--chat-composer-height', `${composerElement.offsetHeight}px`)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(headerElement)
    observer.observe(composerElement)
    measure()
    return () => observer.disconnect()
  }, [])

  function newChat() {
    setDraft('')
    setWelcomePrompt(previous => pickWelcomePrompt(previous))
    void chat.openChat(null)
    if (location.pathname !== '/') void navigate('/')
    input.current?.focus({ preventScroll: true })
  }

  function send(content: string, regenerate = false) {
    if (disabled || !catalog.selected) return
    chat.send(content, catalog.selected.id, undefined, id => {
      setDraft('')
      if (id && id !== routedChatId) void navigate(chatPath(id))
    }, regenerate)
  }

  async function removeChat(id: string) {
    await chat.removeChat(id)
    if (id === routedChatId) newChat()
  }

  return (
    <SidebarProvider className="h-dvh min-h-0 overflow-hidden">
      <ChatSidebar account={chat.profile} chats={chat.chats} chatId={chat.chatId}
        onNewChat={newChat} onDeleteChat={removeChat} onLogin={onLogin} onLogout={chat.logout} onShowModal={onShowModal} />
      <SidebarInset ref={viewport} className="isolate min-h-0 min-w-0 overflow-y-auto overscroll-none">
        <div className="chat-welcome-glow" data-visible={showWelcome} aria-hidden="true" />
        <header ref={header} className="chat-header sticky top-0 z-30 flex min-w-0 shrink-0 items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger aria-label="사이드바 전환" size="icon" className="chat-header-control size-11 shrink-0 rounded-full md:size-9 [&>svg]:size-5" />
            <h2 className="truncate text-sm font-semibold" title={chatTitle}>{chatTitle}</h2>
          </div>
          {!account && <Button className="chat-header-control chat-login-control rounded-lg text-primary hover:text-primary" variant="ghost" size="sm"
            onClick={onLogin} disabled={checkingSession}>로그인</Button>}
        </header>
        <div className={cn('@container relative z-10 flex min-h-fit min-w-0 flex-1 flex-col',
          showWelcome && 'py-10')}>
          {showWelcome ? <div className="chat-layout mt-auto px-3 sm:px-6"><ChatWelcome prompt={welcomePrompt} /></div> : unavailable ? (
            <section className="chat-layout flex-1 px-3 py-4 sm:px-6">
              <Alert>
                <AlertDescription>
                  {unknownRoute ? '대화 주소를 확인해 주세요.' : needsLogin ? '저장된 대화를 보려면 로그인해 주세요.' : '대화 기록을 확인하고 있어요.'}
                </AlertDescription>
              </Alert>
            </section>
          ) : (
            <Conversation viewport={viewport} messages={visibleMessages} pending={chat.pending} streaming={chat.streaming}
              error={chat.error} queuePosition={chat.queuePosition} onLatestVisibilityChange={setShowLatest} />
          )}
          <div ref={composer} data-message-links={hasMessageLinks || undefined} className={cn('chat-layout shrink-0 px-3 sm:px-6', showWelcome ? 'mb-auto' : 'sticky bottom-0 z-20 bg-background')}>
            <footer data-testid="chat-composer" className={cn('relative col-start-1 min-w-0',
              !showWelcome && 'bg-background pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]')}>
              {!showWelcome && !unavailable && showLatest && (
                <Button type="button" variant="outline" size="icon"
                  className="absolute right-0 bottom-full mb-2 rounded-full bg-card shadow-md dark:bg-card"
                  aria-label="최신 메시지로 이동" onClick={() => {
                    const scroller = viewport.current
                    if (scroller) scroller.scrollTop = scroller.scrollHeight
                    setShowLatest(false)
                  }}><ArrowDown /></Button>
              )}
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
              {loginRequired && !checkingSession && <p className="mb-2 text-center text-xs text-muted-foreground">
                채팅하려면 로그인해 주세요.
              </p>}
              {chat.guestLimitReached && !chat.streaming && <Alert className="mb-2">
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                  <span role="status">체험 채팅을 모두 사용했어요. 로그인하면 계속 대화할 수 있어요.</span>
                  <Button type="button" size="sm" onClick={onLogin}>로그인하고 계속하기</Button>
                </AlertDescription>
              </Alert>}
              {exhausted && <p role="status" className="mb-2 text-center text-xs text-muted-foreground">
                오늘의 생성 한도를 모두 사용했어요. 계정 사용량은 확인할 수 있어요.
              </p>}
              {!chat.streaming && !unavailable && (chat.canRetry || canContinue || (account && chat.chatId && chat.messages.some(message => message.role === 'user'))) && (
                <div className="mb-2 flex justify-end gap-2">
                  {chat.canRetry && <Button size="sm" variant="outline" onClick={chat.retry}>연결 다시 시도</Button>}
                  {canContinue && <Button size="sm" variant="outline" disabled={disabled || exhausted}
                    onClick={() => send('이어서 설명해 줘.')}>이어서 받기</Button>}
                  {account && chat.chatId && <Button size="sm" variant="ghost" disabled={disabled || exhausted} onClick={() => {
                    const last = [...chat.messages].reverse().find(message => message.role === 'user')
                    if (last) send(last.content, true)
                  }}>응답 다시 생성</Button>}
                </div>
              )}
              <ChatComposer inputRef={input} draft={draft} setDraft={setDraft} disabled={disabled} streaming={chat.streaming}
                models={catalog.models} selectedModel={catalog.selected} loadingModels={catalog.loading}
                onSelectModel={catalog.selectModel} onSend={send} onStop={chat.stop} />
              {showWelcome && <ChatSuggestions onSend={send} disabled={disabled || exhausted} />}
              {showWelcome && !account && catalog.allowGuests && !chat.guestLimitReached && <p className="mt-3 text-center text-xs text-muted-foreground">
                {catalog.guestHourlyLimit
                  ? `로그인 없이 시간당 ${catalog.guestHourlyLimit}회 체험할 수 있어요.`
                  : '로그인하면 대화를 저장할 수 있어요.'}
              </p>}
            </footer>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
