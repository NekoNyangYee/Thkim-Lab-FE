import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
  chatId: string | null
  messages: ChatMessage[]
  pending: string
  streaming: boolean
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

export default function Conversation({ chatId, messages, pending, streaming, error }: Props) {
  const { pathname, search, hash } = useLocation()
  const following = useRef(true)
  const lastJump = useRef('')
  const [showLatest, setShowLatest] = useState(false)
  const links = messages.flatMap((message, index) => message.role === 'user'
    ? [{ id: turnId(index), text: message.content.replace(/\s+/g, ' ').trim() }]
    : [])
  const turns: ChatMessage[] = streaming ? [...messages, { role: 'assistant', content: pending }] : messages

  useEffect(() => {
    function readScroll() {
      const remaining = document.documentElement.scrollHeight - window.innerHeight - window.scrollY
      following.current = remaining < 100
      setShowLatest(!following.current)
    }
    window.addEventListener('scroll', readScroll, { passive: true })
    window.addEventListener('resize', readScroll)
    return () => {
      window.removeEventListener('scroll', readScroll)
      window.removeEventListener('resize', readScroll)
    }
  }, [])

  useLayoutEffect(() => {
    following.current = true
    lastJump.current = ''
  }, [chatId])

  useLayoutEffect(() => {
    if (hash !== lastJump.current) {
      if (hash) {
        const target = document.getElementById(hash.slice(1))
        if (target) {
          lastJump.current = hash
          following.current = false
          target.scrollIntoView({ block: 'start', behavior: 'auto' })
          return
        }
      } else lastJump.current = ''
    }
    if (following.current) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'auto' })
  }, [hash, chatId, messages, pending, streaming])

  function jump(id: string) {
    const target = document.getElementById(id)
    if (!target) return
    following.current = false
    lastJump.current = '#' + id
    target.scrollIntoView({ block: 'start', behavior: 'auto' })
  }

  return (
    <section className="@container min-w-0 px-4 pb-3 sm:px-7" aria-label="채팅 대화">
      <div className={links.length > 0
        ? 'mx-auto grid max-w-[64rem] grid-cols-1 items-start gap-4 pt-4 @[53rem]:grid-cols-[minmax(0,1fr)_15rem] @[53rem]:gap-6 @[53rem]:pt-7'
        : 'mx-auto max-w-3xl pt-7'}>
        {links.length > 0 && (
          <nav aria-labelledby="message-links-title"
            className="sticky top-16 z-10 min-w-0 rounded-xl border bg-card p-2 shadow-sm @[53rem]:top-20 @[53rem]:col-start-2 @[53rem]:row-start-1 @[53rem]:p-3">
            <h2 id="message-links-title" className="flex items-center gap-2 px-2 pb-2 text-xs font-semibold text-muted-foreground">
              <List className="size-3.5" aria-hidden="true" /> 내 메시지
            </h2>
            <ol className="flex gap-1 overflow-x-auto overscroll-x-contain p-0.5 @[53rem]:max-h-[45dvh] @[53rem]:flex-col @[53rem]:overflow-y-auto @[53rem]:overscroll-y-contain">
              {links.map(({ id, text }) => (
                <li key={id} className="max-w-[13rem] shrink-0 @[53rem]:max-w-none">
                  <Button asChild variant="ghost" size="sm"
                    className="h-auto min-h-8 w-full justify-start whitespace-normal text-left font-normal aria-[current=location]:bg-accent aria-[current=location]:text-primary">
                    <Link to={{ pathname, search, hash: '#' + id }} replace preventScrollReset
                      aria-current={hash === '#' + id ? 'location' : undefined} title={text}
                      onClick={event => {
                        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) jump(id)
                      }}>
                      <span className="line-clamp-1 [overflow-wrap:anywhere] @[53rem]:line-clamp-2">{text}</span>
                    </Link>
                  </Button>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 @[53rem]:col-start-1 @[53rem]:row-start-1">
          {turns.map((message, index) => (
            <div key={index} id={message.role === 'user' ? turnId(index) : undefined}
              className="min-w-0 scroll-mt-40 @[53rem]:scroll-mt-20">
              <ChatTurn message={message} streaming={streaming && index === messages.length} />
            </div>
          ))}
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        </div>
      </div>
      {showLatest && (
        <Button type="button" variant="outline" size="icon"
          className="fixed right-3 bottom-[calc(7.25rem+env(safe-area-inset-bottom))] z-40 rounded-full bg-card shadow-md sm:right-5"
          aria-label="최신 메시지로 이동" onClick={() => {
            following.current = true
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'auto' })
          }}><ArrowDown /></Button>
      )}
    </section>
  )
}
