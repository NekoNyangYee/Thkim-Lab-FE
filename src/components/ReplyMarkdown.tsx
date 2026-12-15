import { isValidElement, type ReactNode, useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useStreamingText } from '@/hooks/useStreamingText'
import { fadeMarkdown } from '@/lib/fadeMarkdown'
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader,
  CodeBlockLine, CodeBlockTitle } from '@/components/ui/code-block'

type Token = { content: string; color?: string }
const supported = ['javascript', 'typescript', 'tsx', 'python', 'bash', 'json', 'html', 'css', 'sql', 'yaml'] as const
const aliases: Record<string, typeof supported[number]> = {
  js: 'javascript', jsx: 'javascript', ts: 'typescript', py: 'python', sh: 'bash', shell: 'bash', yml: 'yaml',
}

function ChatCodeBlock({ code, language, streaming }: { code: string; language: string; streaming: boolean }) {
  const [highlighted, setHighlighted] = useState<{ code: string; language: string; lines: Token[][] } | null>(null)
  const lang = aliases[language] ?? supported.find(value => value === language)

  useEffect(() => {
    if (!lang || streaming) return
    let cancelled = false
    import('@/lib/codeHighlighter').then(({ highlightCode }) => highlightCode(code, lang)).then(lines => {
      if (!cancelled) setHighlighted({ code, language, lines })
    }).catch(() => {})
    return () => { cancelled = true }
  }, [code, lang, language, streaming])

  const tokens = highlighted?.code === code && highlighted?.language === language ? highlighted.lines : null
  return (
    <CodeBlock className="my-3 max-w-full border bg-card">
      <CodeBlockHeader>
        <CodeBlockTitle>{language || '코드'}</CodeBlockTitle>
        <CodeBlockActions><CodeBlockCopyButton value={code} aria-label="코드 복사" /></CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent className="max-h-96" lineNumbers>
        {tokens ? tokens.map((line, index) => (
          <CodeBlockLine key={index}>{line.map((token, column) => (
            <span key={column} style={{ color: token.color }}>{token.content}</span>
          ))}</CodeBlockLine>
        )) : code}
      </CodeBlockContent>
    </CodeBlock>
  )
}

export default function ReplyMarkdown({ text, streaming }: { text: string; streaming: boolean }) {
  const draft = useStreamingText(text, streaming)
  return (
    <div className="min-w-0 text-[0.95rem] leading-7 [overflow-wrap:anywhere]
      [&_h1]:mt-5 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mt-5 [&_h2]:text-lg [&_h2]:font-semibold
      [&_h3]:mt-4 [&_h3]:font-semibold [&_p+p]:mt-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6
      [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-3 [&_blockquote]:border-l-2
      [&_blockquote]:pl-4 [&_a]:text-primary [&_a]:underline [&_table]:my-3 [&_th]:border [&_th]:p-2
      [&_td]:border [&_td]:p-2 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-secondary [&_:not(pre)>code]:px-1">
      <ReactMarkdown skipHtml remarkPlugins={[remarkGfm]}
        rehypePlugins={draft.batches.length ? [[fadeMarkdown, draft.batches]] : []} components={{
        pre: ({ children }) => {
          if (isValidElement<{ className?: string; children?: ReactNode }>(children) && typeof children.props.children === 'string') {
            return <ChatCodeBlock code={children.props.children.replace(/\n$/, '')}
              language={children.props.className?.match(/language-([\w+-]+)/)?.[1] ?? ''} streaming={streaming} />
          }
          return <pre>{children}</pre>
        },
        img: ({ alt }) => <span>{alt}</span>,
        table: ({ children }) => <div className="max-w-full overflow-x-auto">
          <table className="border-collapse text-sm [&_thead]:bg-muted [&_tbody_tr:nth-child(even)]:bg-muted/40">{children}</table>
        </div>,
      }}>
        {draft.text}
      </ReactMarkdown>
    </div>
  )
}
