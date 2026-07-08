import { useEffect, useState } from 'react'
import {
  Search,
  Sparkles,
  Droplets,
  Package,
  Leaf,
  Pencil,
  Filter,
  Milk,
  Apple,
  FlaskConical,
  Egg,
  Wheat,
  Coffee,
} from 'lucide-react'
import Layout from '../components/Layout'
import { Progress } from '../components/charts'
import { api, type InventoryItem } from '../lib/api'

const fallbackItems: InventoryItem[] = [
  { id: 1, name: 'Leche Entera', quantity: '1.2L', consumption: 'Último uso: hace 2 horas', next_purchase: 'En 3 días', stock_pct: 25, status: 'BAJO STOCK' },
  { id: 2, name: 'Papel Higiénico', quantity: '4 u.', consumption: 'Crítico: comprar pronto', next_purchase: 'Hoy', stock_pct: 8, status: 'AGOTADO' },
  { id: 3, name: 'Detergente Líquido', quantity: '3.5L', consumption: 'Uso promedio: 100ml/día', next_purchase: 'En 20 días', stock_pct: 70, status: 'EN STOCK' },
  { id: 4, name: 'Frutas Variadas', quantity: '1.5kg', consumption: 'Consumir antes de: 2 días', next_purchase: 'En 5 días', stock_pct: 80, status: 'EN STOCK' },
  { id: 5, name: 'Huevos (Docena)', quantity: '6 unidades', consumption: '2 u. / día', next_purchase: 'En 3 días', stock_pct: 50, status: 'EN STOCK' },
  { id: 6, name: 'Arroz Integral', quantity: '2.5 kg', consumption: '0.2 kg / día', next_purchase: 'En 12 días', stock_pct: 65, status: 'EN STOCK' },
  { id: 7, name: 'Café en Grano', quantity: '0.1 kg', consumption: '30g / día', next_purchase: 'Hoy', stock_pct: 10, status: 'BAJO STOCK' },
]

const badge: Record<string, string> = {
  'BAJO STOCK': 'bg-amber-400 text-white',
  AGOTADO: 'bg-rose-500 text-white',
  'EN STOCK': 'bg-emerald-500 text-white',
}

const barColor: Record<string, string> = {
  'BAJO STOCK': 'bg-amber-400',
  AGOTADO: 'bg-rose-500',
  'EN STOCK': 'bg-emerald-500',
}

const productIcon: Record<string, typeof Milk> = {
  'Leche Entera': Milk,
  'Papel Higiénico': Package,
  'Detergente Líquido': FlaskConical,
  'Frutas Variadas': Apple,
  'Huevos (Docena)': Egg,
  'Arroz Integral': Wheat,
  'Café en Grano': Coffee,
}

const dueChip = (v: string) =>
  v === 'Hoy'
    ? 'bg-rose-50 text-rose-500'
    : 'bg-emerald-50 text-emerald-600'

export default function Inventario() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [added, setAdded] = useState<Record<string, boolean>>({})
  const [processing, setProcessing] = useState<Record<string, boolean>>({})

  useEffect(() => {
    api
      .get<InventoryItem[]>('/inventory')
      .then((rows) => setItems([...rows].sort((a, b) => a.id - b.id)))
      .catch(() => setItems(fallbackItems))
      .finally(() => setLoading(false))
  }, [])

  const addToList = async (key: string, message: string) => {
    if (added[key] || processing[key]) return
    setProcessing((prev) => ({ ...prev, [key]: true }))
    try {
      await api.post('/notifications', { type: 'compra', message })
      setAdded((prev) => ({ ...prev, [key]: true }))
    } catch {
      // la API no está disponible; no marcamos como añadido
    } finally {
      setProcessing((prev) => ({ ...prev, [key]: false }))
    }
  }

  const filtered = items.filter((i) => i.name.toLowerCase().includes(query.toLowerCase()))
  const cards = filtered.slice(0, 4)
  const table = filtered.slice(4)

  return (
    <Layout title="Inventario Inteligente">
      {/* Buscador */}
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 sm:max-w-xs">
        <Search size={15} className="text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar productos..."
          className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-300"
        />
      </div>

      {/* Sugerencias de IA */}
      <p className="mt-6 flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-brand-600 uppercase">
        <Sparkles size={12} /> Sugerencias de IA
      </p>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        {[
          {
            key: 'leche',
            icon: Droplets,
            iconColor: 'bg-sky-50 text-sky-500',
            title: 'Leche próxima a agotarse',
            body: 'La leche se terminará en aproximadamente 3 días según el consumo histórico.',
            action: 'Añadir a lista →',
            message: 'Leche Entera añadida a la lista de compras del hogar',
          },
          {
            key: 'papel',
            icon: Package,
            iconColor: 'bg-amber-50 text-amber-500',
            title: 'Stock de Papel Higiénico',
            body: 'Restock recomendado. Solo quedan 4 rollos para 4 personas.',
            action: 'Comparar precios →',
            message: 'Papel Higiénico marcado para restock urgente',
          },
          {
            key: 'detergente',
            icon: Leaf,
            iconColor: 'bg-emerald-50 text-emerald-500',
            title: 'Optimización de Detergente',
            body: 'Comprar la presentación de 5L ahorraría un 15% mensual en este producto.',
            action: 'Ver análisis →',
            message: 'Sugerencia de ahorro en Detergente aceptada (presentación 5L)',
          },
        ].map(({ key, icon: Icon, iconColor, title, body, action, message }) => (
          <div key={title} className="rounded-2xl bg-white p-5 shadow-sm shadow-slate-200/60">
            <div className="flex items-start gap-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconColor}`}>
                <Icon size={16} />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-800">{title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{body}</p>
                <button
                  onClick={() => addToList(key, message)}
                  disabled={processing[key]}
                  className={`mt-2 text-[11px] font-bold hover:underline disabled:opacity-60 ${
                    added[key] ? 'text-emerald-600' : 'text-brand-600'
                  }`}
                >
                  {processing[key]
                    ? 'Procesando…'
                    : added[key]
                      ? key === 'leche'
                        ? '✓ Registrado'
                        : '✓ Procesado'
                      : action}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Estado del inventario */}
      <h2 className="mt-8 text-sm font-bold text-slate-900">Estado del Inventario</h2>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading &&
          [1, 2, 3, 4].map((i) => (
            <div key={`skeleton-${i}`} className="overflow-hidden rounded-2xl bg-white shadow-sm shadow-slate-200/60">
              <div className="h-28 animate-pulse bg-slate-100" />
              <div className="space-y-2.5 p-4">
                <div className="h-3.5 w-28 animate-pulse rounded bg-slate-100" />
                <div className="h-1.5 w-full animate-pulse rounded-full bg-slate-100" />
                <div className="h-2.5 w-36 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        {!loading && cards.map((item) => {
          const Icon = productIcon[item.name] ?? Package
          return (
            <div key={item.id} className="overflow-hidden rounded-2xl bg-white shadow-sm shadow-slate-200/60">
              <div className="relative flex h-28 items-center justify-center bg-gradient-to-br from-brand-50 to-sky-100">
                <Icon size={40} className="text-brand-300" strokeWidth={1.5} />
                <span
                  className={`absolute top-2.5 right-2.5 rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wide ${badge[item.status]}`}
                >
                  {item.status}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800">{item.name}</p>
                  <p className="text-xs font-semibold text-slate-500">{item.quantity}</p>
                </div>
                <Progress pct={item.stock_pct} color={barColor[item.status]} className="mt-2.5" />
                <p className="mt-2 text-[10px] tracking-wide text-slate-400 uppercase">
                  {item.consumption}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Detalle de productos */}
      <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Detalle de Productos</h2>
          <button className="flex items-center gap-1.5 text-xs font-semibold text-brand-600">
            <Filter size={13} /> Filtros
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                <th className="pb-3 font-medium">Producto</th>
                <th className="pb-3 font-medium">Cantidad Actual</th>
                <th className="pb-3 font-medium">Tasa de Consumo</th>
                <th className="pb-3 font-medium">Próxima Compra</th>
                <th className="pb-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                [1, 2, 3].map((i) => (
                  <tr key={`skeleton-${i}`} className="border-b border-slate-50 last:border-0">
                    {[32, 20, 20, 14, 6].map((w, j) => (
                      <td key={j} className="py-3.5">
                        <div
                          className="h-3.5 animate-pulse rounded bg-slate-100"
                          style={{ width: `${w * 4}px` }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              {!loading && table.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No hay productos que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
              {!loading && table.map((item) => {
                const Icon = productIcon[item.name] ?? Package
                return (
                  <tr key={item.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3.5">
                      <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400">
                          <Icon size={15} />
                        </span>
                        {item.name}
                      </span>
                    </td>
                    <td className="py-3.5 text-slate-600">{item.quantity}</td>
                    <td className="py-3.5 text-slate-600">{item.consumption}</td>
                    <td className="py-3.5">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${dueChip(item.next_purchase)}`}>
                        {item.next_purchase}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <button className="text-brand-500 hover:text-brand-700" aria-label={`Editar ${item.name}`}>
                        <Pencil size={14} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  )
}
