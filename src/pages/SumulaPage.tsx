import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CloudOff, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  useInvalidateAfterSumula,
  useMatches,
  useMatchPlayers,
} from '@/hooks/useData'
import { useAuth } from '@/hooks/useAuth'
import { enqueueSumula, submitSumula } from '@/lib/offline-queue'
import { novaNotaGeral } from '@/lib/rating'
import { cn, formatDate, formatStars } from '@/lib/utils'

export function SumulaPage() {
  const { isAdmin } = useAuth()
  const { data: matches } = useMatches()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const invalidate = useInvalidateAfterSumula()

  const openMatches = useMemo(
    () => (matches ?? []).filter((m) => m.status !== 'finished'),
    [matches]
  )
  const matchId = searchParams.get('match') ?? openMatches[0]?.id
  const match = openMatches.find((m) => m.id === matchId)

  const { data: lineup } = useMatchPlayers(match?.id)

  const teams = useMemo(() => {
    const map = new Map<string, NonNullable<typeof lineup>>()
    for (const mp of lineup ?? []) {
      const label = mp.team_label ?? 'Sem time'
      if (!map.has(label)) map.set(label, [])
      map.get(label)!.push(mp)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [lineup])

  const [scores, setScores] = useState<Record<string, string>>({})
  const [ratings, setRatings] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{
    kind: 'error' | 'queued'
    message: string
  } | null>(null)

  // valores padrão quando a escalação carrega
  useEffect(() => {
    if (!lineup) return
    setRatings((prev) => {
      const next = { ...prev }
      for (const mp of lineup) {
        if (!(mp.player_id in next)) next[mp.player_id] = 6
      }
      return next
    })
  }, [lineup])

  if (!isAdmin) {
    return (
      <div className="py-12 text-center text-slate-500">
        <p className="font-semibold">Súmula é restrita ao administrador.</p>
        <p className="text-sm">Entre com a conta admin para registrar o jogo.</p>
      </div>
    )
  }

  if (!match) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-extrabold text-slate-900">Súmula</h2>
        <p className="py-8 text-center text-slate-500">
          Nenhuma partida aberta. Salve um sorteio na aba Sorteio para criar a
          escalação do jogo.
        </p>
      </div>
    )
  }

  async function handleSave() {
    if (!match || !lineup) return
    setSaving(true)
    setFeedback(null)
    const payload = {
      matchId: match.id,
      score: {
        teams: Object.fromEntries(
          teams.map(([label]) => [label, Number(scores[label] ?? 0)])
        ),
      },
      performances: lineup.map((mp) => ({
        player_id: mp.player_id,
        performance_rating: ratings[mp.player_id] ?? 6,
        goals: 0,
        assists: 0,
        is_mvp: false,
      })),
    }
    try {
      await submitSumula(payload)
      invalidate()
      navigate(`/partidas/${match.id}`)
    } catch (err) {
      if (!navigator.onLine || (err instanceof Error && /fetch|network/i.test(err.message))) {
        enqueueSumula(payload)
        setFeedback({
          kind: 'queued',
          message:
            'Sem conexão — súmula salva no aparelho. Será enviada automaticamente quando a internet voltar.',
        })
      } else {
        setFeedback({
          kind: 'error',
          message: err instanceof Error ? err.message : 'Erro ao salvar',
        })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Súmula</h2>
        <p className="text-sm font-medium text-slate-500">
          {formatDate(match.match_date)}
          {match.location ? ` · ${match.location}` : ''}
        </p>
      </div>

      {openMatches.length > 1 && (
        <select
          className="h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 font-semibold focus-visible:border-field-600 focus-visible:outline-none"
          value={match.id}
          onChange={(e) => setSearchParams({ match: e.target.value })}
        >
          {openMatches.map((m) => (
            <option key={m.id} value={m.id}>
              {formatDate(m.match_date)} {m.location ?? ''}
            </option>
          ))}
        </select>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Placar</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3">
          {teams.map(([label]) => (
            <div key={label}>
              <Label htmlFor={`score-${label}`}>{label}</Label>
              <Input
                id={`score-${label}`}
                type="number"
                min={0}
                inputMode="numeric"
                className="text-center text-2xl font-extrabold"
                value={scores[label] ?? ''}
                placeholder="0"
                onChange={(e) =>
                  setScores({ ...scores, [label]: e.target.value })
                }
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {teams.map(([label, members]) => (
        <Card key={label}>
          <CardHeader>
            <CardTitle>{label}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {members.map((mp) => {
              const value = ratings[mp.player_id] ?? 6
              const preview = novaNotaGeral(
                mp.players.star_rating,
                value,
                mp.players.matches_played
              )
              return (
                <div key={mp.id}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-bold text-slate-800">
                      {mp.players.name}
                    </span>
                    <span className="rounded-lg bg-field-600 px-2.5 py-0.5 text-lg font-extrabold text-white">
                      {value.toFixed(1)}
                    </span>
                  </div>
                  <Slider
                    min={1}
                    max={10}
                    step={0.5}
                    value={value}
                    aria-label={`Nota de ${mp.players.name}`}
                    onChange={(e) =>
                      setRatings({
                        ...ratings,
                        [mp.player_id]: Number(e.target.value),
                      })
                    }
                  />
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Geral: {formatStars(mp.players.star_rating)} →{' '}
                    <span
                      className={cn(
                        'font-bold',
                        preview > mp.players.star_rating
                          ? 'text-field-700'
                          : preview < mp.players.star_rating
                            ? 'text-red-600'
                            : 'text-slate-600'
                      )}
                    >
                      {formatStars(preview)}
                    </span>
                  </p>
                </div>
              )
            })}
          </CardContent>
        </Card>
      ))}

      {feedback && (
        <p
          className={cn(
            'flex items-start gap-2 rounded-xl p-3 text-sm font-medium',
            feedback.kind === 'queued'
              ? 'bg-blue-50 text-blue-800'
              : 'bg-red-50 text-red-700'
          )}
        >
          {feedback.kind === 'queued' && <CloudOff size={18} className="mt-0.5 shrink-0" />}
          {feedback.message}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-16 z-10 mx-auto max-w-2xl px-4 pb-3">
        <Button
          size="lg"
          className="w-full shadow-lg"
          onClick={() => void handleSave()}
          disabled={saving || !lineup?.length}
        >
          <Save size={22} />
          {saving ? 'Salvando…' : 'Salvar súmula e recalcular notas'}
        </Button>
      </div>
    </div>
  )
}
