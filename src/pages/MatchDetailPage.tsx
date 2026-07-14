import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Trophy } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useMatch, useMatchPlayers } from '@/hooks/useData'
import { formatDate, formatStars } from '@/lib/utils'
import { useMemo } from 'react'

export function MatchDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: match, isLoading } = useMatch(id)
  const { data: lineup } = useMatchPlayers(id)

  const teams = useMemo(() => {
    const map = new Map<string, NonNullable<typeof lineup>>()
    for (const mp of lineup ?? []) {
      const label = mp.team_label ?? 'Sem time'
      if (!map.has(label)) map.set(label, [])
      map.get(label)!.push(mp)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [lineup])

  if (isLoading) return <p className="text-slate-500">Carregando…</p>
  if (!match) return <p className="text-slate-500">Partida não encontrada.</p>

  const scores = match.score_json?.teams

  return (
    <div className="space-y-4">
      <Link
        to="/partidas"
        className="inline-flex items-center gap-1 text-sm font-semibold text-field-700"
      >
        <ArrowLeft size={16} /> Partidas
      </Link>

      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          {formatDate(match.match_date)}
        </h2>
        {match.location && (
          <p className="flex items-center gap-1 text-sm font-medium text-slate-500">
            <MapPin size={14} /> {match.location}
          </p>
        )}
      </div>

      {scores && (
        <Card>
          <CardContent className="flex items-center justify-center gap-6 p-5">
            {Object.entries(scores).map(([label, goals], i, arr) => (
              <div key={label} className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-500">{label}</p>
                  <p className="text-4xl font-extrabold text-slate-900">
                    {goals}
                  </p>
                </div>
                {i < arr.length - 1 && (
                  <span className="text-2xl font-bold text-slate-300">×</span>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {teams.map(([label, members]) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle className="text-base">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {[...members]
                  .sort(
                    (a, b) =>
                      (b.performance_rating ?? 0) - (a.performance_rating ?? 0)
                  )
                  .map((mp) => (
                    <li
                      key={mp.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <Link
                        to={`/jogador/${mp.player_id}`}
                        className="flex min-w-0 items-center gap-1.5 truncate font-semibold text-slate-800"
                      >
                        {mp.is_mvp && (
                          <Trophy size={16} className="shrink-0 text-amber-500" />
                        )}
                        {mp.players.name}
                      </Link>
                      {mp.performance_rating != null && (
                        <Badge className="bg-field-100 text-base font-extrabold text-field-800">
                          {formatStars(mp.performance_rating)}
                        </Badge>
                      )}
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
