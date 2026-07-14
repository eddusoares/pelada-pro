import { Outlet, NavLink } from 'react-router-dom'
import { Users, Shuffle, ClipboardList, History, LogIn, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { useEffect, useState } from 'react'
import { installOnlineSync, getPendingSumulas } from '@/lib/offline-queue'
import { useInvalidateAfterSumula } from '@/hooks/useData'

const NAV_ITEMS = [
  { to: '/', label: 'Elenco', icon: Users, end: true },
  { to: '/sorteio', label: 'Sorteio', icon: Shuffle },
  { to: '/sumula', label: 'Súmula', icon: ClipboardList },
  { to: '/partidas', label: 'Partidas', icon: History },
]

export function Layout() {
  const { session, isAdmin, signOut } = useAuth()
  const invalidate = useInvalidateAfterSumula()
  const [online, setOnline] = useState(navigator.onLine)
  const [pending, setPending] = useState(getPendingSumulas().length)

  useEffect(() => {
    installOnlineSync(() => {
      setPending(getPendingSumulas().length)
      invalidate()
    })
    const update = () => {
      setOnline(navigator.onLine)
      setPending(getPendingSumulas().length)
    }
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    window.addEventListener('pelada:queue-changed', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
      window.removeEventListener('pelada:queue-changed', update)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex h-14 items-center justify-between px-4">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            ⚽ Pelada<span className="text-field-600">Pro</span>
          </h1>
          <div className="flex items-center gap-2">
            {!online && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                offline
              </span>
            )}
            {pending > 0 && (
              <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800">
                {pending} p/ sincronizar
              </span>
            )}
            {session ? (
              <button
                onClick={() => void signOut()}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                {isAdmin && (
                  <span className="rounded bg-field-100 px-1.5 py-0.5 text-xs font-bold text-field-800">
                    admin
                  </span>
                )}
                <LogOut size={18} />
              </button>
            ) : (
              <NavLink
                to="/login"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-field-700 hover:bg-field-50"
              >
                <LogIn size={18} /> Entrar
              </NavLink>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 pb-28 pt-4">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-2xl">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-semibold',
                  isActive ? 'text-field-700' : 'text-slate-400'
                )
              }
            >
              <Icon size={22} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
