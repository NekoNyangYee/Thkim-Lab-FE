import type { RefObject } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import ModelSelector from '@/components/ModelSelector'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/components/ui/input-group'
import type { ChatMode, ChatModel } from '@/types/chat'

const modes: [ChatMode | '', string][] = [
  ['', '자동'], ['GENERAL', '대화'], ['DOCUMENT', '문서 작성'], ['EDIT', '문서 수정'],
  ['JSON', 'JSON'], ['TABLE', '표'], ['SHORT', '짧은 답변'], ['CODE', '코드'], ['DESIGN', '디자인'], ['USAGE', '사용량'],
]

type Props = {
  inputRef: RefObject<HTMLTextAreaElement | null>
  draft: string
  setDraft: (draft: string) => void
  disabled: boolean
  streaming: boolean
  mode: ChatMode | undefined
  onModeChange: (mode: ChatMode | undefined) => void
  models: ChatModel[]
  selectedModel: ChatModel | undefined
  loadingModels: boolean
  onSelectModel: (id: string) => void
  onSend: (draft: string) => void
  onStop: () => void
}

export default function ChatComposer({
  inputRef, draft, setDraft, disabled, streaming, mode, onModeChange, models, selectedModel, loadingModels, onSelectModel, onSend, onStop,
}: Props) {
  return (
    <form className="w-full" onSubmit={event => { event.preventDefault(); onSend(draft) }}>
      <InputGroup className="rounded-xl border-border bg-card shadow-none dark:bg-card">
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
          <select aria-label="응답 모드" value={mode ?? ''} disabled={streaming}
            onChange={event => onModeChange((event.target.value || undefined) as ChatMode | undefined)}
            className="min-w-0 rounded-md bg-background px-2 py-1 text-xs text-muted-foreground">
            {modes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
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
