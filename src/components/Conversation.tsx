import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { List, Sparkles } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Button } from '@/components/ui/button'
import { Message, MessageContent, MessageHeader } from '@/components/ui/message'
import ReplyMarkdown from '@/components/ReplyMarkdown'
import ReplyLoading from '@/components/ReplyLoading'
import type { ChatMessage } from '@/types/chat'

type Props = {
  viewport: RefObject<HTMLElement | null>
  messages: ChatMessage[]
  pending: string
  streaming: boolean
  queuePosition: number | null
  error: string
  onLatestVisibilityChange: (visible: boolean) => void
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

export default function Conversation({ viewport, messages, pending, streaming, error, queuePosition, onLatestVisibilityChange }: Props) {
  const { pathname, search, hash } = useLocation()
  const content = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const touchY = useRef<number | null>(null)
  const lastJump = useRef('')
  const links = messages.flatMap((message, index) => message.role === 'user'
    ? [{ id: turnId(index), text: message.content.replace(/\s+/g, ' ').trim() }]
    : [])
  const turns: ChatMessage[] = streaming && queuePosition === null ? [...messages, { role: 'assistant', content: pending }] : messages

  useEffect(() => {
    const scroller = viewport.current
    const messages = content.current
    if (!scroller || !messages) return

    const observer = new ResizeObserver(() => {
      if (following.current) scroller.scrollTop = scroller.scrollHeight
      onLatestVisibilityChange(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 48)
    })
    const onScroll = () => {
      const remaining = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop
      following.current = remaining <= 2
      onLatestVisibilityChange(remaining > 48)
    }
    const onWheel = (event: WheelEvent) => { if (event.deltaY < 0) following.current = false }
    const onTouchStart = (event: TouchEvent) => { touchY.current = event.touches[0]?.clientY ?? null }
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY
      if (y !== undefined && touchY.current !== null && y > touchY.current + 4) following.current = false
      touchY.current = y ?? null
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    scroller.addEventListener('wheel', onWheel, { passive: true })
    scroller.addEventListener('touchstart', onTouchStart, { passive: true })
    scroller.addEventListener('touchmove', onTouchMove, { passive: true })
    observer.observe(scroller)
    observer.observe(messages)
    return () => {
      observer.disconnect()
      scroller.removeEventListener('scroll', onScroll)
      scroller.removeEventListener('wheel', onWheel)
      scroller.removeEventListener('touchstart', onTouchStart)
      scroller.removeEventListener('touchmove', onTouchMove)
    }
  }, [viewport, onLatestVisibilityChange])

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
    scroller.scrollTop += target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - (scroller.querySelector('header')?.offsetHeight ?? 0) - 12
  }

  return (
    <div className="relative min-w-0 flex-1">
      <section className="min-w-0">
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
              className="chat-anchor-rail col-start-2 row-start-1 mt-4 hidden min-w-0 self-start rounded-xl border bg-card p-4 @[48rem]:flex">
              <h2 id="message-links-title" className="flex items-center gap-1 pb-2 text-xs font-semibold text-muted-foreground">
                <List className="size-3.5" aria-hidden="true" /> 내 메시지
              </h2>
              <ol className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-y-contain p-0.5">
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
    </div>
  )
}
