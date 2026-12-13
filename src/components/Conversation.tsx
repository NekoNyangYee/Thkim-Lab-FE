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
    <>
      <section className="col-start-1 row-start-1 flex min-w-0 flex-col gap-6 pt-4 pb-3" aria-label="채팅 대화">
        {turns.map((message, index) => (
          <div key={index} id={message.role === 'user' ? turnId(index) : undefined} className="min-w-0 scroll-mt-20">
            <ChatTurn message={message} streaming={streaming && index === messages.length} />
          </div>
        ))}
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      </section>
      {links.length > 0 && (
        <nav aria-labelledby="message-links-title" data-chat-anchors
          className="sticky top-16 col-start-2 row-span-2 row-start-1 mt-4 hidden min-w-0 self-start rounded-xl border bg-card p-4 @[48rem]:block">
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
      {showLatest && (
        <Button type="button" variant="outline" size="icon"
          className="fixed right-3 bottom-[calc(7.25rem+env(safe-area-inset-bottom))] z-40 rounded-full bg-card shadow-md sm:right-5"
          aria-label="최신 메시지로 이동" onClick={() => {
            following.current = true
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'auto' })
          }}><ArrowDown /></Button>
      )}
    </>
  )
}
