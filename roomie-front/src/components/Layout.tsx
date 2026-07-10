import { useEffect, useState, type ReactNode } from 'react'
import { Bell, Menu, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, getCurrentUser } from '../lib/api'
import Sidebar from './Sidebar'
import Avatar from './Avatar'

export default function Layout({
  children,
  title,
}: {
  children: ReactNode
  title?: string
}) {
  const [open, setOpen] = useState(false)
  const currentUser = getCurrentUser()
  const [notifications, setNotifications] = useState<any[]>([])
  const [showDropdown, setShowDropdown] = useState(false)

  useEffect(() => {
    if (showDropdown) {
      api.get<any[]>('/notifications')
        .then((data) => setNotifications(data.slice(0, 5)))
        .catch(() => {})
    }
  }, [showDropdown])

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200/70 bg-white/70 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              className="text-slate-500 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu size={20} />
            </button>
            {title && (
              <h1 className="text-sm font-semibold text-slate-700 sm:text-base">{title}</h1>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button className="hidden items-center gap-1.5 border-b-2 border-brand-600 pb-0.5 text-xs font-semibold text-brand-600 sm:flex">
              <Sparkles size={13} /> AI Assistant
            </button>
            
            <div className="relative">
              <button 
                onClick={() => setShowDropdown(!showDropdown)}
                className="relative text-slate-400 hover:text-slate-600 cursor-pointer pt-1" 
                aria-label="Notificaciones"
              >
                <Bell size={18} />
                <span className="absolute top-0.5 -right-0.5 h-2 w-2 rounded-full bg-rose-500" />
              </button>

              {showDropdown && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowDropdown(false)} />
                  <div className="absolute right-0 z-40 mt-2.5 w-72 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl shadow-slate-200/80 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2 mb-2">
                      <span className="font-bold text-slate-800">Notificaciones</span>
                      <Link 
                        to="/notificaciones" 
                        onClick={() => setShowDropdown(false)}
                        className="text-[10px] font-semibold text-brand-600 hover:underline"
                      >
                        Configurar
                      </Link>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-slate-400 text-center py-4">No hay notificaciones recientes.</p>
                    ) : (
                      <ul className="space-y-2 max-h-60 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id} className="leading-tight text-slate-600 border-b border-slate-50 pb-2 last:border-0 last:pb-0 text-left">
                            <p className="font-medium text-slate-800">{n.message}</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">Reciente</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            <Link to="/perfil" className="hover:opacity-85 transition">
              <Avatar name={currentUser.name} size={32} />
            </Link>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  )
}
