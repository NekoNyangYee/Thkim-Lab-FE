import type { RefObject } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import ModelSelector from '@/components/ModelSelector'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/components/ui/input-group'
import type { ChatModel } from '@/types/chat'

type Props = {
  inputRef: RefObject<HTMLTextAreaElement | null>
  draft: string
  setDraft: (draft: string) => void
  disabled: boolean
  streaming: boolean
  models: ChatModel[]
  selectedModel: ChatModel | undefined
  loadingModels: boolean
  onSelectModel: (id: string) => void
  onSend: (draft: string) => void
  onStop: () => void
}

export default function ChatComposer({
  inputRef, draft, setDraft, disabled, streaming, models, selectedModel, loadingModels, onSelectModel, onSend, onStop,
}: Props) {
  return (
    <form className="mx-auto w-full max-w-[42rem]" onSubmit={event => { event.preventDefault(); onSend(draft) }}>
      <InputGroup className="rounded-3xl border-border bg-card shadow-lg shadow-black/15 dark:bg-card">
        <InputGroupTextarea ref={inputRef} aria-label="메시지" placeholder="무엇이든 물어보세요" value={draft} maxLength={8000} rows={1}
          className="field-sizing-content min-h-14 max-h-[min(12rem,25dvh)] px-4 pt-4 pb-2 text-[0.95rem]"
          onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
              event.preventDefault()
              onSend(draft)
            }
          }} />
        <InputGroupAddon align="block-end" className="justify-end gap-2 px-3 pb-3">
          <ModelSelector models={models} selected={selectedModel} loading={loadingModels} onSelect={onSelectModel} />
          {streaming ? <InputGroupButton size="icon-sm" variant="default" className="rounded-full" type="button"
            onClick={onStop} aria-label="응답 중지"><Square /></InputGroupButton>
            : <InputGroupButton size="icon-sm" variant="default" className="rounded-full" type="submit"
              aria-label="보내기" disabled={disabled || !draft.trim()}><ArrowUp /></InputGroupButton>}
        </InputGroupAddon>
      </InputGroup>
    </form>
  )
}
