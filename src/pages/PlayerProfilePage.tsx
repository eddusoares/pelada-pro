import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { StarRating } from '@/components/StarRating'
import {
  usePlayer,
  usePlayerMatchHistory,
  usePlayerRatingHistory,
} from '@/hooks/useData'
import { POSITION_LABELS } from '@/lib/types'
import { formatDate, formatStars } from '@/lib/utils'

export function PlayerProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { data: player, isLoading } = usePlayer(id)
  const { data: ratingHistory } = usePlayerRatingHistory(id)
  const { data: matchHistory } = usePlayerMatchHistory(id)

  const chartData = useMemo(() => {
    if (!player) return []
    const entries = (ratingHistory ?? []).map((h, i) => ({
      label: `J${i + 1}`,
      nota: Number(h.rating_after),
    }))
    const first = ratingHistory?.[0]
    return [
      { label: 'Início', nota: Number(first?.rating_before ?? player.star_rating) },
      ...entries,
    ]
  }, [ratingHistory, player])

  const sortedMatches = useMemo(
    () =>
      [...(matchHistory ?? [])].sort((a, b) =>
        b.matches.match_date.localeCompare(a.matches.match_date)
      ),
    [matchHistory]
  )

  if (isLoading) return <p className="text-slate-500">Carregando…</p>
  if (!player) return <p className="text-slate-500">Jogador não encontrado.</p>

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-sm font-semibold text-field-700"
      >
        <ArrowLeft size={16} /> Elenco
      </Link>

      {/* Card de jogador "gamificado", sobre fundo claro */}
      <Card className="border-field-200 bg-gradient-to-br from-white to-field-50">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-field-600 text-3xl font-extrabold text-white">
            {player.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-extrabold text-slate-900">
              {player.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {player.position && (
                <Badge>{POSITION_LABELS[player.position]}</Badge>
              )}
              <Badge>
                {player.matches_played} jogo
                {player.matches_played === 1 ? '' : 's'}
              </Badge>
              {!player.active && (
                <Badge className="bg-red-100 text-red-700">Inativo</Badge>
              )}
            </div>
          </div>
          <div className="text-center">
            <p className="text-4xl font-extrabold text-field-700">
              {formatStars(player.star_rating)}
            </p>
            <StarRating rating={player.star_rating} size={14} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Evolução da nota</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length > 1 ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fontWeight: 600 }}
                    stroke="#94a3b8"
                  />
                  <YAxis
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tick={{ fontSize: 11, fontWeight: 600 }}
                    stroke="#94a3b8"
                  />
                  <Tooltip
                    formatter={(v) => [formatStars(Number(v)), 'Nota']}
                  />
                  <Line
                    type="monotone"
                    dataKey="nota"
                    stroke="#16a34a"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#16a34a' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-slate-500">
              A evolução aparece aqui após a primeira súmula.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Partidas</CardTitle>
        </CardHeader>
        <CardContent>
          {sortedMatches.length === 0 ? (
            <p className="py-2 text-center text-sm text-slate-500">
              Nenhuma partida registrada.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {sortedMatches.map((mp) => (
                <li key={mp.id}>
                  <Link
                    to={`/partidas/${mp.match_id}`}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {formatDate(mp.matches.match_date)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {mp.team_label ?? ''}
                        {mp.matches.location ? ` · ${mp.matches.location}` : ''}
                      </p>
                    </div>
                    {mp.performance_rating != null && (
                      <Badge className="bg-field-100 text-base font-extrabold text-field-800">
                        {formatStars(mp.performance_rating)}
                      </Badge>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
