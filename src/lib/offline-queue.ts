/**
 * Fila offline para a única escrita crítica em campo: salvar a súmula.
 * Se o `finalize_match` falhar por falta de rede, a súmula fica salva em
 * localStorage e é reenviada quando a conexão voltar (evento `online`)
 * ou no próximo carregamento do app.
 */
import { supabase } from './supabase'
import type { MatchScore } from './types'

export interface PendingSumula {
  matchId: string
  score: MatchScore
  performances: Array<{
    player_id: string
    performance_rating: number
    goals: number
    assists: number
    is_mvp: boolean
  }>
  queuedAt: string
}

const STORAGE_KEY = 'pelada-pro:pending-sumulas'

export function getPendingSumulas(): PendingSumula[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

function save(list: PendingSumula[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  window.dispatchEvent(new Event('pelada:queue-changed'))
}

export function enqueueSumula(item: Omit<PendingSumula, 'queuedAt'>) {
  const list = getPendingSumulas().filter((p) => p.matchId !== item.matchId)
  list.push({ ...item, queuedAt: new Date().toISOString() })
  save(list)
}

export async function submitSumula(
  item: Omit<PendingSumula, 'queuedAt'>
): Promise<void> {
  const { error } = await supabase.rpc('finalize_match', {
    p_match_id: item.matchId,
    p_score: item.score,
    p_performances: item.performances,
  })
  if (error) throw new Error(error.message)
}

/** Tenta reenviar tudo que está na fila. Remove os que tiveram sucesso. */
export async function flushQueue(): Promise<{ sent: number; remaining: number }> {
  const list = getPendingSumulas()
  const stillPending: PendingSumula[] = []
  let sent = 0
  for (const item of list) {
    try {
      await submitSumula(item)
      sent++
    } catch (err) {
      // "partida já finalizada" = duplicata de um envio que chegou; descarta
      if (err instanceof Error && err.message.includes('já finalizada')) {
        sent++
      } else {
        stillPending.push(item)
      }
    }
  }
  save(stillPending)
  return { sent, remaining: stillPending.length }
}

let listenerInstalled = false
export function installOnlineSync(onFlushed?: (sent: number) => void) {
  if (listenerInstalled) return
  listenerInstalled = true
  const run = async () => {
    if (getPendingSumulas().length === 0) return
    const { sent } = await flushQueue()
    if (sent > 0) onFlushed?.(sent)
  }
  window.addEventListener('online', run)
  // tenta também ao carregar o app
  void run()
}
