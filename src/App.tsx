import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getAccount } from '@/api/http'
import ChatWorkspace from '@/components/ChatWorkspace'
import ModalLayer, { type ModalData } from '@/components/ModalLayer'
import type { Account } from '@/types/chat'

type ModalRequest = {
  id: number
  data: ModalData
  open: boolean
  trigger: HTMLElement | null
}

export default function App() {
  const navigate = useNavigate()
  const [account, setAccount] = useState<Account | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [modal, setModal] = useState<ModalRequest | null>(null)

  useEffect(() => {
    getAccount().then(setAccount).catch(() => {}).finally(() => setCheckingSession(false))
  }, [])

  function showModal(data: ModalData) {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setModal(current => ({ id: (current?.id ?? 0) + 1, data, open: true, trigger }))
  }

  function closeModal(id: number) {
    setModal(current => current?.id === id && current.open ? { ...current, open: false } : current)
  }

  function openLogin() {
    showModal({
      type: 'login',
      title: 'Neko 1에 로그인',
      description: <>발급받은 계정으로 로그인하면<br />새 대화를 저장하고 나중에 이어갈 수 있어요.</>,
    })
  }

  function login(profile: Account, modalId: number) {
    setAccount(profile)
    closeModal(modalId)
  }

  function logout() {
    void navigate('/', { replace: true })
    setAccount(null)
    setModal(current => current?.open && current.data.type !== 'login' ? { ...current, open: false } : current)
  }

  return (
    <>
      <ChatWorkspace key={account?.username ?? 'guest'} account={account} checkingSession={checkingSession}
        onLogin={openLogin} onLogout={logout} onShowModal={showModal} />
      {modal && <ModalLayer key={modal.id} data={modal.data} open={modal.open} onClose={() => closeModal(modal.id)}
        onLogin={profile => login(profile, modal.id)} restoreFocus={() => modal.trigger?.focus()} />}
    </>
  )
}
