import { describe, expect, it } from 'vitest'
import { fatorAprendizado, novaNotaGeral, K_INICIAL, K_MINIMO } from './rating'

describe('fatorAprendizado', () => {
  it('começa em K_INICIAL para jogador sem partidas', () => {
    expect(fatorAprendizado(0)).toBe(K_INICIAL)
  })

  it('decresce com o número de partidas', () => {
    expect(fatorAprendizado(5)).toBeLessThan(fatorAprendizado(1))
  })

  it('nunca fica abaixo de K_MINIMO', () => {
    expect(fatorAprendizado(1000)).toBe(K_MINIMO)
  })
})

describe('novaNotaGeral', () => {
  it('converte a nota do jogo (1–10) para a escala 1–5 antes da média', () => {
    // nota atual 3.0, jogo 6/10 (= 3.0 na escala 5): nada muda
    expect(novaNotaGeral(3.0, 6, 10)).toBe(3.0)
  })

  it('sobe a nota após um jogo acima da média atual', () => {
    // K(0) = 0.5; jogo 10 → 5.0 na escala 5; 3 + 0.5 * (5 - 3) = 4
    expect(novaNotaGeral(3.0, 10, 0)).toBe(4.0)
  })

  it('ajusta menos para veteranos', () => {
    const novato = novaNotaGeral(3.0, 10, 0)
    const veterano = novaNotaGeral(3.0, 10, 50)
    expect(novato - 3.0).toBeGreaterThan(veterano - 3.0)
  })

  it('mantém a nota dentro do intervalo [1, 5]', () => {
    expect(novaNotaGeral(4.9, 10, 0)).toBeLessThanOrEqual(5)
    expect(novaNotaGeral(1.1, 1, 0)).toBeGreaterThanOrEqual(1)
  })
})
