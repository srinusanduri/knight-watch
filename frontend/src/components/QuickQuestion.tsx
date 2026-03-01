import { useState } from 'react'
import { addQuestion } from '../api'
import type { Question } from '../types'

interface Props {
  gameId: string
  onAdded: (q: Question) => void
}

export default function QuickQuestion({ gameId, onAdded }: Props) {
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return

    setSubmitting(true)
    try {
      const q = await addQuestion(gameId, trimmed)
      onAdded(q)
      setText('')
    } catch (err) {
      console.error('Failed to add question:', err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask a question about this game..."
        className="flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        disabled={submitting}
      />
      <button
        type="submit"
        disabled={submitting || !text.trim()}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {submitting ? 'Adding...' : 'Add'}
      </button>
    </form>
  )
}
