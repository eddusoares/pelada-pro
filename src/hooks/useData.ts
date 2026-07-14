import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type {
  Match,
  MatchPlayer,
  Player,
  RatingHistoryEntry,
} from '@/lib/types'

async function unwrap<T>(promise: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await promise
  if (error) throw new Error(error.message)
  return data as T
}

// ------------------------------------------------------------------
// players
// ------------------------------------------------------------------
export function usePlayers() {
  return useQuery({
    queryKey: ['players'],
    queryFn: () =>
      unwrap<Player[]>(
        supabase.from('players').select('*').order('name')
      ),
  })
}

export function usePlayer(id: string | undefined) {
  return useQuery({
    queryKey: ['players', id],
    enabled: Boolean(id),
    queryFn: () =>
      unwrap<Player>(
        supabase.from('players').select('*').eq('id', id!).single()
      ),
  })
}

export interface PlayerInput {
  name: string
  position: Player['position']
  star_rating: number
  photo_url?: string | null
  active?: boolean
}

export function useSavePlayer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: PlayerInput & { id?: string }) => {
      const { id, ...fields } = input
      if (id) {
        return unwrap<Player>(
          supabase.from('players').update(fields).eq('id', id).select().single()
        )
      }
      return unwrap<Player>(
        supabase.from('players').insert(fields).select().single()
      )
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['players'] }),
  })
}

// ------------------------------------------------------------------
// matches
// ------------------------------------------------------------------
export function useMatches() {
  return useQuery({
    queryKey: ['matches'],
    queryFn: () =>
      unwrap<Match[]>(
        supabase
          .from('matches')
          .select('*')
          .order('match_date', { ascending: false })
          .order('created_at', { ascending: false })
      ),
  })
}

export function useMatch(id: string | undefined) {
  return useQuery({
    queryKey: ['matches', id],
    enabled: Boolean(id),
    queryFn: () =>
      unwrap<Match>(
        supabase.from('matches').select('*').eq('id', id!).single()
      ),
  })
}

export function useMatchPlayers(matchId: string | undefined) {
  return useQuery({
    queryKey: ['match_players', matchId],
    enabled: Boolean(matchId),
    queryFn: () =>
      unwrap<(MatchPlayer & { players: Player })[]>(
        supabase
          .from('match_players')
          .select('*, players(*)')
          .eq('match_id', matchId!)
      ),
  })
}

export function usePlayerMatchHistory(playerId: string | undefined) {
  return useQuery({
    queryKey: ['player_history', playerId],
    enabled: Boolean(playerId),
    queryFn: () =>
      unwrap<(MatchPlayer & { matches: Match })[]>(
        supabase
          .from('match_players')
          .select('*, matches(*)')
          .eq('player_id', playerId!)
          .not('performance_rating', 'is', null)
      ),
  })
}

export function usePlayerRatingHistory(playerId: string | undefined) {
  return useQuery({
    queryKey: ['rating_history', playerId],
    enabled: Boolean(playerId),
    queryFn: () =>
      unwrap<RatingHistoryEntry[]>(
        supabase
          .from('player_rating_history')
          .select('*')
          .eq('player_id', playerId!)
          .order('created_at')
      ),
  })
}

// ------------------------------------------------------------------
// criação de partida com escalação (após o sorteio)
// ------------------------------------------------------------------
export interface CreateMatchInput {
  match_date: string
  location: string | null
  lineup: Array<{ player_id: string; team_label: string; rating_used: number }>
}

export function useCreateMatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateMatchInput) => {
      const match = await unwrap<Match>(
        supabase
          .from('matches')
          .insert({
            match_date: input.match_date,
            location: input.location,
            status: 'drafted',
          })
          .select()
          .single()
      )
      await unwrap(
        supabase.from('match_players').insert(
          input.lineup.map((l) => ({
            match_id: match.id,
            player_id: l.player_id,
            team_label: l.team_label,
            rating_used: l.rating_used,
            present: true,
          }))
        )
      )
      return match
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['matches'] })
      qc.invalidateQueries({ queryKey: ['match_players'] })
    },
  })
}

export function useInvalidateAfterSumula() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['matches'] })
    qc.invalidateQueries({ queryKey: ['match_players'] })
    qc.invalidateQueries({ queryKey: ['players'] })
    qc.invalidateQueries({ queryKey: ['rating_history'] })
    qc.invalidateQueries({ queryKey: ['player_history'] })
  }
}
