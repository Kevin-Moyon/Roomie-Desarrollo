import { useState, type ReactNode } from 'react'
import { Bell, Menu, Sparkles } from 'lucide-react'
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
            <button className="relative text-slate-400 hover:text-slate-600" aria-label="Notificaciones">
              <Bell size={18} />
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-rose-500" />
            </button>
            <Avatar name="Esteban Larrea" size={32} />
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  )
}
