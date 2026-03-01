import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { fetchGame, fetchQuestions, setReviewFlag } from '../api'
import type { GameSummary, Question } from '../types'
import QuickQuestion from '../components/QuickQuestion'
import QuestionList from '../components/QuestionList'

function resultBadgeClass(result: string): string {
  if (result.startsWith('Won')) return 'bg-green-900/50 text-green-300 border-green-700'
  if (result.startsWith('Lost')) return 'bg-red-900/50 text-red-300 border-red-700'
  return 'bg-yellow-900/50 text-yellow-300 border-yellow-700'
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-4">
      <p className="text-xs uppercase tracking-wider text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-gray-100">{value}</p>
    </div>
  )
}

export default function GameDetail() {
  const { gameId } = useParams<{ gameId: string }>()
  const [game, setGame] = useState<GameSummary | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!gameId) return
    setLoading(true)
    setError('')
    Promise.all([
      fetchGame(gameId),
      fetchQuestions(gameId).catch(() => [] as Question[]),
    ])
      .then(([g, q]) => {
        setGame(g)
        setQuestions(q)
      })
      .catch(() => setError('Failed to load game'))
      .finally(() => setLoading(false))
  }, [gameId])

  const handleToggleReview = async () => {
    if (!game) return
    const newFlag = !game.review_needed
    setGame({ ...game, review_needed: newFlag })
    try {
      await setReviewFlag(game.game_id, newFlag)
    } catch {
      setGame({ ...game, review_needed: !newFlag })
    }
  }

  const handleCopyPgn = () => {
    if (!game?.pgn) return
    navigator.clipboard.writeText(game.pgn).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-600 border-t-blue-500" />
      </div>
    )
  }

  if (error || !game) {
    return (
      <div className="space-y-4">
        <Link to="/" className="text-sm text-blue-400 hover:text-blue-300">&larr; Back to Dashboard</Link>
        <div className="rounded-lg border border-red-800 bg-red-900/30 px-4 py-3 text-sm text-red-300">
          {error || 'Game not found'}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link to="/" className="inline-block text-sm text-blue-400 hover:text-blue-300 transition-colors">
        &larr; Back to Dashboard
      </Link>

      {/* Game header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-white">
              vs {game.opponent}
              <span className="ml-2 text-lg text-gray-500">({game.opponent_rating})</span>
            </h2>
            <span className={`rounded-full border px-3 py-0.5 text-sm font-medium ${resultBadgeClass(game.result)}`}>
              {game.result}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-400">
            {new Date(game.played_at_ts).toLocaleString()} &middot; {game.time_control} ({game.speed})
            {game.rated ? ' &middot; Rated' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
          >
            View on Lichess &#8599;
          </a>
          {game.pgn && (
            <button
              onClick={handleCopyPgn}
              className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
            >
              {copied ? 'Copied!' : 'Copy PGN'}
            </button>
          )}
          <button
            onClick={handleToggleReview}
            className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
              game.review_needed
                ? 'border-amber-500 bg-amber-600/20 text-amber-300 hover:bg-amber-600/30'
                : 'border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white'
            }`}
          >
            {game.review_needed ? 'Review Requested' : 'Request Review'}
          </button>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Side" value={game.side.charAt(0).toUpperCase() + game.side.slice(1)} />
        <StatCard label="Rating" value={game.player_rating} />
        <StatCard label="Moves" value={game.moves_count} />
        <StatCard label="ACPL" value={game.acpl} />
        <StatCard label="Blunders" value={game.blunders} />
        <StatCard label="Mistakes" value={game.mistakes} />
      </div>

      {/* Details cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Game info */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-5">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-400">Game Information</h3>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Opening</dt>
              <dd className="text-gray-200">{game.opening}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Variant</dt>
              <dd className="text-gray-200">{game.variant}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Inaccuracies</dt>
              <dd className="text-gray-200">{game.inaccuracies}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Mistakes</dt>
              <dd className="text-gray-200">{game.mistakes}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Blunders</dt>
              <dd className="text-gray-200">{game.blunders}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Status</dt>
              <dd className="text-gray-200">{game.status}</dd>
            </div>
          </dl>
        </div>

        {/* Questions / Notes */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-5">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-400">
            Questions &amp; Notes
          </h3>
          <div className="mb-4">
            <QuickQuestion
              gameId={game.game_id}
              onAdded={(q) => setQuestions((prev) => [q, ...prev])}
            />
          </div>
          <QuestionList
            questions={questions}
            onDeleted={(id) => setQuestions((prev) => prev.filter((q) => q.id !== id))}
          />
        </div>
      </div>
    </div>
  )
}
