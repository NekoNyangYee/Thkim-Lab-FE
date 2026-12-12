import { type ReactNode, useRef, useState } from 'react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'

type Message = {
  title: string
  description: ReactNode
}

export type MessageDialogData = Message & ({
  type: 'warning'
  acknowledgeLabel?: string
} | {
  type: 'confirm'
  confirmLabel?: string
  cancelLabel?: string
  pendingLabel?: string
  destructive?: boolean
  onConfirm: () => void | Promise<void>
  getErrorMessage?: (error: unknown) => string
})

type Props = {
  data: MessageDialogData
  open: boolean
  onClose: () => void
  restoreFocus: () => void
}

export default function MessageDialog({ data, open, onClose, restoreFocus }: Props) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const confirming = useRef(false)

  async function confirm() {
    if (data.type !== 'confirm' || confirming.current) return
    confirming.current = true
    setPending(true)
    setError('')
    try {
      await data.onConfirm()
      onClose()
    } catch (error) {
      setError(data.getErrorMessage?.(error) ?? '작업을 완료하지 못했어요.')
    } finally {
      confirming.current = false
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={next => {
      if (!next && !confirming.current) onClose()
    }}>
      <AlertDialogContent onCloseAutoFocus={event => {
        event.preventDefault()
        restoreFocus()
      }}>
        <AlertDialogHeader>
          <AlertDialogTitle>{data.title}</AlertDialogTitle>
          <AlertDialogDescription>{data.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          {data.type === 'warning' ? (
            <AlertDialogCancel variant="default">{data.acknowledgeLabel ?? '확인'}</AlertDialogCancel>
          ) : (
            <>
              <AlertDialogCancel disabled={pending}>{data.cancelLabel ?? '취소'}</AlertDialogCancel>
              <AlertDialogAction variant={data.destructive ? 'destructive' : 'default'} disabled={pending}
                onClick={event => {
                  event.preventDefault()
                  void confirm()
                }}>
                {pending ? data.pendingLabel ?? '처리 중…' : data.confirmLabel ?? '확인'}
              </AlertDialogAction>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
