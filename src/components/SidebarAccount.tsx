import { useRef, useState } from 'react'
import { ChevronRight, ChevronsUpDown, Gauge, LogIn, LogOut, Shield } from 'lucide-react'
import AdminAccountsDialog from '@/components/AdminAccountsDialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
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
  const outputCap = account.default_model_output_cap ?? account.max_output_tokens
  if (account.role === 'admin') {
    return <p className="text-xs text-muted-foreground">
      일일 요청 횟수 제한 없음{outputCap !== null && ` · 응답당 최대 ${outputCap} 토큰`}
    </p>
  }

  const { daily_limit: limit, used } = account
  if (limit === null || used === null) return null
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
      {typeof account.remaining_requests === 'number' && <p>남은 요청 {account.remaining_requests}회</p>}
      {account.reset_at && <p className="text-muted-foreground">
        초기화 {new Date(account.reset_at).toLocaleString('ko-KR', {
          timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        })} (한국 시간)
      </p>}
    </div>
  )
}

export default function SidebarAccount({ account, onLogin, onLogout }: Props) {
  const [open, setOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const profileButton = useRef<HTMLButtonElement>(null)
  const openingAdmin = useRef(false)
  if (!account) return (
    <SidebarMenuButton type="button" aria-label="로그인" className="border border-primary/60 text-primary hover:text-primary max-md:justify-center"
      onClick={onLogin}>
      <LogIn aria-hidden="true" /><span className="group-data-[collapsible=icon]:hidden">로그인</span>
    </SidebarMenuButton>
  )
  const role = account.role === 'admin' ? '관리자' : '사용자'
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <SidebarMenuButton ref={profileButton} size="lg" aria-label="계정"
          className="group-data-[collapsible=icon]:justify-center max-md:text-sm max-md:[&_svg]:size-4">
          <AccountAvatar account={account} />
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <div className="truncate font-semibold">{account.username}</div>
            <div className="text-xs text-muted-foreground">{role}</div>
          </div>
          <ChevronsUpDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" aria-hidden="true" />
        </SidebarMenuButton>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" sideOffset={8} aria-label="계정 및 사용량"
        onCloseAutoFocus={event => {
          if (!openingAdmin.current) return
          event.preventDefault()
          openingAdmin.current = false
        }}
        className="w-64 max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1rem)] gap-2 overflow-y-auto rounded-xl border p-2 shadow-none">
        <div className="flex min-w-0 items-center gap-2 px-2 py-1.5">
          <AccountAvatar account={account} />
          <div className="min-w-0">
            <p className="truncate font-medium" title={account.username}>{account.username}</p>
            <p className="text-xs text-muted-foreground">{role}</p>
          </div>
        </div>
        <Separator />
        <div className="grid gap-1">
          <details className="group">
            <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-lg px-2 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              <Gauge className="size-4" aria-hidden="true" />
              사용량
              <ChevronRight className="ml-auto size-4 text-muted-foreground motion-safe:transition-transform group-open:rotate-90" aria-hidden="true" />
            </summary>
            <div className="px-2 py-2"><Usage account={account} /></div>
          </details>
          {account.role === 'admin' && <Button type="button" variant="ghost" className="h-9 justify-start gap-2 px-2"
            onClick={() => {
              openingAdmin.current = true
              setOpen(false)
              setAdminOpen(true)
            }}>
            <Shield aria-hidden="true" />관리자 패널
          </Button>}
        </div>
        <Separator />
        <Button type="button" variant="ghost"
          className="h-9 justify-start gap-2 border-destructive/70 bg-destructive px-2 text-background hover:bg-destructive/85 hover:text-background dark:hover:bg-destructive/85"
          onClick={() => { setOpen(false); onLogout() }}>
          <LogOut aria-hidden="true" />로그아웃
        </Button>
      </PopoverContent>
      {account.role === 'admin' && <AdminAccountsDialog open={adminOpen} onOpenChange={setAdminOpen}
        restoreFocus={() => profileButton.current?.focus()} />}
    </Popover>
  )
}
