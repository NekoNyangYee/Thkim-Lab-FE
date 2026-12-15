import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, List, Sparkles } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Button } from '@/components/ui/button'
import { Message, MessageContent, MessageHeader } from '@/components/ui/message'
import ReplyMarkdown from '@/components/ReplyMarkdown'
import ReplyLoading from '@/components/ReplyLoading'
import type { ChatMessage } from '@/types/chat'

type Props = {
  messages: ChatMessage[]
  pending: string
  streaming: boolean
  queuePosition: number | null
  error: string
}

function ChatTurn({ message, streaming = false }: { message: ChatMessage; streaming?: boolean }) {
  const user = message.role === 'user'
  return (
    <article data-role={message.role}>
      <Message align={user ? 'end' : 'start'}>
        <MessageContent>
          <MessageHeader className="gap-1.5">
            {!user && <Sparkles className="size-3 text-primary" aria-hidden="true" />}
            {user ? '나' : '답변'}
          </MessageHeader>
          {user ? (
            <Bubble align="end" variant="muted" className="max-w-[92%]">
              <BubbleContent className="whitespace-pre-wrap [overflow-wrap:anywhere]">{message.content}</BubbleContent>
            </Bubble>
          ) : (
            <Bubble variant="ghost" className="w-full">
              <BubbleContent className="w-full">
                {streaming && !message.content.trim() ? <ReplyLoading /> :
                  <ReplyMarkdown text={message.content} streaming={streaming} />}
                {message.truncated && <p className="mt-3 text-xs text-muted-foreground">
                  응답 길이 한도에 도달했어요.
                </p>}
              </BubbleContent>
            </Bubble>
          )}
        </MessageContent>
      </Message>
    </article>
  )
}

function turnId(index: number) {
  return 'message-' + (index + 1)
}

export default function Conversation({ messages, pending, streaming, error, queuePosition }: Props) {
  const { pathname, search, hash } = useLocation()
  const viewport = useRef<HTMLElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const touchY = useRef<number | null>(null)
  const lastJump = useRef('')
  const [showLatest, setShowLatest] = useState(false)
  const links = messages.flatMap((message, index) => message.role === 'user'
    ? [{ id: turnId(index), text: message.content.replace(/\s+/g, ' ').trim() }]
    : [])
  const turns: ChatMessage[] = streaming && queuePosition === null ? [...messages, { role: 'assistant', content: pending }] : messages

  useLayoutEffect(() => {
    const scroller = viewport.current
    const messages = content.current
    if (!scroller || !messages) return

    const observer = new ResizeObserver(() => {
      if (following.current) scroller.scrollTop = scroller.scrollHeight
      setShowLatest(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 48)
    })
    observer.observe(scroller)
    observer.observe(messages)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!hash) lastJump.current = ''
    else if (hash !== lastJump.current) jump(hash.slice(1))
  }, [hash, messages])

  function jump(id: string) {
    const scroller = viewport.current
    const target = document.getElementById(id)
    if (!scroller || !target || !scroller.contains(target)) return
    following.current = false
    lastJump.current = '#' + id
    scroller.scrollTop += target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 12
  }

  return (
    <div className="relative min-h-0 min-w-0 flex-1">
      <section ref={viewport} tabIndex={0} aria-label="채팅 대화"
        className="h-full overflow-y-auto overscroll-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset"
        onScroll={({ currentTarget }) => {
          const remaining = currentTarget.scrollHeight - currentTarget.clientHeight - currentTarget.scrollTop
          following.current = remaining <= 2
          setShowLatest(remaining > 48)
        }}
        onWheel={event => { if (event.deltaY < 0) following.current = false }}
        onTouchStart={event => { touchY.current = event.touches[0]?.clientY ?? null }}
        onTouchMove={event => {
          const y = event.touches[0]?.clientY
          if (y === undefined || touchY.current === null || Math.abs(y - touchY.current) < 4) return
          if (y > touchY.current) following.current = false
          touchY.current = y
        }}>
        <div ref={content} data-message-links={links.length > 0 || undefined} className="chat-layout px-3 sm:px-6">
          <div className="col-start-1 row-start-1 flex min-w-0 flex-col gap-6 pt-4 pb-3">
            {turns.map((message, index) => (
              <div key={index} id={message.role === 'user' ? turnId(index) : undefined} className="min-w-0">
                <ChatTurn message={message} streaming={streaming && index === messages.length} />
              </div>
            ))}
            {queuePosition !== null && <p role="status" className="text-sm text-muted-foreground">
              응답 대기 중 · 대기열 {queuePosition}번째
            </p>}
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          </div>
          {links.length > 0 && (
            <nav aria-labelledby="message-links-title" data-chat-anchors
              className="sticky top-4 col-start-2 row-start-1 mt-4 hidden min-w-0 self-start rounded-xl border bg-card p-4 @[48rem]:block">
              <h2 id="message-links-title" className="flex items-center gap-1 pb-2 text-xs font-semibold text-muted-foreground">
                <List className="size-3.5" aria-hidden="true" /> 내 메시지
              </h2>
              <ol className="flex max-h-[45dvh] flex-col gap-1 overflow-y-auto overscroll-y-contain p-0.5">
                {links.map(({ id, text }) => (
                  <li key={id}>
                    <Button asChild variant="ghost" size="sm"
                      className="h-auto min-h-8 w-full justify-start whitespace-normal text-left font-normal aria-[current=location]:bg-accent aria-[current=location]:text-primary">
                      <Link to={{ pathname, search, hash: '#' + id }} replace preventScrollReset
                        aria-current={hash === '#' + id ? 'location' : undefined} title={text}
                        onClick={event => {
                          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) jump(id)
                        }}>
                        <span className="line-clamp-2 [overflow-wrap:anywhere]">{text}</span>
                      </Link>
                    </Button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      </section>
      {showLatest && (
        <div data-message-links={links.length > 0 || undefined}
          className="chat-layout pointer-events-none absolute inset-x-0 bottom-2 z-10 px-3 sm:px-6">
          <Button type="button" variant="outline" size="icon"
            className="pointer-events-auto col-start-1 justify-self-end rounded-full bg-card shadow-md dark:bg-card"
            aria-label="최신 메시지로 이동" onClick={() => {
              const scroller = viewport.current
              if (!scroller) return
              following.current = true
              scroller.scrollTop = scroller.scrollHeight
              setShowLatest(false)
            }}><ArrowDown /></Button>
        </div>
      )}
    </div>
  )
}
