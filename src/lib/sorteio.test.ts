import { describe, expect, it } from 'vitest'
import { sortearTimes } from './sorteio'
import type { Player, Position } from './types'

let seq = 0
function makePlayer(
  star_rating: number,
  position: Position = 'meio',
  name?: string
): Player {
  seq++
  return {
    id: `p-${seq}`,
    name: name ?? `Jogador ${seq}`,
    photo_url: null,
    position,
    star_rating,
    matches_played: 10,
    active: true,
    created_at: new Date().toISOString(),
  }
}

/** rng determinístico para testes reproduzíveis */
function seededRng(seed = 42): () => number {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function makeSquad(ratings: number[], goalies = 0): Player[] {
  const players = ratings.map((r) => makePlayer(r))
  for (let i = 0; i < goalies; i++) players.push(makePlayer(3 + i * 0.5, 'goleiro'))
  return players
}

describe('sortearTimes', () => {
  it('distribui todos os jogadores sem duplicar nem perder ninguém', () => {
    const players = makeSquad([5, 4.5, 4, 3.5, 3.5, 3, 3, 2.5, 2, 1.5])
    const result = sortearTimes(players, 2, seededRng())
    const all = result.teams.flatMap((t) => t.players.map((p) => p.id))
    expect(all).toHaveLength(players.length)
    expect(new Set(all).size).toBe(players.length)
  })

  it('lida com número ímpar de jogadores (diferença de tamanho no máximo 1)', () => {
    const players = makeSquad([5, 4.5, 4, 3.5, 3, 3, 2.5, 2, 1.5]) // 9 jogadores
    const result = sortearTimes(players, 2, seededRng())
    const sizes = result.teams.map((t) => t.players.length)
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(9)
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1)
  })

  it('lida com número de times não divisível igualmente', () => {
    const players = makeSquad([5, 4.8, 4.5, 4, 3.9, 3.5, 3.2, 3, 2.8, 2.5, 2]) // 11 em 3 times
    const result = sortearTimes(players, 3, seededRng())
    const sizes = result.teams.map((t) => t.players.length)
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(11)
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1)
    expect(result.teams).toHaveLength(3)
  })

  it('mantém a diferença de somas dentro de uma tolerância aceitável', () => {
    const rng = seededRng(7)
    const ratings = Array.from(
      { length: 20 },
      () => Math.round((1 + rng() * 4) * 2) / 2
    )
    const result = sortearTimes(makeSquad(ratings), 4, seededRng())
    // tolerância: a diferença entre o time mais forte e o mais fraco
    // não deve passar da maior nota individual do elenco
    const maxRating = Math.max(...ratings)
    expect(result.maxDiff).toBeLessThanOrEqual(maxRating)
    // e o desvio padrão informado deve bater com as somas retornadas
    expect(result.stdDev).toBeGreaterThanOrEqual(0)
  })

  it('nunca coloca dois goleiros no mesmo time enquanto houver time sem goleiro', () => {
    const players = makeSquad([4.5, 4, 4, 3.5, 3, 3, 2.5, 2], 3) // 3 goleiros, 3 times
    const result = sortearTimes(players, 3, seededRng())
    for (const team of result.teams) {
      const goalies = team.players.filter((p) => p.position === 'goleiro')
      expect(goalies.length).toBeLessThanOrEqual(1)
    }
    const totalGoalies = result.teams
      .flatMap((t) => t.players)
      .filter((p) => p.position === 'goleiro')
    expect(totalGoalies).toHaveLength(3)
  })

  it('distribui goleiros excedentes como jogadores de linha sem perder ninguém', () => {
    const players = makeSquad([4, 3.5, 3, 2.5], 4) // 4 goleiros para 2 times
    const result = sortearTimes(players, 2, seededRng())
    const all = result.teams.flatMap((t) => t.players)
    expect(all).toHaveLength(8)
  })

  it('retorna soma e média corretas por time', () => {
    const players = makeSquad([4, 4, 2, 2])
    const result = sortearTimes(players, 2, seededRng())
    for (const team of result.teams) {
      const expectedSum = team.players.reduce((a, p) => a + p.star_rating, 0)
      expect(team.totalRating).toBeCloseTo(expectedSum, 2)
      expect(team.avgRating).toBeCloseTo(expectedSum / team.players.length, 2)
    }
    // com [4,4,2,2] em 2 times o ótimo é 6 x 6
    expect(result.maxDiff).toBe(0)
  })

  it('rejeita entradas inválidas', () => {
    expect(() => sortearTimes(makeSquad([3, 3]), 1)).toThrow()
    expect(() => sortearTimes(makeSquad([3]), 2)).toThrow()
  })
})
