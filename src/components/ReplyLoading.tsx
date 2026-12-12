import { Sparkles } from 'lucide-react'

export default function ReplyLoading() {
  return (
    <div role="status" className="reply-loading">
      <Sparkles size={15} strokeWidth={1.7} className="reply-loading-star shrink-0" aria-hidden="true" />
      <span className="reply-loading-label">응답 준비 중…</span>
    </div>
  )
}
