export interface GameSummary {
  game_id: string
  url: string
  played_at: string
  played_at_ts: number
  time_control: string
  speed: string
  variant: string
  rated: boolean
  opening: string
  side: string
  player_rating: number | string
  opponent: string
  opponent_rating: number | string
  result: string
  status: string
  moves_count: number
  pgn: string
  acpl: number | string
  inaccuracies: number | string
  mistakes: number | string
  blunders: number | string
  review_needed: boolean
}

export interface Question {
  id: string
  game_id: string
  text: string
  created_at: string
}
