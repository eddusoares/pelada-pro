import { Link } from 'react-router-dom'
import { ChevronRight, MapPin } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useMatches } from '@/hooks/useData'
import { formatDate } from '@/lib/utils'
import type { Match } from '@/lib/types'

function scoreLabel(match: Match): string | null {
  const teams = match.score_json?.teams
  if (!teams) return null
  return Object.entries(teams)
    .map(([, goals]) => goals)
    .join(' × ')
}

const STATUS_LABEL: Record<Match['status'], string> = {
  scheduled: 'Agendada',
  drafted: 'Escalada',
  finished: 'Finalizada',
}

export function MatchesPage() {
  const { data: matches, isLoading, error } = useMatches()

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-extrabold text-slate-900">Partidas</h2>

      {isLoading && <p className="text-slate-500">Carregando…</p>}
      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
          Erro ao carregar: {error.message}
        </p>
      )}

      <ul className="space-y-2">
        {(matches ?? []).map((m) => {
          const score = scoreLabel(m)
          return (
            <li key={m.id}>
              <Link to={`/partidas/${m.id}`}>
                <Card className="transition-colors hover:border-field-400">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900">
                        {formatDate(m.match_date)}
                      </p>
                      {m.location && (
                        <p className="flex items-center gap-1 text-sm text-slate-500">
                          <MapPin size={14} /> {m.location}
                        </p>
                      )}
                    </div>
                    {score && (
                      <span className="text-2xl font-extrabold text-slate-900">
                        {score}
                      </span>
                    )}
                    <Badge
                      className={
                        m.status === 'finished'
                          ? 'bg-field-100 text-field-800'
                          : 'bg-amber-100 text-amber-800'
                      }
                    >
                      {STATUS_LABEL[m.status]}
                    </Badge>
                    <ChevronRight size={20} className="shrink-0 text-slate-300" />
                  </CardContent>
                </Card>
              </Link>
            </li>
          )
        })}
      </ul>

      {!isLoading && !error && (matches ?? []).length === 0 && (
        <p className="py-8 text-center text-slate-500">
          Nenhuma partida registrada ainda.
        </p>
      )}
    </div>
  )
}
