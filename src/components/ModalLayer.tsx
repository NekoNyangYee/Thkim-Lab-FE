import type { ReactNode } from 'react'
import LoginDialog from '@/components/LoginDialog'
import MessageDialog, { type MessageDialogData } from '@/components/MessageDialog'
import type { Account } from '@/types/chat'

export type ModalData = MessageDialogData | {
  type: 'login'
  title: string
  description: ReactNode
}

type Props = {
  data: ModalData
  open: boolean
  onClose: () => void
  onLogin: (account: Account) => void
  restoreFocus: () => void
}

export default function ModalLayer({ data, open, onClose, onLogin, restoreFocus }: Props) {
  if (data.type === 'login') {
    return <LoginDialog open={open} onClose={onClose} onLogin={onLogin} restoreFocus={restoreFocus}
      title={data.title} description={data.description} />
  }

  return <MessageDialog data={data} open={open} onClose={onClose} restoreFocus={restoreFocus} />
}
