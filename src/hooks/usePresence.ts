import { useCallback, useState } from 'react'

/**
 * Presença para o próximo jogo. É um estado local do organizador
 * (marcado na beira do campo), então vive em localStorage — funciona
 * offline e não exige permissão de escrita no banco.
 */
const KEY = 'pelada-pro:presence'

function load(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}

export function usePresence() {
  const [present, setPresent] = useState<Set<string>>(load)

  const toggle = useCallback((playerId: string) => {
    setPresent((prev) => {
      const next = new Set(prev)
      if (next.has(playerId)) next.delete(playerId)
      else next.add(playerId)
      localStorage.setItem(KEY, JSON.stringify([...next]))
      return next
    })
  }, [])

  const clear = useCallback(() => {
    setPresent(new Set())
    localStorage.removeItem(KEY)
  }, [])

  return { present, toggle, clear }
}
