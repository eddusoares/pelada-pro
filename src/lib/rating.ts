/**
 * Recálculo da nota geral (1–5 estrelas) após uma partida, usando média
 * móvel exponencial com fator de aprendizado decrescente: jogadores novos
 * têm a nota ajustada rapidamente; veteranos estabilizam.
 *
 * A mesma fórmula vive na função Postgres `finalize_match` (fonte da
 * verdade na gravação). Esta versão TS existe para pré-visualizar o
 * impacto na UI e para testes.
 */

export const K_INICIAL = 0.5
export const K_MINIMO = 0.08
export const K_DECAY = 0.15

export function fatorAprendizado(partidasJogadas: number): number {
  return Math.max(K_MINIMO, K_INICIAL / (1 + partidasJogadas * K_DECAY))
}

/**
 * @param notaAtual nota geral atual (escala 1–5)
 * @param notaDoJogo desempenho do dia (escala 1–10)
 * @param partidasJogadas partidas já computadas antes desta
 * @returns nova nota geral (1–5), com 2 casas decimais
 */
export function novaNotaGeral(
  notaAtual: number,
  notaDoJogo: number,
  partidasJogadas: number
): number {
  const k = fatorAprendizado(partidasJogadas)
  const notaJogoEscala5 = notaDoJogo / 2
  const nova = notaAtual + k * (notaJogoEscala5 - notaAtual)
  return Math.round(Math.min(5, Math.max(1, nova)) * 100) / 100
}
