import { type FormEvent, type ReactNode, useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { ApiError, getAccount, loginAccount } from '@/api/http'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Account } from '@/types/chat'

type Props = {
  open: boolean
  onClose: () => void
  title: string
  description: ReactNode
  onLogin: (profile: Account) => void
  restoreFocus: () => void
}

export default function LoginDialog({ open, onClose, onLogin, restoreFocus, title, description }: Props) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function changeOpen(next: boolean) {
    if (next || busy) return
    setError('')
    onClose()
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await loginAccount(event.currentTarget)
      onLogin(await getAccount())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '로그인 서버에 연결할 수 없어요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-[26rem] gap-7 overflow-y-auto rounded-3xl border-0 bg-card p-7 shadow-2xl sm:max-w-[26rem] sm:p-9"
        onCloseAutoFocus={event => { event.preventDefault(); restoreFocus() }}>
        <DialogHeader className="items-center gap-2.5 text-center sm:text-center">
          <div className="mb-1 grid size-11 place-items-center rounded-2xl bg-secondary text-primary">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-2xl tracking-tight">{title}</DialogTitle>
          <DialogDescription className="leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={login}>
          <div className="grid gap-2">
            <Label htmlFor="login-username">아이디</Label>
            <Input id="login-username" className="h-11 rounded-xl" name="username" autoComplete="username" required maxLength={40} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-password">비밀번호</Label>
            <Input id="login-password" className="h-11 rounded-xl" name="password" type="password" autoComplete="current-password" required maxLength={128} />
          </div>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <Button className="mt-1 h-11 w-full rounded-xl" disabled={busy}>{busy ? '로그인 중…' : '로그인'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
