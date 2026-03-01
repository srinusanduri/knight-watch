import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchGames, fetchQuestions, addQuestion, setReviewFlag } from '../api'
import type { GameSummary, Question } from '../types'

const GAME_COUNTS = [5, 10, 20, 50]

function resultClass(result: string): string {
  if (result.startsWith('Won')) return 'text-green-400'
  if (result.startsWith('Lost')) return 'text-red-400'
  return 'text-yellow-400'
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function Home() {
  const navigate = useNavigate()
  const [games, setGames] = useState<GameSummary[]>([])
  const [count, setCount] = useState(10)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastWeekOnly, setLastWeekOnly] = useState(false)
  const [reviewOnly, setReviewOnly] = useState(false)

  // Quick question state
  const [questionGameId, setQuestionGameId] = useState<string | null>(null)
  const [questionText, setQuestionText] = useState('')
  const [submittingQuestion, setSubmittingQuestion] = useState(false)
  const [recentQuestions, setRecentQuestions] = useState<Question[]>([])
  const [copiedGameId, setCopiedGameId] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError('')
    fetchGames(count)
      .then(setGames)
      .catch(() => setError('Failed to load games'))
      .finally(() => setLoading(false))
  }, [count])

  // Load recent questions on mount
  useEffect(() => {
    fetchQuestions()
      .then(setRecentQuestions)
      .catch(() => {})
  }, [])

  const displayedGames = games.filter((g) => {
    if (lastWeekOnly && g.played_at_ts < Date.now() - 7 * 24 * 60 * 60 * 1000) return false
    if (reviewOnly && !g.review_needed) return false
    return true
  })

  const handleToggleReview = async (gameId: string, currentFlag: boolean) => {
    const newFlag = !currentFlag
    setGames((prev) =>
      prev.map((g) => (g.game_id === gameId ? { ...g, review_needed: newFlag } : g))
    )
    try {
      await setReviewFlag(gameId, newFlag)
    } catch {
      setGames((prev) =>
        prev.map((g) => (g.game_id === gameId ? { ...g, review_needed: currentFlag } : g))
      )
    }
  }

  const handleQuickQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!questionGameId || !questionText.trim()) return

    setSubmittingQuestion(true)
    try {
      const q = await addQuestion(questionGameId, questionText.trim())
      setRecentQuestions((prev) => [q, ...prev])
      setQuestionText('')
      setQuestionGameId(null)
    } catch {
      console.error('Failed to add question')
    } finally {
      setSubmittingQuestion(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Games Dashboard</h2>
          <p className="mt-1 text-sm text-gray-400">Recent games and performance overview</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setLastWeekOnly((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              lastWeekOnly
                ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                : 'border-gray-600 bg-gray-700 text-gray-400 hover:text-gray-200'
            }`}
          >
            Last 7 days
          </button>
          <button
            onClick={() => setReviewOnly((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              reviewOnly
                ? 'border-amber-500 bg-amber-600/20 text-amber-300'
                : 'border-gray-600 bg-gray-700 text-gray-400 hover:text-gray-200'
            }`}
          >
            Review Needed
          </button>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">Show:</label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="rounded-lg border border-gray-600 bg-gray-700 px-3 py-1.5 text-sm text-gray-100 focus:border-blue-500 focus:outline-none"
            >
              {GAME_COUNTS.map((n) => (
                <option key={n} value={n}>{n} games</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Error / Loading */}
      {error && (
        <div className="rounded-lg border border-red-800 bg-red-900/30 px-4 py-3 text-sm text-red-300">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-600 border-t-blue-500" />
        </div>
      ) : (
        <>
          {/* Games table */}
          <div className="rounded-xl border border-gray-700 bg-gray-800">
            <table className="w-full table-auto text-sm">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-800 text-left text-xs uppercase tracking-wider text-gray-400">
                  <th className="whitespace-nowrap px-3 py-3">Time</th>
                  <th className="whitespace-nowrap px-3 py-3">Result</th>
                  <th className="whitespace-nowrap px-3 py-3">Time</th>
                  <th className="whitespace-nowrap px-3 py-3">Opponent</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right">Rating</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right">Moves</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right">ACPL</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right">Blunders</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right">Mistakes</th>
                  <th className="max-w-[200px] px-3 py-3">Opening</th>
                  <th className="whitespace-nowrap px-3 py-3 text-center">Review</th>
                  <th className="whitespace-nowrap px-3 py-3 text-center">Quick Q</th>
                  <th className="whitespace-nowrap px-3 py-3 text-center">PGN</th>
                  <th className="whitespace-nowrap px-3 py-3 text-center">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700/50">
                {displayedGames.map((g) => (
                  <tr
                    key={g.game_id}
                    className={`cursor-pointer transition-colors ${
                      g.review_needed
                        ? 'border-l-4 border-amber-500 bg-amber-900/10 hover:bg-amber-900/20'
                        : 'hover:bg-gray-700/40'
                    }`}
                    onClick={() => navigate(`/game/${g.game_id}`)}
                  >
                    <td className="whitespace-nowrap px-3 py-3 text-gray-300">
                      {formatTime(g.played_at_ts)}
                    </td>
                    <td className={`whitespace-nowrap px-3 py-3 font-medium ${resultClass(g.result)}`}>
                      {g.result}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-gray-300">{g.time_control}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="text-gray-100">{g.opponent}</span>
                      <span className="ml-1 text-gray-500">({g.opponent_rating})</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-gray-300">{g.player_rating}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-gray-300">{g.moves_count}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-gray-300">{g.acpl}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-gray-300">{g.blunders}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-gray-300">{g.mistakes}</td>
                    <td className="max-w-[200px] truncate px-3 py-3 text-gray-400" title={g.opening}>
                      {g.opening}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleToggleReview(g.game_id, g.review_needed)
                        }}
                        className={`transition-colors ${
                          g.review_needed
                            ? 'text-amber-400 hover:text-amber-300'
                            : 'text-gray-600 hover:text-gray-400'
                        }`}
                        title={g.review_needed ? 'Remove review flag' : 'Flag for review'}
                      >
                        {g.review_needed ? (
                          <svg xmlns="http://www.w3.org/2000/svg" className="inline h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                          </svg>
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" className="inline h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                          </svg>
                        )}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setQuestionGameId(questionGameId === g.game_id ? null : g.game_id)
                          setQuestionText('')
                        }}
                        className="rounded px-2 py-1 text-xs text-blue-400 hover:bg-blue-900/30 hover:text-blue-300 transition-colors"
                        title="Add a question about this game"
                      >
                        + Question
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          navigator.clipboard.writeText(g.pgn).then(() => {
                            setCopiedGameId(g.game_id)
                            setTimeout(() => setCopiedGameId(null), 1500)
                          })
                        }}
                        className="text-gray-400 hover:text-gray-200 transition-colors"
                        title="Copy PGN to clipboard"
                      >
                        {copiedGameId === g.game_id ? (
                          <svg xmlns="http://www.w3.org/2000/svg" className="inline h-4 w-4 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" className="inline h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                            <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                          </svg>
                        )}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <a
                        href={g.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-blue-400 hover:text-blue-300 transition-colors"
                        title="View on Lichess"
                      >
                        &#8599;
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Inline quick question form */}
          {questionGameId && (
            <div className="rounded-xl border border-gray-700 bg-gray-800 p-4">
              <p className="mb-2 text-sm text-gray-400">
                Adding question for game vs{' '}
                <span className="text-gray-200">
                  {games.find((g) => g.game_id === questionGameId)?.opponent}
                </span>
              </p>
              <form onSubmit={handleQuickQuestion} className="flex gap-2">
                <input
                  type="text"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="e.g. Why did I lose the pawn on move 15?"
                  className="flex-1 rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  autoFocus
                  disabled={submittingQuestion}
                />
                <button
                  type="submit"
                  disabled={submittingQuestion || !questionText.trim()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submittingQuestion ? 'Adding...' : 'Add'}
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionGameId(null)}
                  className="rounded-lg border border-gray-600 px-3 py-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"
                >
                  Cancel
                </button>
              </form>
            </div>
          )}

          {/* Recent questions */}
          {recentQuestions.length > 0 && (
            <div className="rounded-xl border border-gray-700 bg-gray-800 p-4">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-400">
                Recent Questions
              </h3>
              <ul className="space-y-2">
                {recentQuestions.slice(0, 5).map((q) => (
                  <li key={q.id} className="rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2">
                    <p className="text-sm text-gray-200">{q.text}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      Game: {q.game_id} &middot; {new Date(q.created_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}
