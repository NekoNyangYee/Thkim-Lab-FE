import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { AdminAccount, AdminLimits } from '@/types/chat'

const number = new Intl.NumberFormat('ko-KR')
const dateTime = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Seoul' })

function AdminTable({ label, columns, numericColumns = [], children }: {
  label: string
  columns: string[]
  numericColumns?: number[]
  children: ReactNode
}) {
  return (
    <Table aria-label={label} className="tabular-nums"
      containerProps={{
        role: 'region',
        'aria-label': label + ' 스크롤 영역',
        tabIndex: 0,
        className: 'max-h-[45dvh] overflow-auto rounded-xl border focus-visible:outline-2 focus-visible:outline-ring',
      }}>
      <TableHeader className="sticky top-0 z-10 bg-secondary">
        <TableRow className="hover:bg-transparent">
          {columns.map((column, index) => (
            <TableHead key={column} scope="col" className={cn('px-3 text-muted-foreground',
              numericColumns.includes(index) && 'text-right')}>{column}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody className="[&_td]:px-3 [&_th]:px-3">{children}</TableBody>
    </Table>
  )
}

export function AccountTable({ accounts, busy, onEdit }: {
  accounts: AdminAccount[]
  busy: boolean
  onEdit: (account: AdminAccount, trigger: HTMLButtonElement) => void
}) {
  return (
    <AdminTable label="등록 계정" columns={['아이디', '역할', '상태', '저장된 대화', '활성 세션', '최근 로그인', '관리']}
      numericColumns={[3, 4, 6]}>
      {accounts.map(account => (
        <TableRow key={account.username}>
          <TableHead scope="row" className="h-auto py-2">
            {account.username}
            {account.created_at != null && <span className="block text-xs font-normal text-muted-foreground">
              발급 {dateTime.format(account.created_at * 1000)}
            </span>}
          </TableHead>
          <TableCell><Badge className={account.role === 'admin' ? 'bg-violet-300/15 text-violet-200' : 'bg-sky-300/15 text-sky-200'}>
            {account.role === 'admin' ? '관리자' : '사용자'}
          </Badge></TableCell>
          <TableCell><Badge variant={account.enabled ? 'outline' : 'secondary'}>
            {account.enabled == null ? '확인 불가' : account.enabled ? '활성' : '비활성'}
          </Badge></TableCell>
          <TableCell className="text-right">{number.format(account.saved_chats)}</TableCell>
          <TableCell className="text-right">{number.format(account.active_sessions)}</TableCell>
          <TableCell>{account.last_login_at == null ? '기록 없음' : dateTime.format(account.last_login_at * 1000)}</TableCell>
          <TableCell className="text-right">
            {account.role === 'user' && Number.isInteger(account.id) && (
              <Button type="button" variant="outline" size="sm" disabled={busy}
                aria-label={account.username + ' 계정 관리'} onClick={event => onEdit(account, event.currentTarget)}>관리</Button>
            )}
          </TableCell>
        </TableRow>
      ))}
    </AdminTable>
  )
}

export function AccountUsageTable({ accounts }: { accounts: AdminAccount[] }) {
  return (
    <AdminTable label="계정별 사용량" columns={['아이디', '오늘 요청 / 한도', '남은 요청', '응답당 최대 토큰']} numericColumns={[1, 2, 3]}>
      {accounts.map(account => (
        <TableRow key={account.username}>
          <TableHead scope="row" className="h-auto py-2">{account.username}</TableHead>
          <TableCell className="text-right">
            {account.used === null || account.daily_limit === null
              ? '미집계'
              : number.format(account.used) + ' / ' + number.format(account.daily_limit)}
          </TableCell>
          <TableCell className="text-right">
            {account.daily_limit === null ? '무제한' : number.format(Math.max(0, account.daily_limit - (account.used ?? 0)))}
          </TableCell>
          <TableCell className="text-right">
            {account.max_output_tokens === null ? '무제한' : number.format(account.max_output_tokens)}
          </TableCell>
        </TableRow>
      ))}
    </AdminTable>
  )
}

export function ServiceLimitsTable({ limits }: { limits: AdminLimits }) {
  return (
    <AdminTable label="서비스 기본 한도" columns={['대상', '요청 한도', '응답당 최대 토큰']} numericColumns={[2]}>
      <TableRow>
        <TableHead scope="row" className="h-auto py-2">일반 사용자</TableHead>
        <TableCell>계정당 하루 {number.format(limits.user.daily_limit)}회</TableCell>
        <TableCell className="text-right">{number.format(limits.user.max_output_tokens)}</TableCell>
      </TableRow>
      <TableRow>
        <TableHead scope="row" className="h-auto py-2">게스트</TableHead>
        <TableCell>
          <div>IP당 시간당 {number.format(limits.guest.hourly_limit)}회</div>
          <div>게스트 전체 시간당 {number.format(limits.guest.global_hourly_limit)}회</div>
        </TableCell>
        <TableCell className="text-right">{number.format(limits.guest.max_output_tokens)}</TableCell>
      </TableRow>
    </AdminTable>
  )
}
