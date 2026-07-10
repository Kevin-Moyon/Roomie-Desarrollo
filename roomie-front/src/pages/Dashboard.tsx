import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CreditCard,
  Wallet,
  Archive,
  Bell,
  TrendingDown,
  MessageSquare,
  Droplets,
  FlaskConical,
  ShoppingBag,
  CheckCircle2,
  RotateCcw,
  X,
} from 'lucide-react'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { LineChart, Progress } from '../components/charts'
import { api, type Member, type Summary, getCurrentUser } from '../lib/api'

const fallbackMembers: Member[] = [
  { id: 2, name: 'Kevin', email: '', role: 'MIEMBRO', status: 'Pagado', balance: 0 },
  { id: 3, name: 'Sarith', email: '', role: 'MIEMBRO', status: 'Pendiente', balance: -5.0 },
  { id: 4, name: 'Jefferson', email: '', role: 'MIEMBRO', status: 'Atrasado', balance: 12.5 },
]

const statusStyle: Record<string, string> = {
  Pagado: 'text-emerald-500',
  Pendiente: 'text-amber-500',
  Atrasado: 'text-rose-500',
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [receiptOpen, setReceiptOpen] = useState(false)
  const currentUser = getCurrentUser()
  const [roleRequests, setRoleRequests] = useState<any[]>([])

  const [summary, setSummary] = useState<Summary>({
    totalMonth: 340.5,
    pendingDebts: 17.5,
    lowStock: 3,
    notifications: 2,
  })
  const [members, setMembers] = useState<Member[]>(fallbackMembers)
  const [loading, setLoading] = useState(true)

  const handleRoleRequest = async (id: number, approve: boolean) => {
    try {
      const action = approve ? 'approve' : 'reject'
      await api.post(`/role_requests/${action}/${id}`, {})
      setRoleRequests((prev) => prev.filter((r) => r.id !== id))
      if (approve) {
        const users = await api.get<Member[]>('/users')
        const updatedSelf = users.find((u) => u.id === currentUser.id)
        if (updatedSelf) {
          localStorage.setItem('currentUser', JSON.stringify(updatedSelf))
          window.location.reload()
        }
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    Promise.allSettled([
      api.get<Summary>('/summary').then(setSummary),
      api
        .get<Member[]>('/users')
        .then((u) =>
          setMembers(u.filter((m) => m.role !== 'ADMIN').sort((a, b) => a.id - b.id))
        ),
      currentUser.role === 'ADMIN' ? api.get<any[]>('/role_requests').then(setRoleRequests) : Promise.resolve([]),
    ]).finally(() => setLoading(false))
  }, [])

  const stats = [
    {
      icon: CreditCard,
      label: 'Gastos del Mes',
      value: `$${summary.totalMonth.toFixed(2)}`,
      badge: (
        <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
          <TrendingDown size={11} /> 12%
        </span>
      ),
    },
    {
      icon: Wallet,
      label: 'Deudas Pendientes',
      value: `$${summary.pendingDebts.toFixed(2)}`,
      badge: (
        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-500">
          Pendiente
        </span>
      ),
    },
    {
      icon: Archive,
      label: 'Estado Inventario',
      value: `${summary.lowStock} Bajo stock`,
      badge: (
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-500">
          Atención
        </span>
      ),
    },
    {
      icon: Bell,
      label: 'Notificaciones',
      value: `${summary.notifications} Nuevas`,
      badge: null,
    },
  ]

  return (
    <Layout>
      {/* Saludo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">¡Hola, {currentUser.name}! 👋</h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Todo está bajo control hoy en{' '}
            <span className="font-semibold text-brand-600">Residencia Santa Clara</span>.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/gastos"
            state={{ nuevoGasto: true }}
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700"
          >
            Registrar Compra
          </Link>
        </div>
      </div>

      {/* Solicitudes de Rol Pendientes (Para el Administrador) */}
      {currentUser.role === 'ADMIN' && roleRequests.length > 0 && (
        <div className="mt-4 space-y-3">
          {roleRequests.map((req) => (
            <div 
              key={req.id} 
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/50 p-4 shadow-sm"
            >
              <div className="leading-tight text-xs">
                <p className="font-bold text-slate-800">
                  Solicitud de Administración
                </p>
                <p className="mt-0.5 text-slate-500">
                  <span className="font-semibold text-brand-600">{req.name}</span> ha solicitado convertirse en Administrador de la residencia. Si aceptas, tu cuenta actual pasará a ser Miembro.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleRoleRequest(req.id, false)}
                  className="rounded-lg bg-white border border-slate-200 px-3.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Rechazar
                </button>
                <button
                  onClick={() => handleRoleRequest(req.id, true)}
                  className="rounded-lg bg-brand-600 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-brand-700 shadow-md shadow-blue-600/10 cursor-pointer"
                >
                  Conceder Puesto
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tarjetas de estadísticas */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ icon: Icon, label, value, badge }) => (
          <div key={label} className="rounded-2xl bg-white p-5 shadow-sm shadow-slate-200/60">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon size={17} />
              </span>
              {badge}
            </div>
            <p className="mt-4 text-xs text-slate-400">{label}</p>
            {loading ? (
              <div className="mt-2 h-6 w-24 animate-pulse rounded-lg bg-slate-100" />
            ) : (
              <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
            )}
          </div>
        ))}
      </div>

      {/* Gráfica + compañeros */}
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Gasto Semanal</h2>
              <p className="text-[11px] text-slate-400">Promedio: $85.00 / semana</p>
            </div>
            <span className="rounded-full border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-500">
              Este Mes
            </span>
          </div>
          <div className="mt-4">
            <LineChart
              labels={['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']}
              values={[62, 95, 71, 58, 88, 118, 102]}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
          <h2 className="text-sm font-bold text-slate-900">Compañeros</h2>
          <ul className="mt-4 space-y-4">
            {loading &&
              [1, 2, 3].map((i) => (
                <li key={`skeleton-${i}`} className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-slate-100" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                    <div className="h-2.5 w-28 animate-pulse rounded bg-slate-100" />
                  </div>
                </li>
              ))}
            {!loading && members.map((m) => (
              <li key={m.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} />
                  <div className="leading-tight">
                    <p className="text-xs font-semibold text-slate-700">{m.name}</p>
                    <p className={`text-[11px] font-medium ${statusStyle[m.status] ?? 'text-slate-400'}`}>
                      {m.status}
                      {m.balance !== 0 && ` ($${Math.abs(m.balance).toFixed(2)})`}
                    </p>
                  </div>
                </div>
                <button className="text-slate-300 hover:text-brand-600" aria-label={`Mensaje a ${m.name}`}>
                  <MessageSquare size={15} />
                </button>
              </li>
            ))}
          </ul>
          <button 
            onClick={() => navigate('/configuracion')}
            className="mt-5 w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
          >
            Administrar Grupo
          </button>
        </div>
      </div>

      {/* Stock crítico + actividad */}
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
          <h2 className="text-sm font-bold text-slate-900">Stock Crítico</h2>
          <ul className="mt-4 space-y-4">
            <li>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-500">
                    <Droplets size={14} />
                  </span>
                  Agua Mineral
                </span>
                <span className="text-[11px] font-bold text-rose-500">10%</span>
              </div>
              <Progress pct={10} color="bg-rose-500" className="mt-2" />
            </li>
            <li>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-500">
                    <FlaskConical size={14} />
                  </span>
                  Detergente
                </span>
                <span className="text-[11px] font-bold text-amber-500">25%</span>
              </div>
              <Progress pct={25} color="bg-amber-400" className="mt-2" />
            </li>
          </ul>
          <Link
            to="/inventario"
            className="mt-5 block w-full rounded-xl border border-slate-200 py-2 text-center text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Ir a Inventario
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60 xl:col-span-2">
          <RotateCcw
            size={110}
            className="absolute -top-4 right-4 text-slate-50"
            strokeWidth={1.5}
          />
          <h2 className="relative text-sm font-bold text-slate-900">Actividad Reciente</h2>
          <ul className="relative mt-4 space-y-3">
            <li className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <ShoppingBag size={15} />
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-slate-700">
                    Kevin compró víveres por <span className="text-brand-600">$45.00</span>
                  </p>
                  <p className="text-[11px] text-slate-400">Hace 2 horas</p>
                </div>
              </div>
              <button 
                onClick={() => setReceiptOpen(true)}
                className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
              >
                Ver Recibo
              </button>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-500">
                <CheckCircle2 size={15} />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-700">
                  Sarith marcó como completada la Limpieza de Cocina
                </p>
                <p className="text-[11px] text-slate-400">Ayer a las 8:45 PM</p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Modal Ver Recibo (Dashboard) */}
      {receiptOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => setReceiptOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/10 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Detalle de Transacción</h2>
                <p className="text-[10px] text-slate-400">ID de recibo: #RS-99812</p>
              </div>
              <button 
                onClick={() => setReceiptOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3 leading-relaxed">
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="text-slate-400">Concepto:</span>
                <span className="font-semibold text-slate-800">Víveres semanales</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="text-slate-400">Registrado por:</span>
                <span className="font-semibold text-slate-800">Kevin Moyon</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="text-slate-400">Categoría:</span>
                <span className="font-semibold text-slate-800">Alimentación</span>
              </div>
              <div className="flex justify-between border-b border-slate-50 pb-2">
                <span className="text-slate-400">Fecha:</span>
                <span className="font-semibold text-slate-800">Hoy, 12:00 PM</span>
              </div>
              <div className="flex justify-between text-sm pt-1">
                <span className="font-bold text-slate-900">Monto Total:</span>
                <span className="font-extrabold text-brand-600">$45.00</span>
              </div>
            </div>

            <div className="mt-6">
              <button 
                onClick={() => setReceiptOpen(false)}
                className="w-full rounded-xl bg-slate-950 py-2.5 font-bold text-white hover:bg-slate-900 transition cursor-pointer"
              >
                Cerrar Recibo
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
