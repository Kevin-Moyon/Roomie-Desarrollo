import { useEffect, useState } from 'react'
import { FileDown, Users, TrendingDown } from 'lucide-react'
import Layout from '../components/Layout'
import { Donut, LineChart, Progress } from '../components/charts'
import { api, type Expense, type Member } from '../lib/api'

const barColors = ['bg-brand-600', 'bg-violet-500', 'bg-cyan-500', 'bg-amber-500']

const categories = [
  { label: 'Alquiler (40%)', color: '#2563eb' },
  { label: 'Comida (25%)', color: '#d97706' },
  { label: 'Servicios (20%)', color: '#7c3aed' },
  { label: 'Limpieza (15%)', color: '#0891b2' },
]

export default function Reportes() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [users, setUsers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState<'6m' | '1y'>('6m')

  const chartData = {
    '6m': {
      labels: ['Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul'],
      values: [1050, 900, 1180, 960, 1245, 1100]
    },
    '1y': {
      labels: ['Ago', 'Sep', 'Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul'],
      values: [750, 800, 850, 920, 1100, 820, 1050, 900, 1180, 960, 1245, 1100]
    }
  }[range]

  useEffect(() => {
    Promise.allSettled([
      api.get<Expense[]>('/expenses').then(setExpenses),
      api.get<Member[]>('/users').then((u) => setUsers([...u].sort((a, b) => a.id - b.id))),
    ]).finally(() => setLoading(false))
  }, [])

  // Participación real: gasto pagado por cada integrante vs. el gran total
  const admin = users.find((u) => u.role === 'ADMIN')
  const payerName = (e: Expense) => (e.paid_by === 'Tú' ? (admin?.name ?? 'Tú') : e.paid_by)
  const paidExpenses = expenses.filter((e) => e.status === 'Pagado')
  const grandTotal = paidExpenses.reduce((s, e) => s + e.amount, 0)
  const totalsByUser = new Map<string, number>()
  for (const e of paidExpenses) {
    totalsByUser.set(payerName(e), (totalsByUser.get(payerName(e)) ?? 0) + e.amount)
  }
  const participation = users
    .map((u) => ({
      name: u.name,
      amount: totalsByUser.get(u.name) ?? 0,
      pct: grandTotal > 0 ? Math.round(((totalsByUser.get(u.name) ?? 0) / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.pct - a.pct)
  const top = participation[0]



  // El diálogo de impresión del navegador permite "Guardar como PDF";
  // los estilos @media print de index.css ocultan sidebar y topbar.
  const exportPdf = () => window.print()

  return (
    <Layout>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Reportes y Analíticas
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Resumen detallado de la convivencia y finanzas de este semestre.
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button
            onClick={exportPdf}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700 disabled:opacity-60 cursor-pointer"
          >
            <FileDown size={13} /> Exportar PDF
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        {/* Participación individual (datos reales) */}
        <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users size={15} className="text-brand-600" /> Participación Individual
            </h2>
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-brand-600">
              TOP: {top && top.amount > 0 ? top.name.toUpperCase() : '—'}
            </span>
          </div>
          <ul className="mt-5 space-y-5">
            {loading &&
              [1, 2, 3, 4].map((i) => (
                <li key={`skeleton-${i}`}>
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                    <div className="h-3 w-40 animate-pulse rounded bg-slate-100" />
                  </div>
                  <div className="mt-2 h-2 w-full animate-pulse rounded-full bg-slate-100" />
                </li>
              ))}
            {!loading &&
              participation.map((p, i) => (
                <li key={p.name}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{p.name}</span>
                    <span className="text-slate-400">
                      {p.pct}% del gasto total (${p.amount.toFixed(2)})
                    </span>
                  </div>
                  <Progress pct={p.pct} color={barColors[i % barColors.length]} className="mt-2 h-2" />
                </li>
              ))}
          </ul>
        </div>

        {/* Gastos por categoría */}
        <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
          <h2 className="text-sm font-bold text-slate-900">Gastos por Categoría</h2>
          <div className="mt-4 flex justify-center">
            <Donut
              centerTop={grandTotal > 0 ? `$${(grandTotal / 1000).toFixed(1)}k` : '$1.2k'}
              centerBottom="MENSUAL"
              slices={[
                { label: 'Alquiler', value: 40, color: '#2563eb' },
                { label: 'Comida', value: 25, color: '#d97706' },
                { label: 'Servicios', value: 20, color: '#7c3aed' },
                { label: 'Limpieza', value: 15, color: '#0891b2' },
              ]}
            />
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
            {categories.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-slate-500">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c.color }} />
                {c.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tendencias */}
      <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Tendencias de Gastos</h2>
            <p className="text-[11px] text-slate-400">Comparativa mensual del año académico actual</p>
          </div>
          <div className="flex rounded-full border border-slate-200 p-0.5 text-[11px] font-semibold bg-slate-50">
            <button
              onClick={() => setRange('6m')}
              className={`rounded-full px-3 py-1 transition cursor-pointer ${
                range === '6m' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              6 meses
            </button>
            <button
              onClick={() => setRange('1y')}
              className={`rounded-full px-3 py-1 transition cursor-pointer ${
                range === '1y' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              1 año
            </button>
          </div>
        </div>
        <div className="mt-4">
          <LineChart
            labels={chartData.labels}
            values={chartData.values}
            height={220}
          />
        </div>
      </div>

      {/* Ahorro estimado */}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-brand-600 p-6 text-white shadow-lg shadow-blue-600/30">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
            <TrendingDown size={17} />
          </span>
          <p className="mt-4 text-xs font-semibold text-blue-100">Ahorro Estimado</p>
          <p className="mt-1 text-[11px] leading-relaxed text-blue-200">
            Este mes han ahorrado un 12% comparado al mes anterior optimizando compras.
          </p>
          <p className="mt-3 text-3xl font-extrabold">
            +$145.00 <span className="text-xs font-medium text-blue-200">Fondo de reserva</span>
          </p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60" />
      </div>
    </Layout>
  )
}
