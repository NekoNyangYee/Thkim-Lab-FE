import { ArrowUpRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

const suggestions = ['너는 누구야?', '복잡한 내용을 쉽게 설명해 줘', '오늘 할 일을 정리해 줘']

export function ChatWelcome({ prompt }: { prompt: string }) {
  return (
    <section className="mb-6 px-4 text-center">
      <div className="mx-auto mb-4 grid size-11 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
        <Sparkles className="size-5" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{prompt}</h1>
    </section>
  )
}

export function ChatSuggestions({ onSend, disabled }: { onSend: (content: string) => void; disabled: boolean }) {
  return (
    <div className="mt-3 flex flex-wrap justify-center gap-1.5">
      {suggestions.map(suggestion => (
        <Button key={suggestion} variant="ghost" size="sm" className="rounded-full text-xs text-muted-foreground"
          disabled={disabled} onClick={() => onSend(suggestion)}>
          {suggestion}<ArrowUpRight className="size-3.5 text-primary" aria-hidden="true" />
        </Button>
      ))}
    </div>
  )
}
