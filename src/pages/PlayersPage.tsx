import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, UserCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { StarRating } from '@/components/StarRating'
import { usePlayers, useSavePlayer } from '@/hooks/useData'
import { usePresence } from '@/hooks/usePresence'
import { useAuth } from '@/hooks/useAuth'
import { POSITION_LABELS, type Player, type Position } from '@/lib/types'
import { cn, formatStars } from '@/lib/utils'

interface FormState {
  id?: string
  name: string
  position: Position
  star_rating: string
  active: boolean
}

const EMPTY_FORM: FormState = {
  name: '',
  position: 'meio',
  star_rating: '3.0',
  active: true,
}

export function PlayersPage() {
  const { data: players, isLoading, error } = usePlayers()
  const { present, toggle } = usePresence()
  const { isAdmin } = useAuth()
  const savePlayer = useSavePlayer()
  const [form, setForm] = useState<FormState | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const sorted = useMemo(
    () =>
      [...(players ?? [])].sort(
        (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name)
      ),
    [players]
  )
  const presentCount = sorted.filter(
    (p) => p.active && present.has(p.id)
  ).length

  function openEdit(p: Player) {
    setForm({
      id: p.id,
      name: p.name,
      position: p.position ?? 'meio',
      star_rating: p.star_rating.toFixed(1),
      active: p.active,
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    const rating = Number(form.star_rating)
    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
      setFormError('Nota deve estar entre 1 e 5')
      return
    }
    setFormError(null)
    try {
      await savePlayer.mutateAsync({
        id: form.id,
        name: form.name.trim(),
        position: form.position,
        star_rating: rating,
        active: form.active,
      })
      setForm(null)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Elenco</h2>
          <p className="text-sm font-medium text-slate-500">
            {presentCount} confirmado{presentCount === 1 ? '' : 's'} para o
            próximo jogo
          </p>
        </div>
        {isAdmin && (
          <Button size="sm" onClick={() => setForm(EMPTY_FORM)}>
            <Plus size={18} /> Novo
          </Button>
        )}
      </div>

      {form && (
        <Card>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">
                  {form.id ? 'Editar jogador' : 'Novo jogador'}
                </h3>
                <button
                  type="button"
                  onClick={() => setForm(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="position">Posição</Label>
                  <select
                    id="position"
                    className="h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-base focus-visible:border-field-600 focus-visible:outline-none"
                    value={form.position}
                    onChange={(e) =>
                      setForm({ ...form, position: e.target.value as Position })
                    }
                  >
                    {Object.entries(POSITION_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="star_rating">Nota (1–5)</Label>
                  <Input
                    id="star_rating"
                    type="number"
                    min={1}
                    max={5}
                    step={0.1}
                    inputMode="decimal"
                    required
                    value={form.star_rating}
                    onChange={(e) =>
                      setForm({ ...form, star_rating: e.target.value })
                    }
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-field-600"
                  checked={form.active}
                  onChange={(e) =>
                    setForm({ ...form, active: e.target.checked })
                  }
                />
                Ativo no grupo
              </label>
              {formError && (
                <p className="text-sm font-medium text-red-600">{formError}</p>
              )}
              <Button
                type="submit"
                className="w-full"
                disabled={savePlayer.isPending}
              >
                {savePlayer.isPending ? 'Salvando…' : 'Salvar'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading && <p className="text-slate-500">Carregando elenco…</p>}
      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
          Erro ao carregar: {error.message}
        </p>
      )}

      <ul className="space-y-2">
        {sorted.map((p) => {
          const isPresent = present.has(p.id)
          return (
            <li key={p.id}>
              <Card
                className={cn(
                  'transition-colors',
                  !p.active && 'opacity-50',
                  isPresent && p.active && 'border-field-400 bg-field-50/50'
                )}
              >
                <CardContent className="flex items-center gap-3 p-3">
                  <button
                    onClick={() => p.active && toggle(p.id)}
                    disabled={!p.active}
                    aria-pressed={isPresent}
                    aria-label={`Presença de ${p.name}`}
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                      isPresent
                        ? 'border-field-600 bg-field-600 text-white'
                        : 'border-slate-300 bg-white text-slate-300'
                    )}
                  >
                    <UserCheck size={22} />
                  </button>
                  <Link to={`/jogador/${p.id}`} className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">
                      {p.name}
                    </p>
                    <div className="flex items-center gap-2">
                      <StarRating rating={p.star_rating} size={14} />
                      <span className="text-sm font-bold text-slate-600">
                        {formatStars(p.star_rating)}
                      </span>
                      {p.position && (
                        <Badge
                          className={cn(
                            p.position === 'goleiro' &&
                              'bg-amber-100 text-amber-800'
                          )}
                        >
                          {POSITION_LABELS[p.position]}
                        </Badge>
                      )}
                    </div>
                  </Link>
                  {isAdmin && (
                    <button
                      onClick={() => openEdit(p)}
                      aria-label={`Editar ${p.name}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                    >
                      <Pencil size={18} />
                    </button>
                  )}
                </CardContent>
              </Card>
            </li>
          )
        })}
      </ul>

      {!isLoading && sorted.length === 0 && !error && (
        <p className="py-8 text-center text-slate-500">
          Nenhum jogador cadastrado ainda.
          {isAdmin ? ' Toque em "Novo" para começar.' : ''}
        </p>
      )}
    </div>
  )
}
