import { useEffect, useId, useState, type ReactNode } from 'react'
import { ApiError } from './client'
import { PRIMARY } from './buttons'
import { recordProgress } from './learningApi'

type State =
  | { kind: 'loading' } // đang ghi "đã mở bài"; chưa biết bài đã hoàn thành hay chưa
  | { kind: 'open' }
  | { kind: 'saving' }
  | { kind: 'done' }
  | { kind: 'open-error'; unauthorized: boolean }
  | { kind: 'save-error'; unauthorized: boolean }

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

// Câu cố định: nội dung lỗi của máy chủ không đưa ra giao diện. Lỗi tiến độ không chặn việc đọc bài.
function failureText(unauthorized: boolean, fallback: string): string {
  return unauthorized ? 'Bạn cần đăng nhập để lưu tiến độ.' : fallback
}

// Bài có câu hỏi tự kiểm tra: phải trả lời hết (đúng hay sai đều được) thì nút "Hoàn thành bài" mới bật. Đây chỉ là gợi ý
// học tập ở trình duyệt, không phải kiểm soát của máy chủ: máy chủ vẫn nhận COMPLETED từ bất kỳ ai đã đăng nhập.
export type CompletionGate = { answered: number; total: number }

// Chỉ được gắn khi bài đã tải được, mà bài chỉ tải được khi đã đăng nhập (D19). Trang bài đặt key={lessonId} để
// sang bài khác là gắn lại từ đầu. Trạng thái luôn lấy từ máy chủ: mở lại bài đã hoàn thành vẫn nhận COMPLETED.
// doneExtra: phần hiện thêm khi bài đã hoàn thành (kết quả tự kiểm tra, nút "Học tiếp").
export default function LessonProgressControl({
  lessonId,
  gate,
  doneExtra,
  onCompleted,
}: {
  lessonId: number
  gate?: CompletionGate
  doneExtra?: ReactNode
  /** Gọi khi máy chủ đã ghi nhận "hoàn thành" (để nơi khác tải lại số bài đã xong). */
  onCompleted?: () => void
}) {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const reasonId = useId()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    recordProgress(lessonId, 'IN_PROGRESS').then(
      (result) => {
        if (!cancelled) setState(result.status === 'COMPLETED' ? { kind: 'done' } : { kind: 'open' })
      },
      (error: unknown) => {
        if (!cancelled) setState({ kind: 'open-error', unauthorized: isUnauthorized(error) })
      },
    )
    return () => {
      cancelled = true
    }
  }, [lessonId, attempt])

  function retry() {
    setState({ kind: 'loading' })
    setAttempt((n) => n + 1)
  }

  function complete() {
    setState({ kind: 'saving' })
    recordProgress(lessonId, 'COMPLETED').then(
      () => {
        setState({ kind: 'done' })
        onCompleted?.()
      },
      (error: unknown) => setState({ kind: 'save-error', unauthorized: isUnauthorized(error) }),
    )
  }

  if (state.kind === 'done') {
    return (
      <div>
        <p role="status" className="font-medium text-success">
          <span aria-hidden="true">✓ </span>Bạn đã hoàn thành bài này.
        </p>
        {doneExtra}
      </div>
    )
  }

  if (state.kind === 'open-error') {
    return (
      <div role="alert" className="text-sm text-danger">
        <p>{failureText(state.unauthorized, 'Không lưu được tiến độ.')}</p>
        {!state.unauthorized && (
          <button type="button" onClick={retry} className="link mt-2">
            Thử lại
          </button>
        )}
      </div>
    )
  }

  const busy = state.kind === 'loading' || state.kind === 'saving'
  const locked = gate !== undefined && gate.answered < gate.total
  // Lý do chỉ hiện khi đã biết bài chưa hoàn thành (không hiện lúc đang tải, vì lúc đó chưa biết có cần trả lời hay không).
  const showReason = locked && state.kind !== 'loading'
  return (
    <div>
      {state.kind === 'save-error' && (
        <p role="alert" className="mb-2 text-sm text-danger">
          {failureText(state.unauthorized, 'Không ghi nhận được, hãy thử lại.')}
        </p>
      )}
      {showReason && (
        <p id={reasonId} className="mb-2 text-sm text-muted">
          {`Trả lời đủ ${gate.total} câu hỏi tự kiểm tra để hoàn thành bài (đã trả lời ${gate.answered}/${gate.total}, không cần đúng hết).`}
        </p>
      )}
      <button
        type="button"
        disabled={busy || locked}
        aria-busy={busy}
        aria-describedby={showReason ? reasonId : undefined}
        onClick={complete}
        className={PRIMARY}
      >
        Hoàn thành bài
      </button>
    </div>
  )
}
