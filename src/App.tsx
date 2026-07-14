import { HashRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/hooks/useAuth'
import { Layout } from '@/components/Layout'
import { LoginPage } from '@/pages/LoginPage'
import { PlayersPage } from '@/pages/PlayersPage'
import { SorteioPage } from '@/pages/SorteioPage'
import { SumulaPage } from '@/pages/SumulaPage'
import { MatchesPage } from '@/pages/MatchesPage'
import { MatchDetailPage } from '@/pages/MatchDetailPage'
import { PlayerProfilePage } from '@/pages/PlayerProfilePage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* HashRouter: GitHub Pages não suporta client-side routing em refresh */}
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<PlayersPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="sorteio" element={<SorteioPage />} />
              <Route path="sumula" element={<SumulaPage />} />
              <Route path="partidas" element={<MatchesPage />} />
              <Route path="partidas/:id" element={<MatchDetailPage />} />
              <Route path="jogador/:id" element={<PlayerProfilePage />} />
            </Route>
          </Routes>
        </HashRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
