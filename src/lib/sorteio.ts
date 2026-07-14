import type { Player } from './types'

export interface TeamResult {
  label: string
  players: Player[]
  totalRating: number
  avgRating: number
}

export interface DraftResult {
  teams: TeamResult[]
  /** desvio padrão das somas de nota entre os times (menor = mais equilibrado) */
  stdDev: number
  /** diferença entre a maior e a menor soma de notas */
  maxDiff: number
}

export const TEAM_LABELS = [
  'Time A',
  'Time B',
  'Time C',
  'Time D',
  'Time E',
  'Time F',
]

const MAX_SWAP_ITERATIONS = 500

function sum(players: Player[]): number {
  return players.reduce((acc, p) => acc + p.star_rating, 0)
}

function stdDevOf(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length
  return Math.sqrt(variance)
}

function teamsStdDev(teams: Player[][]): number {
  return stdDevOf(teams.map(sum))
}

/**
 * Sorteia `numTimes` times balanceados por nota.
 *
 * 1. Goleiros são separados e distribuídos 1 por time (round-robin por
 *    nota decrescente) — nunca dois goleiros no mesmo time enquanto
 *    houver time sem goleiro.
 * 2. Jogadores de linha entram por draft serpentino (1..N, N..1, ...)
 *    em ordem de nota decrescente.
 * 3. Otimização local: testa trocas de pares entre times diferentes e
 *    aplica as que reduzem o desvio padrão das somas, até convergir ou
 *    atingir o limite de iterações. Goleiros não são trocados, para
 *    preservar a regra de 1 por time.
 *
 * Empates de nota são embaralhados para que dois sorteios com o mesmo
 * elenco possam produzir times diferentes.
 */
export function sortearTimes(
  jogadoresPresentes: Player[],
  numTimes: number,
  rng: () => number = Math.random
): DraftResult {
  if (numTimes < 2) throw new Error('É preciso pelo menos 2 times')
  if (jogadoresPresentes.length < numTimes)
    throw new Error('Jogadores insuficientes para o número de times')

  // desempate aleatório antes da ordenação estável por nota
  const shuffled = [...jogadoresPresentes]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  const goleiros = shuffled
    .filter((p) => p.position === 'goleiro')
    .sort((a, b) => b.star_rating - a.star_rating)
  const linha = shuffled
    .filter((p) => p.position !== 'goleiro')
    .sort((a, b) => b.star_rating - a.star_rating)

  const teams: Player[][] = Array.from({ length: numTimes }, () => [])
  // goleiros que não couberam 1-por-time voltam para o draft de linha
  const goalieOverflow: Player[] = []

  goleiros.forEach((g, i) => {
    if (i < numTimes) teams[i % numTimes].push(g)
    else goalieOverflow.push(g)
  })

  const draftPool = [...linha, ...goalieOverflow].sort(
    (a, b) => b.star_rating - a.star_rating
  )

  // draft serpentino, compensando times que já receberam goleiro:
  // a cada rodada, preenche na ordem (ida) e ordem reversa (volta),
  // sempre pulando para o time com menos jogadores primeiro.
  let index = 0
  let forward = true
  for (const player of draftPool) {
    // ordem serpentina básica
    teams[index].push(player)
    if (forward) {
      if (index === numTimes - 1) forward = false
      else index++
    } else {
      if (index === 0) forward = true
      else index--
    }
  }

  // rebalanceia contagem: serpentino puro pode deixar times com goleiro
  // com um jogador a mais; move o último de linha do maior para o menor
  balanceCounts(teams)

  optimizeSwaps(teams)

  const totals = teams.map(sum)
  return {
    teams: teams.map((players, i) => ({
      label: TEAM_LABELS[i] ?? `Time ${i + 1}`,
      players,
      totalRating: round2(totals[i]),
      avgRating: players.length ? round2(totals[i] / players.length) : 0,
    })),
    stdDev: round2(teamsStdDev(teams)),
    maxDiff: round2(Math.max(...totals) - Math.min(...totals)),
  }
}

/** garante que a diferença de tamanho entre times seja no máximo 1 */
function balanceCounts(teams: Player[][]): void {
  for (;;) {
    let maxI = 0
    let minI = 0
    teams.forEach((t, i) => {
      if (t.length > teams[maxI].length) maxI = i
      if (t.length < teams[minI].length) minI = i
    })
    if (teams[maxI].length - teams[minI].length <= 1) return
    // move o jogador de linha de menor nota (nunca o goleiro)
    const candidates = teams[maxI]
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => p.position !== 'goleiro')
    const moved = candidates.length
      ? candidates.reduce((a, b) =>
          a.p.star_rating <= b.p.star_rating ? a : b
        )
      : { p: teams[maxI][teams[maxI].length - 1], idx: teams[maxI].length - 1 }
    teams[maxI].splice(moved.idx, 1)
    teams[minI].push(moved.p)
  }
}

/**
 * Otimização local: tenta swaps de pares entre times diferentes que
 * reduzam o desvio padrão das somas. Goleiros ficam fixos.
 */
function optimizeSwaps(teams: Player[][]): void {
  let iterations = 0
  let improved = true
  while (improved && iterations < MAX_SWAP_ITERATIONS) {
    improved = false
    const current = teamsStdDev(teams)
    outer: for (let a = 0; a < teams.length; a++) {
      for (let b = a + 1; b < teams.length; b++) {
        for (let i = 0; i < teams[a].length; i++) {
          if (teams[a][i].position === 'goleiro') continue
          for (let j = 0; j < teams[b].length; j++) {
            if (teams[b][j].position === 'goleiro') continue
            iterations++
            ;[teams[a][i], teams[b][j]] = [teams[b][j], teams[a][i]]
            const next = teamsStdDev(teams)
            if (next < current - 1e-9) {
              improved = true
              break outer
            }
            // desfaz
            ;[teams[a][i], teams[b][j]] = [teams[b][j], teams[a][i]]
            if (iterations >= MAX_SWAP_ITERATIONS) return
          }
        }
      }
    }
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
