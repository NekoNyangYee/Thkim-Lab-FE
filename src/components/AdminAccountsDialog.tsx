import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, LoaderCircle, RefreshCw, Shield, UserPlus, X } from 'lucide-react'
import { ApiError, getAdminAccounts, getAdminLimits, issueUserAccount } from '@/api/http'
import AdminAccountEditor from '@/components/AdminAccountEditor'
import { AccountTable, AccountUsageTable, ServiceLimitsTable } from '@/components/AdminAccountTables'
import AdminPanelFallback from '@/components/AdminPanelFallback'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { AdminAccount, AdminAccountOverview, AdminLimits, IssuedAccount } from '@/types/chat'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  restoreFocus: () => void
}

const number = new Intl.NumberFormat('ko-KR')

export default function AdminAccountsDialog({ open, onOpenChange, restoreFocus }: Props) {
  const searchInput = useRef<HTMLInputElement>(null)
  const manageButton = useRef<HTMLButtonElement | null>(null)
  const detailHeading = useRef<HTMLHeadingElement>(null)
  const [overview, setOverview] = useState<AdminAccountOverview | null>(null)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [limits, setLimits] = useState<AdminLimits | null>(null)
  const [limitsError, setLimitsError] = useState<Error | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [limitsRefresh, setLimitsRefresh] = useState(0)
  const [tab, setTab] = useState('accounts')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [showIssue, setShowIssue] = useState(false)
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [issued, setIssued] = useState<IssuedAccount | null>(null)
  const [issueError, setIssueError] = useState('')
  const [editing, setEditing] = useState<AdminAccount | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!open) return
    const request = new AbortController()
    setLoadError(null)
    getAdminAccounts(request.signal).then(result => {
      if (!request.signal.aborted) setOverview(result)
    }).catch((error: unknown) => {
      if (!request.signal.aborted) {
        setOverview(null)
        setLoadError(error instanceof Error ? error : new Error())
      }
    })
    return () => request.abort()
  }, [open, refresh])

  const hasOverview = overview !== null

  useEffect(() => {
    setLimits(null)
    setLimitsError(null)
    if (!open || !hasOverview) return
    const request = new AbortController()
    getAdminLimits(request.signal).then(result => {
      if (!request.signal.aborted) setLimits(result)
    }).catch((error: unknown) => {
      if (!request.signal.aborted) {
        setLimitsError(error instanceof Error ? error : new Error())
      }
    })
    return () => request.abort()
  }, [open, hasOverview, limitsRefresh])

  useLayoutEffect(() => {
    if (editing) {
      detailHeading.current?.focus()
    } else if (manageButton.current) {
      const trigger = manageButton.current
      manageButton.current = null
      if (trigger.isConnected) trigger.focus()
      else searchInput.current?.focus()
    }
  }, [editing])

  const accounts = overview?.accounts ?? []
  const filtered = accounts.filter(account =>
    (role === 'all' || account.role === role) && account.username.includes(query.trim().toLowerCase()))
  const admins = accounts.filter(account => account.role === 'admin').length
  const exhausted = accounts.filter(account => account.daily_limit !== null && (account.used ?? 0) >= account.daily_limit).length

  async function issue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setIssueError('')
    try {
      setIssued(await issueUserAccount(username.trim().toLowerCase()))
      setUsername('')
      setShowIssue(false)
      setRefresh(value => value + 1)
    } catch (error) {
      setIssueError(error instanceof ApiError ? error.message : '계정을 발급하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  const filters = (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-background/35 p-3">
      <Input ref={searchInput} type="search" aria-label="계정 아이디 검색" placeholder="아이디 검색" value={query}
        className="min-w-36 flex-1" onChange={event => setQuery(event.target.value)} />
      <select aria-label="역할 필터" value={role} onChange={event => setRole(event.target.value)}
        className="h-8 rounded-lg border border-input bg-card px-2 focus-visible:outline-2 focus-visible:outline-ring">
        <option value="all">모든 역할</option>
        <option value="admin">관리자</option>
        <option value="user">사용자</option>
      </select>
      <Button variant="outline" disabled={busy} type="button" onClick={() => setRefresh(value => value + 1)}>
        <RefreshCw aria-hidden="true" />새로고침
      </Button>
      {tab === 'accounts' && <Button type="button" variant="outline" aria-expanded={showIssue} disabled={busy}
        onClick={() => { setShowIssue(value => !value); setIssueError('') }}>
        <UserPlus aria-hidden="true" />일반 계정 발급
      </Button>}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={next => {
      if (!next && !busy) onOpenChange(false)
    }}>
      <DialogContent showCloseButton={false}
        className="flex h-[min(46rem,calc(100dvh-1rem))] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden border p-0 sm:h-[min(46rem,calc(100dvh-3rem))] sm:max-w-4xl"
        onEscapeKeyDown={event => {
          if (busy || editing) event.preventDefault()
          if (!busy && editing) setEditing(null)
        }}
        onPointerDownOutside={event => event.preventDefault()}
        onCloseAutoFocus={event => {
          event.preventDefault()
          manageButton.current = null
          setOverview(null)
          setLoadError(null)
          setIssued(null)
          setShowIssue(false)
          setIssueError('')
          setUsername('')
          setEditing(null)
          setNotice('')
          setTab('accounts')
          restoreFocus()
        }}>
        <DialogHeader className="min-w-0 shrink-0 gap-1.5 border-b px-4 py-4 pr-14 sm:px-6 sm:pr-16">
          {editing ? <>
            <Button type="button" variant="ghost" size="sm" disabled={busy}
              className="-ml-2 w-fit text-muted-foreground" onClick={() => setEditing(null)}>
              <ArrowLeft aria-hidden="true" />계정 목록
            </Button>
            <DialogTitle ref={detailHeading} tabIndex={-1} className="break-all text-xl font-semibold outline-none">
              {editing.username} 계정 관리
            </DialogTitle>
            <DialogDescription>계정 상태, 사용 한도, 로그인 세션을 관리하세요.</DialogDescription>
          </> : <>
            <DialogTitle className="flex items-center gap-2 text-xl font-semibold">
              <Shield className="size-5 text-primary" aria-hidden="true" /> 관리자 패널
            </DialogTitle>
            <DialogDescription>계정 발급, 사용량, 서비스 기본 한도를 관리하세요.</DialogDescription>
          </>}
        </DialogHeader>
        <DialogClose asChild>
          <Button type="button" variant="ghost" size="icon-lg" aria-label="닫기" disabled={busy}
            className="absolute top-2 right-2 max-md:size-11">
            <X aria-hidden="true" />
          </Button>
        </DialogClose>

        {editing && <AdminAccountEditor key={editing.id} account={editing} defaults={limits?.user}
          busy={busy} setBusy={setBusy} onCancel={() => setEditing(null)}
          onComplete={message => {
            setNotice(message)
            setEditing(null)
            setRefresh(value => value + 1)
          }} />}

        <div className={editing ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}>
          {!overview && <div className="shrink-0 px-4 pt-4 sm:px-6">
            {loadError ? <AdminPanelFallback error={loadError} section="accounts"
              onRetry={() => setRefresh(value => value + 1)} /> : (
              <p role="status" className="flex min-h-28 items-center justify-center gap-2 text-muted-foreground">
                <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />계정 목록을 불러오고 있어요.
              </p>
            )}
          </div>}
          {overview && <Tabs value={tab} onValueChange={setTab} className="min-h-0 min-w-0 flex-1 gap-0">
            <TabsList variant="line" aria-label="관리자 패널"
              className="w-full shrink-0 justify-start gap-3 border-b px-4 sm:px-6 group-data-[orientation=horizontal]/tabs:h-12">
              <TabsTrigger value="accounts" disabled={busy} className="h-full flex-none px-3 after:bottom-0! after:bg-primary">계정</TabsTrigger>
              <TabsTrigger value="usage" disabled={busy} className="h-full flex-none px-3 after:bottom-0! after:bg-primary">사용량</TabsTrigger>
              <TabsTrigger value="limits" disabled={busy} className="h-full flex-none px-3 after:bottom-0! after:bg-primary">기본 한도</TabsTrigger>
            </TabsList>
            <TabsContent value="accounts" forceMount className="min-h-0 min-w-0 space-y-3 overflow-y-auto overscroll-contain p-4 [scrollbar-gutter:stable] sm:px-6 data-[state=inactive]:hidden">
              {tab === 'accounts' && filters}
              {issued && <div className="grid gap-2 rounded-xl border p-4">
                <p role="status" className="font-medium">{issued.username} 계정을 발급했어요.</p>
                <Label htmlFor="issued-password">초기 비밀번호</Label>
                <Input id="issued-password" readOnly value={issued.password} className="font-mono"
                  onFocus={event => event.currentTarget.select()} />
                <p className="text-xs text-muted-foreground">초기 비밀번호는 발급 직후에만 볼 수 있어요.</p>
              </div>}
              {notice && <p role="status" className="rounded-lg border p-3">{notice}</p>}
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <p>등록 계정 <strong>{number.format(overview.total ?? accounts.length)}</strong> · 관리자 <strong>{number.format(admins)}</strong></p>
                <p role="status" className="text-xs text-muted-foreground">{number.format(filtered.length)}개 표시</p>
              </div>
              {showIssue && <form onSubmit={issue} className="grid gap-2 rounded-xl border p-4">
                <Label htmlFor="issue-username">새 계정 아이디</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input id="issue-username" value={username} required minLength={2} maxLength={40}
                    pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{1,39}" aria-describedby="issue-username-hint" autoComplete="off"
                    autoCapitalize="none" spellCheck={false} className="min-w-36 flex-1" disabled={busy}
                    onChange={event => setUsername(event.target.value)} />
                  <Button type="submit" disabled={busy}>{busy ? '발급 중…' : '발급'}</Button>
                </div>
                <p id="issue-username-hint" className="text-xs text-muted-foreground">
                  영문 또는 숫자로 시작하고, 영문·숫자·마침표·밑줄·하이픈을 사용해 2~40자로 입력하세요.
                </p>
                {issueError && <Alert variant="destructive"><AlertDescription>{issueError}</AlertDescription></Alert>}
              </form>}
              {filtered.length > 0 ? <AccountTable accounts={filtered} busy={busy} onEdit={(account, trigger) => {
                manageButton.current = trigger
                setEditing(account)
                setShowIssue(false)
                setNotice('')
              }} /> : (
                <p className="rounded-xl border p-4 text-center text-muted-foreground">조건에 맞는 계정이 없어요.</p>
              )}
            </TabsContent>
            <TabsContent value="usage" className="min-h-0 min-w-0 space-y-3 overflow-y-auto overscroll-contain p-4 [scrollbar-gutter:stable] sm:px-6 data-[state=inactive]:hidden">
              {tab === 'usage' && filters}
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <p>오늘 한도 소진 <strong>{number.format(exhausted)}</strong></p>
                <p className="text-xs text-muted-foreground">기준일 {overview.day} (한국 시간)</p>
              </div>
              {filtered.length > 0 ? <AccountUsageTable accounts={filtered} /> : (
                <p className="rounded-xl border p-4 text-center text-muted-foreground">조건에 맞는 계정이 없어요.</p>
              )}
            </TabsContent>
            <TabsContent value="limits" className="min-h-0 min-w-0 space-y-3 overflow-y-auto overscroll-contain p-4 [scrollbar-gutter:stable] sm:px-6 data-[state=inactive]:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">서비스 기본 한도</h3>
                <Button type="button" variant="outline" onClick={() => setLimitsRefresh(value => value + 1)}>
                  <RefreshCw aria-hidden="true" />새로고침
                </Button>
              </div>
              {limits && <ServiceLimitsTable limits={limits} />}
              {limitsError && <AdminPanelFallback error={limitsError} section="limits"
                onRetry={() => setLimitsRefresh(value => value + 1)} />}
              {!limits && !limitsError && <p role="status" className="flex min-h-28 items-center justify-center gap-2 text-muted-foreground">
                <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />서비스 기본 한도를 불러오고 있어요.
              </p>}
            </TabsContent>
          </Tabs>}
        </div>
      </DialogContent>
    </Dialog>
  )
}
