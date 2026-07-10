import { NavLink, useNavigate, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  CreditCard,
  Archive,
  ShoppingCart,
  FileText,
  Bell,
  BarChart3,
  Settings,
  User,
  Plus,
  X,
} from 'lucide-react'
import Avatar from './Avatar'
import { getCurrentUser } from '../lib/api'

const nav = [
  { to: '/panel', label: 'Panel Principal', icon: LayoutDashboard },
  { to: '/gastos', label: 'Gastos Compartidos', icon: CreditCard },
  { to: '/inventario', label: 'Inventario', icon: Archive },
  { to: '/compras', label: 'Compras Inteligentes', icon: ShoppingCart },
  { to: '/documentos', label: 'Documentos', icon: FileText },
  { to: '/notificaciones', label: 'Notificaciones', icon: Bell },
  { to: '/reportes', label: 'Reportes', icon: BarChart3 },
  { to: '/configuracion', label: 'Configuración', icon: Settings },
  { to: '/perfil', label: 'Perfil', icon: User },
]

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                ⟳
              </span>
              <span className="text-lg font-extrabold tracking-tight text-brand-600">
                RoomSync
              </span>
            </div>
            <p className="mt-1 text-[11px] font-medium text-slate-400">
              Residencia Santa Clara
            </p>
          </div>
          <button className="text-slate-400 lg:hidden" onClick={onClose} aria-label="Cerrar menú">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-600 border-r-4 border-brand-600'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`
              }
            >
              <Icon size={17} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 p-4">
          <button
            onClick={() => {
              onClose()
              navigate('/gastos', { state: { nuevoGasto: true } })
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700"
          >
            <Plus size={16} /> Nuevo Gasto
          </button>
          <Link to="/perfil" onClick={onClose} className="flex items-center gap-2.5 px-1 hover:opacity-85 transition">
            <Avatar name={getCurrentUser().name} size={32} />
            <div className="leading-tight">
              <p className="text-xs font-semibold text-slate-700">{getCurrentUser().name}</p>
              <p className="text-[10px] uppercase tracking-wide text-slate-400">{getCurrentUser().role}</p>
            </div>
          </Link>
        </div>
      </aside>
    </>
  )
}
