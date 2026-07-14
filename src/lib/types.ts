export type Position = 'goleiro' | 'zagueiro' | 'meio' | 'atacante'

export type MatchStatus = 'scheduled' | 'drafted' | 'finished'

export interface Player {
  id: string
  name: string
  photo_url: string | null
  position: Position | null
  star_rating: number
  matches_played: number
  active: boolean
  created_at: string
}

export interface MatchScore {
  teams: Record<string, number> // ex.: { "Time A": 3, "Time B": 2 }
}

export interface Match {
  id: string
  match_date: string
  location: string | null
  status: MatchStatus
  score_json: MatchScore | null
  admin_id: string | null
  created_at: string
}

export interface MatchPlayer {
  id: string
  match_id: string
  player_id: string
  team_label: string | null
  present: boolean
  rating_used: number | null
  performance_rating: number | null
  goals: number
  assists: number
  is_mvp: boolean
}

export interface RatingHistoryEntry {
  id: string
  player_id: string
  match_id: string
  rating_before: number | null
  rating_after: number | null
  performance_rating: number | null
  created_at: string
}

export const POSITION_LABELS: Record<Position, string> = {
  goleiro: 'Goleiro',
  zagueiro: 'Zagueiro',
  meio: 'Meio',
  atacante: 'Atacante',
}
