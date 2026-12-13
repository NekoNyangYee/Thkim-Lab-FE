import { CircleAlert, RefreshCw } from 'lucide-react'
import { ApiError } from '@/api/http'
import { Button } from '@/components/ui/button'

type Props = {
  error: Error
  section: 'accounts' | 'limits'
  onRetry: () => void
}

export default function AdminPanelFallback({ error, section, onRetry }: Props) {
  const status = error instanceof ApiError ? error.status : undefined
  const accounts = section === 'accounts'
  let title = accounts ? '계정 목록을 불러오지 못했어요' : '서비스 기본 한도를 불러오지 못했어요'
  let description = accounts ? '서버 연결이 복구되면 계정 목록을 다시 불러올 수 있어요.' : '계정 목록과 관리 기능은 계속 사용할 수 있어요.'

  if (status === 404 || status === 405 || status === 501) {
    title = accounts ? '관리자 API를 사용할 수 없어요' : '기본 한도 조회 API를 사용할 수 없어요'
    description = accounts
      ? '현재 연결된 서버에 관리자 계정 API가 없어요. 관리자 기능이 적용된 서버에 연결한 뒤 다시 시도해 주세요.'
      : '현재 연결된 서버에 기본 한도 조회 API가 없어요. 계정 목록과 관리 기능은 계속 사용할 수 있어요.'
  } else if (status === 401) {
    title = '관리자 로그인이 필요해요'
    description = '로그인 세션을 확인할 수 없어요. 관리자 계정으로 다시 로그인한 뒤 패널을 열어 주세요.'
  } else if (status === 403) {
    title = '관리자 권한이 필요해요'
    description = '현재 계정에는 이 정보를 조회할 권한이 없어요. 관리자 계정으로 다시 로그인해 주세요.'
  }

  return (
    <div className={accounts
      ? 'grid min-h-48 justify-items-center content-center gap-3 rounded-xl border p-4 text-center'
      : 'flex flex-wrap items-center gap-2 rounded-xl border p-4'}>
      <div className={accounts ? 'grid justify-items-center gap-2' : 'flex min-w-40 flex-1 items-start gap-2'} role="alert">
        <CircleAlert className={accounts ? 'size-6 text-muted-foreground' : 'size-4 shrink-0 text-muted-foreground'} aria-hidden="true" />
        <div className="grid gap-1">
          <h3 className="font-semibold">{title}</h3>
          <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <Button type="button" variant="outline" onClick={onRetry}>
        <RefreshCw aria-hidden="true" />다시 시도
      </Button>
    </div>
  )
}
