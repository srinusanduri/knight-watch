import { deleteQuestion } from '../api'
import type { Question } from '../types'

interface Props {
  questions: Question[]
  onDeleted: (id: string) => void
}

export default function QuestionList({ questions, onDeleted }: Props) {
  const handleDelete = async (id: string) => {
    try {
      await deleteQuestion(id)
      onDeleted(id)
    } catch (err) {
      console.error('Failed to delete question:', err)
    }
  }

  if (questions.length === 0) {
    return <p className="text-sm text-gray-500 italic">No questions yet.</p>
  }

  return (
    <ul className="space-y-2">
      {questions.map((q) => (
        <li
          key={q.id}
          className="flex items-start justify-between gap-3 rounded-lg border border-gray-700 bg-gray-800/50 px-3 py-2"
        >
          <div className="flex-1">
            <p className="text-sm text-gray-200">{q.text}</p>
            <p className="mt-1 text-xs text-gray-500">{new Date(q.created_at).toLocaleString()}</p>
          </div>
          <button
            onClick={() => handleDelete(q.id)}
            className="text-gray-500 hover:text-red-400 transition-colors text-sm shrink-0"
            title="Delete question"
          >
            &#x2715;
          </button>
        </li>
      ))}
    </ul>
  )
}
