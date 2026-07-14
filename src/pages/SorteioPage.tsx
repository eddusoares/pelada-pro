import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shuffle, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { usePlayers, useCreateMatch } from '@/hooks/useData'
import { usePresence } from '@/hooks/usePresence'
import { useAuth } from '@/hooks/useAuth'
import { sortearTimes, type DraftResult } from '@/lib/sorteio'
import { cn, formatStars } from '@/lib/utils'

export function SorteioPage() {
  const { data: players } = usePlayers()
  const { present } = usePresence()
  const { isAdmin } = useAuth()
  const createMatch = useCreateMatch()
  const navigate = useNavigate()

  const [numTimes, setNumTimes] = useState(2)
  const [result, setResult] = useState<DraftResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const presentes = useMemo(
    () => (players ?? []).filter((p) => p.active && present.has(p.id)),
    [players, present]
  )

  function handleSortear() {
    setError(null)
    setSaveError(null)
    try {
      setResult(sortearTimes(presentes, numTimes))
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : 'Erro no sorteio')
    }
  }

  async function handleSaveMatch() {
    if (!result) return
    setSaveError(null)
    try {
      const match = await createMatch.mutateAsync({
        match_date: new Date().toISOString().slice(0, 10),
        location: null,
        lineup: result.teams.flatMap((t) =>
          t.players.map((p) => ({
            player_id: p.id,
            team_label: t.label,
            rating_used: p.star_rating,
          }))
        ),
      })
      navigate(`/sumula?match=${match.id}`)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao salvar')
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Sorteio</h2>
        <p className="text-sm font-medium text-slate-500">
          {presentes.length} jogador{presentes.length === 1 ? '' : 'es'}{' '}
          confirmado{presentes.length === 1 ? '' : 's'} — marque presença na
          aba Elenco
        </p>
      </div>

      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <span className="font-bold text-slate-700">Número de times</span>
          <div className="flex gap-2">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                onClick={() => setNumTimes(n)}
                className={cn(
                  'h-11 w-11 rounded-xl border-2 text-lg font-bold transition-colors',
                  numTimes === n
                    ? 'border-field-600 bg-field-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600'
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {result && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {result.teams.map((team) => (
              <Card key={team.label}>
                <CardHeader className="pb-1">
                  <CardTitle className="flex items-center justify-between text-base">
                    {team.label}
                  </CardTitle>
                  <div className="flex gap-1.5">
                    <Badge className="bg-field-100 text-field-800">
                      Σ {formatStars(team.totalRating)}
                    </Badge>
                    <Badge>média {formatStars(team.avgRating)}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5">
                    {team.players.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span
                          className={cn(
                            'truncate font-semibold text-slate-800',
                            p.position === 'goleiro' && 'text-amber-700'
                          )}
                        >
                          {p.position === 'goleiro' && '🧤 '}
                          {p.name}
                        </span>
                        <span className="shrink-0 font-bold text-slate-500">
                          {formatStars(p.star_rating)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>

          <p className="text-center text-sm font-medium text-slate-500">
            Diferença máx. entre times:{' '}
            <span className="font-bold text-slate-700">
              {formatStars(result.maxDiff)}
            </span>{' '}
            · desvio padrão {formatStars(result.stdDev)}
          </p>

          {saveError && (
            <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
              {saveError}
            </p>
          )}
        </>
      )}

      <div className="fixed inset-x-0 bottom-16 z-10 mx-auto max-w-2xl px-4 pb-3">
        <div className="flex gap-2">
          <Button
            size="lg"
            className="flex-1 shadow-lg"
            onClick={handleSortear}
            disabled={presentes.length < numTimes}
          >
            <Shuffle size={22} />
            {result ? 'Sortear de novo' : 'Sortear times'}
          </Button>
          {result && isAdmin && (
            <Button
              size="lg"
              variant="outline"
              className="shadow-lg"
              onClick={() => void handleSaveMatch()}
              disabled={createMatch.isPending}
            >
              <Save size={22} />
              {createMatch.isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
