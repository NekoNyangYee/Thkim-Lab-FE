import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { InputGroupButton } from '@/components/ui/input-group'
import type { ChatModel } from '@/types/chat'

type Props = {
  models: ChatModel[]
  selected: ChatModel | undefined
  loading: boolean
  onSelect: (id: string) => void
}

export default function ModelSelector({ models, selected, loading, onSelect }: Props) {
  const descriptionPrefix = useId()
  const label = selected?.name ?? (loading ? '모델 불러오는 중…' : '사용 가능한 모델 없음')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <InputGroupButton variant="outline" size="sm" className="h-8 max-w-48 rounded-full px-3 text-xs"
          aria-label="모델 선택" disabled={!models.length}>
          <span className="truncate">{label}</span><ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
        </InputGroupButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="end" className="w-60 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel>모델</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={selected?.id} onValueChange={onSelect}>
          {models.map(model => (
            <DropdownMenuRadioItem key={model.id} value={model.id} textValue={model.name} aria-label={model.name}
              aria-describedby={model.description ? descriptionPrefix + '-' + model.id : undefined} className="px-2 py-2 pr-8">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium">{model.name}</span>
                {model.description && <span id={descriptionPrefix + '-' + model.id} className="text-xs leading-snug text-muted-foreground">
                  {model.description}
                </span>}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
