import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import { SECONDARY } from './buttons'
import type { QuizQuestion } from './lessonActivities'

export type QuizStatus = { answered: number; total: number }

type Props = {
  questions: readonly QuizQuestion[]
  /** Báo cho trang bài biết đã trả lời bao nhiêu câu (để quyết định bật nút "Hoàn thành bài"). */
  onStatusChange?: (status: QuizStatus) => void
  /** Báo số câu đúng hiện tại (để trang bài hiện kết quả sau khi hoàn thành). */
  onScoreChange?: (correct: number) => void
  /** Có thì câu làm sai hiện nút "Hỏi trợ lý về câu này", truyền câu hỏi điền sẵn. */
  onAsk?: (text: string) => void
}

// Câu hỏi điền sẵn cho trợ lý (người học còn sửa được trước khi gửi). Giữ dưới 400 ký tự để vừa giới hạn 500 ký tự
// của một câu hỏi sau khi trợ lý kèm tên bài: đề cắt ngắn, mỗi lựa chọn cũng cắt.
const MAX_ASK_PROMPT = 150
const MAX_ASK_OPTION = 80
function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}
function askText(question: QuizQuestion, picked: number): string {
  return `Mình chọn "${clip(question.options[picked], MAX_ASK_OPTION)}" cho câu: ${clip(question.prompt, MAX_ASK_PROMPT)} Vì sao đáp án đúng là "${clip(question.options[question.answer], MAX_ASK_OPTION)}"?`
}

// Một câu hỏi: người học chọn một phương án rồi bấm "Kiểm tra". Kiểm ngay trên trình duyệt; máy chủ không biết gì về
// kết quả. Dùng fieldset + radio gốc nên bàn phím (Tab, mũi tên, Space) và trình đọc màn hình chạy sẵn.
function Question({
  index,
  question,
  checked,
  onCheck,
  onAsk,
}: {
  index: number
  question: QuizQuestion
  /** Lựa chọn đã kiểm (khóa lại), hoặc undefined nếu chưa kiểm. */
  checked: number | undefined
  onCheck: (choice: number) => void
  /** Có thì câu làm sai hiện nút "Hỏi trợ lý"; nút chỉ điền sẵn câu hỏi, không tự gửi. */
  onAsk?: (text: string) => void
}) {
  const name = useId()
  const [selected, setSelected] = useState<number | null>(null)
  const done = checked !== undefined
  const correct = done && checked === question.answer

  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-card sm:p-5">
      {/* Khung vẽ ở div ngoài: legend của fieldset có viền sẽ đè lên đường viền trên. */}
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-1 w-full p-0 font-semibold leading-snug">
          <span className="text-muted">Câu {index + 1}. </span>
          {question.prompt}
        </legend>
        <div className="mt-2 space-y-2">
          {question.options.map((option, choice) => {
            const isAnswer = done && choice === question.answer
            const isWrongPick = done && choice === checked && !correct
            const tone = isAnswer
              ? 'border-success bg-success-soft'
              : isWrongPick
                ? 'border-danger bg-danger-soft'
                : 'border-line hover:border-line-strong'
            return (
              <label key={choice} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${tone}`}>
                <input
                  type="radio"
                  name={name}
                  value={choice}
                  checked={(done ? checked : selected) === choice}
                  disabled={done}
                  onChange={() => setSelected(choice)}
                  className="mt-1 size-4 shrink-0 accent-accent"
                />
                <span className="min-w-0 flex-1">
                  {isAnswer && (
                    <span aria-hidden="true" className="mr-1 font-bold text-success">
                      ✓
                    </span>
                  )}
                  {isWrongPick && (
                    <span aria-hidden="true" className="mr-1 font-bold text-danger">
                      ✗
                    </span>
                  )}
                  {option}
                </span>
              </label>
            )
          })}
        </div>
        {!done && (
          <button
            type="button"
            disabled={selected === null}
            onClick={() => selected !== null && onCheck(selected)}
            className={`${SECONDARY} mt-3`}
          >
            Kiểm tra
          </button>
        )}
        {/* Vùng thông báo có sẵn từ đầu và để trống: nội dung chèn vào sau mới được trình đọc màn hình đọc lên. */}
        <div role="status" className="mt-3 empty:hidden">
          {done && (
            <div
              className={`rounded-lg border px-3 py-2 ${correct ? 'border-success/40 bg-success-soft' : 'border-danger/40 bg-danger-soft'}`}
            >
              <p className={`font-semibold ${correct ? 'text-success' : 'text-danger'}`}>
                {correct ? '✓ Đúng' : '✗ Chưa đúng'}
                {!correct && <span className="font-normal text-ink">{`. Đáp án đúng: ${question.options[question.answer]}`}</span>}
              </p>
              <p className="mt-1 text-sm">{question.explanation}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <Link to={`#${question.sectionId}`} className="link">
                  Xem lại mục này
                </Link>
                {!correct && onAsk && (
                  <button type="button" onClick={() => onAsk(askText(question, checked))} className="link">
                    Hỏi trợ lý về câu này
                  </button>
                )}
              </p>
            </div>
          )}
        </div>
      </fieldset>
    </div>
  )
}

// Id muc-kiem-tra-nhanh trùng id mà tiêu đề "Kiểm tra nhanh" của Markdown từng có: trích dẫn của trợ lý AI vẫn trỏ được tới đây.
export default function LessonQuiz({ questions, onStatusChange, onScoreChange, onAsk }: Props) {
  // Chỉ số lựa chọn đã kiểm, theo mã câu. "Làm lại" đổi round để mọi câu dựng lại từ đầu (xóa cả lựa chọn chưa kiểm).
  const [results, setResults] = useState<Record<string, number>>({})
  const [round, setRound] = useState(0)
  const total = questions.length
  const answered = questions.filter((q) => results[q.id] !== undefined).length
  const correctCount = questions.filter((q) => results[q.id] === q.answer).length

  useEffect(() => {
    onStatusChange?.({ answered, total })
  }, [answered, total, onStatusChange])

  useEffect(() => {
    onScoreChange?.(correctCount)
  }, [correctCount, onScoreChange])

  function reset() {
    setResults({})
    setRound((n) => n + 1)
  }

  return (
    <section id="muc-kiem-tra-nhanh" aria-labelledby="tu-kiem-tra" className="mt-12 scroll-mt-24 border-t border-line pt-8">
      <h2 id="tu-kiem-tra" className="text-2xl font-bold tracking-tight">
        Tự kiểm tra
      </h2>
      <p className="mt-1 text-sm text-muted">
        {total} câu hỏi trắc nghiệm để bạn tự soát lại bài. Kết quả chỉ hiện trên máy của bạn, không tính điểm.
      </p>
      <div className="mt-4 space-y-4">
        {questions.map((question, index) => (
          <Question
            key={`${round}-${question.id}`}
            index={index}
            question={question}
            checked={results[question.id]}
            onCheck={(choice) => setResults((current) => ({ ...current, [question.id]: choice }))}
            onAsk={onAsk}
          />
        ))}
      </div>
      {answered > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          {answered === total && (
            <div role="status">
              <p className="text-lg font-bold">{`Đúng ${correctCount}/${total}`}</p>
              {correctCount < total && <p className="text-sm text-muted">Xem lại mục gợi ý ở những câu chưa đúng.</p>}
            </div>
          )}
          <button type="button" onClick={reset} className={SECONDARY}>
            Làm lại
          </button>
        </div>
      )}
    </section>
  )
}
