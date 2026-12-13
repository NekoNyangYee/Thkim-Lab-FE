import { LoaderCircle, MessageSquare, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '@/api/http'
import SidebarAccount from '@/components/SidebarAccount'
import type { MessageDialogData } from '@/components/MessageDialog'
import { Button } from '@/components/ui/button'
import { SheetClose } from '@/components/ui/sheet'
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuAction, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from '@/components/ui/sidebar'
import type { Account, ChatSummary } from '@/types/chat'
import { chatPath } from '@/utils/chatPath'

type Props = {
  account: Account | null
  chats: ChatSummary[]
  chatId: string | null
  onNewChat: () => void
  onDeleteChat: (id: string) => Promise<void>
  onLogin: () => void
  onLogout: () => void
  onShowModal: (data: MessageDialogData) => void
}

export default function ChatSidebar({ account, chats, chatId, onNewChat, onDeleteChat, onLogin, onLogout, onShowModal }: Props) {
  const { isMobile, setOpenMobile } = useSidebar()

  function newChat() {
    setOpenMobile(false)
    onNewChat()
  }

  function requestDelete(chat: ChatSummary) {
    onShowModal({
      type: 'confirm',
      title: '대화를 삭제할까요?',
      description: `‘${chat.title}’의 메시지가 삭제되고, 저장된 링크에서도 열 수 없게 돼요.`,
      confirmLabel: '대화 삭제',
      pendingLabel: '삭제 중…',
      destructive: true,
      onConfirm: () => onDeleteChat(chat.id),
      getErrorMessage: error => error instanceof ApiError ? error.message : '대화를 삭제하지 못했어요.',
    })
  }

  return (
    <Sidebar collapsible="icon" data-testid="chat-sidebar">
      <SidebarHeader>
        <div className="flex h-11 items-center gap-2 overflow-hidden px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate font-semibold tracking-tight group-data-[collapsible=icon]:hidden">thkim-lab</span>
          {isMobile && <SheetClose asChild>
            <Button variant="ghost" size="icon" className="ml-auto size-11" aria-label="사이드바 닫기">
              <X className="size-5" aria-hidden="true" />
            </Button>
          </SheetClose>}
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton aria-label="새 채팅" onClick={newChat} className="bg-sidebar-accent/65 font-medium max-md:justify-center">
              <Plus aria-hidden="true" /><span className="group-data-[collapsible=icon]:hidden">새 채팅</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>대화 기록</SidebarGroupLabel>
          <SidebarGroupContent>
            <nav aria-label="대화 기록">
              {chats.length ? (
                <SidebarMenu>
                  {chats.map(chat => (
                    <SidebarMenuItem key={chat.id}>
                      <SidebarMenuButton asChild className="aria-[current=page]:font-semibold aria-[current=page]:text-primary">
                        <Link to={chatPath(chat.id)} title={chat.title} aria-current={chat.id === chatId ? 'page' : undefined}
                          onClick={() => setOpenMobile(false)}>
                          {chat.generating
                            ? <LoaderCircle className="animate-spin text-primary" aria-label="응답 생성 중" role="img" />
                            : <MessageSquare aria-hidden="true" />}
                          <span>{chat.title}</span>
                        </Link>
                      </SidebarMenuButton>
                      <SidebarMenuAction showOnHover aria-label={chat.title + ' 삭제'} title="대화 삭제" onClick={() => requestDelete(chat)}>
                        <Trash2 aria-hidden="true" />
                      </SidebarMenuAction>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              ) : (
                <p className="px-2 text-xs leading-relaxed text-muted-foreground">
                  {account ? '저장된 대화가 없어요.' : '로그인하면 대화 기록을 다시 볼 수 있어요.'}
                </p>
              )}
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarAccount account={account} onLogin={() => { setOpenMobile(false); onLogin() }} onLogout={onLogout} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
