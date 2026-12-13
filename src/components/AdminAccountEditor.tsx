import { type FormEvent, useState } from 'react'
import { ApiError, revokeAdminSessions, updateAdminAccount } from '@/api/http'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AdminAccount, AdminAccountUpdate, AdminLimits } from '@/types/chat'

type Props = {
  account: AdminAccount
  defaults?: AdminLimits['user']
  busy: boolean
  setBusy: (busy: boolean) => void
  onCancel: () => void
  onComplete: (message: string) => void
}

export default function AdminAccountEditor({ account, defaults, busy, setBusy, onCancel, onComplete }: Props) {
  const [dailyLimit, setDailyLimit] = useState(String(account.daily_request_limit ?? ''))
  const [tokenLimit, setTokenLimit] = useState(String(account.output_token_limit ?? ''))
  const [enabled, setEnabled] = useState(account.enabled)
  const [confirmRevoke, setConfirmRevoke] = useState(false)
  const [error, setError] = useState('')
  const changes: AdminAccountUpdate = {}
  const dailyValue = dailyLimit === '' ? null : Number(dailyLimit)
  const tokenValue = tokenLimit === '' ? null : Number(tokenLimit)
  if (dailyValue !== account.daily_request_limit) changes.daily_request_limit = dailyValue
  if (tokenValue !== account.output_token_limit) changes.output_token_limit = tokenValue
  if (enabled !== account.enabled) changes.enabled = enabled

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || Object.keys(changes).length === 0) return
    setBusy(true)
    setError('')
    try {
      await updateAdminAccount(account.id, changes)
      onComplete(account.username + ' 계정 설정을 저장했어요.')
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : '계정 설정을 저장하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  async function revoke() {
    if (busy || !confirmRevoke) return
    setBusy(true)
    setError('')
    try {
      const result = await revokeAdminSessions(account.id)
      onComplete(account.username + ' 계정의 세션 ' + result.revoked_sessions + '개를 정리했어요.')
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : '로그인 세션을 종료하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={save}>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 [scrollbar-gutter:stable] sm:px-6">
        <div className="mx-auto grid max-w-2xl gap-4">
          <section className="grid gap-2 rounded-xl border bg-background/35 p-4" aria-labelledby="account-status-title">
            <h3 id="account-status-title" className="font-semibold">계정 상태</h3>
            <div className="flex min-h-8 items-center gap-3">
              <Checkbox id="account-enabled" checked={enabled} disabled={busy || confirmRevoke}
                onCheckedChange={checked => setEnabled(checked === true)} aria-describedby="account-status-hint" />
              <Label htmlFor="account-enabled" className="cursor-pointer">계정 활성화</Label>
            </div>
            <p id="account-status-hint" className="text-xs text-muted-foreground">
              계정을 비활성화하면 새 로그인이 차단되고 기존 세션이 종료돼요.
            </p>
          </section>

          <section className="grid gap-3 rounded-xl border bg-background/35 p-4" aria-labelledby="account-limits-title">
            <h3 id="account-limits-title" className="font-semibold">사용 한도</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="account-daily-limit">하루 요청 한도</Label>
                <Input id="account-daily-limit" type="number" min={1} max={10000} step={1} value={dailyLimit}
                  placeholder={defaults ? '기본값 ' + defaults.daily_limit : '기본값 사용'} disabled={busy || confirmRevoke}
                  aria-describedby="account-limit-hint" onChange={event => setDailyLimit(event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="account-token-limit">응답당 최대 토큰</Label>
                <Input id="account-token-limit" type="number" min={1} max={32768} step={1} value={tokenLimit}
                  placeholder={defaults ? '기본값 ' + defaults.max_output_tokens : '기본값 사용'} disabled={busy || confirmRevoke}
                  aria-describedby="account-limit-hint" onChange={event => setTokenLimit(event.target.value)} />
              </div>
            </div>
            <p id="account-limit-hint" className="text-xs text-muted-foreground">한도 칸을 비우고 저장하면 서비스 기본값이 적용돼요.</p>
          </section>

          <section className="grid gap-3 rounded-xl border bg-background/35 p-4" aria-labelledby="account-sessions-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="account-sessions-title" className="font-semibold">로그인 세션</h3>
              <Badge variant="outline" className="tabular-nums">활성 {account.active_sessions}개</Badge>
            </div>
            {confirmRevoke ? (
              <div className="grid gap-3 rounded-lg border border-destructive/25 bg-destructive/5 p-3">
                <p>모든 로그인 세션을 종료할까요? 계속 사용하려면 다시 로그인해야 해요.</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="destructive" disabled={busy} onClick={revoke}>세션 종료 확인</Button>
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => { setConfirmRevoke(false); setError('') }}>취소</Button>
                </div>
              </div>
            ) : (
              <Button type="button" variant="outline" className="justify-self-start text-destructive hover:text-destructive"
                disabled={busy || account.active_sessions === 0} onClick={() => { setConfirmRevoke(true); setError('') }}>
                모든 로그인 세션 종료
              </Button>
            )}
          </section>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        </div>
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>취소</Button>
        <Button type="submit" disabled={busy || confirmRevoke || Object.keys(changes).length === 0}>변경 저장</Button>
      </div>
    </form>
  )
}
