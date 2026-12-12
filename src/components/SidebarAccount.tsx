import { useState } from 'react'
import { ChevronsUpDown, LogIn, LogOut } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { SidebarMenuButton } from '@/components/ui/sidebar'
import type { Account } from '@/types/chat'

type Props = {
  account: Account | null
  onLogin: () => void
  onLogout: () => void
}

function AccountAvatar({ account }: { account: Account }) {
  return (
    <Avatar className="size-8 shrink-0 rounded-lg">
      <AvatarFallback className="rounded-lg bg-primary/10 font-semibold text-primary">
        {account.username.slice(0, 2).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}

function Usage({ account }: { account: Account }) {
  if (account.role === 'admin') {
    return <p className="text-xs text-muted-foreground">채팅 횟수와 응답 토큰 제한 없음</p>
  }

  const limit = account.daily_limit ?? 0
  const used = Math.max(0, account.used ?? 0)
  return (
    <div className="grid gap-2 text-xs">
      <div className="flex justify-between gap-2">
        <span id="daily-usage-label" className="text-muted-foreground">오늘 요청</span>
        <span className="font-medium tabular-nums">{used} / {limit}회</span>
      </div>
      {limit > 0 && <Progress value={Math.min(used, limit)} max={limit} className="h-2"
        aria-labelledby="daily-usage-label" getValueLabel={() => used + ' / ' + limit + '회'} />}
      <div className="flex justify-between gap-2">
        <span className="text-muted-foreground">응답당 최대</span>
        <span className="tabular-nums">{account.max_output_tokens ?? '—'} 토큰</span>
      </div>
      <p className="text-muted-foreground">한국 시간 자정에 초기화돼요.</p>
    </div>
  )
}

export default function SidebarAccount({ account, onLogin, onLogout }: Props) {
  const [open, setOpen] = useState(false)
  if (!account) return (
    <SidebarMenuButton type="button" aria-label="로그인" onClick={onLogin}>
      <LogIn aria-hidden="true" /><span className="group-data-[collapsible=icon]:hidden">로그인</span>
    </SidebarMenuButton>
  )
  const role = account.role === 'admin' ? '관리자' : '사용자'
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <SidebarMenuButton size="lg" aria-label="계정" className="group-data-[collapsible=icon]:justify-center">
          <AccountAvatar account={account} />
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <div className="truncate font-semibold">{account.username}</div>
            <div className="text-xs text-muted-foreground">{role}</div>
          </div>
          <ChevronsUpDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" aria-hidden="true" />
        </SidebarMenuButton>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" sideOffset={8} aria-label="계정 및 사용량"
        className="w-64 max-w-[calc(100vw-1rem)] gap-3 rounded-xl border p-3 shadow-lg">
        <div className="flex items-center gap-2">
          <AccountAvatar account={account} />
          <div className="min-w-0 flex-1 truncate font-semibold">{account.username}</div>
          <Badge variant="secondary">{role}</Badge>
        </div>
        <Separator />
        <div className="grid gap-2">
          <h2 className="text-xs font-semibold">사용량</h2>
          <Usage account={account} />
        </div>
        <Separator />
        <Button type="button" variant="ghost" className="justify-start" onClick={() => { setOpen(false); onLogout() }}>
          <LogOut />로그아웃
        </Button>
      </PopoverContent>
    </Popover>
  )
}
