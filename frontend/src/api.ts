import type { GameSummary, Question } from './types'

export async function fetchGames(count: number = 10): Promise<GameSummary[]> {
  const resp = await fetch(`/api/games?n=${count}`)
  if (!resp.ok) throw new Error('Failed to fetch games')
  return resp.json()
}

export async function fetchGame(gameId: string): Promise<GameSummary> {
  const resp = await fetch(`/api/game/${gameId}`)
  if (!resp.ok) throw new Error('Failed to fetch game')
  return resp.json()
}

export async function fetchQuestions(gameId?: string): Promise<Question[]> {
  const url = gameId ? `/api/questions?game_id=${gameId}` : '/api/questions'
  const resp = await fetch(url)
  if (!resp.ok) throw new Error('Failed to fetch questions')
  return resp.json()
}

export async function addQuestion(gameId: string, text: string): Promise<Question> {
  const resp = await fetch('/api/questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game_id: gameId, text }),
  })
  if (!resp.ok) throw new Error('Failed to add question')
  return resp.json()
}

export async function deleteQuestion(questionId: string): Promise<void> {
  const resp = await fetch(`/api/questions/${questionId}`, { method: 'DELETE' })
  if (!resp.ok) throw new Error('Failed to delete question')
}

export async function setReviewFlag(gameId: string, flagged: boolean): Promise<void> {
  const resp = await fetch(`/api/game/${gameId}/review`, {
    method: flagged ? 'PUT' : 'DELETE',
  })
  if (!resp.ok) throw new Error('Failed to update review flag')
}
