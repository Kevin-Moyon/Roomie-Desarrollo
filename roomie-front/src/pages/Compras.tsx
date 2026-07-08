import { useEffect, useState } from 'react'
import { ShoppingCart, Sparkles, ArrowRight, Check } from 'lucide-react'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { api, type InventoryItem } from '../lib/api'

const assignments = [
  { product: 'Papel Higiénico', assignee: 'Jefferson', reason: 'Balance de deudas (debe $23.10)', due: 'Hoy' },
  { product: 'Leche Entera', assignee: 'Sarith', reason: 'Turno rotativo semanal', due: 'En 3 días' },
  { product: 'Café en Grano', assignee: 'Kevin', reason: 'Historial de compras', due: 'Hoy' },
]

type ConfirmState = 'idle' | 'processing' | 'done'

export default function Compras() {
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [confirmState, setConfirmState] = useState<Record<string, ConfirmState>>({})

  useEffect(() => {
    api.get<InventoryItem[]>('/inventory').then(setInventory).catch(() => {})
  }, [])

  const confirm = async (a: (typeof assignments)[number]) => {
    if (confirmState[a.product] && confirmState[a.product] !== 'idle') return
    setConfirmState((prev) => ({ ...prev, [a.product]: 'processing' }))
    try {
      const item = inventory.find((i) => i.name === a.product)
      if (item) {
        // Valida la compra: reabastece el producto y registra la notificación
        await api.put(`/inventory/confirm/${item.id}`, { assignee: a.assignee })
      } else {
        await api.post('/notifications', {
          type: 'compra',
          message: `Compra confirmada: ${a.product} (${a.assignee})`,
        })
      }
      setConfirmState((prev) => ({ ...prev, [a.product]: 'done' }))
    } catch {
      setConfirmState((prev) => ({ ...prev, [a.product]: 'idle' }))
    }
  }

  return (
    <Layout title="Compras Inteligentes">
      <div className="rounded-2xl bg-gradient-to-r from-brand-600 to-blue-500 p-6 text-white shadow-lg shadow-blue-600/30">
        <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase">
          <Sparkles size={12} /> Motor de asignación IA
        </p>
        <h1 className="mt-2 text-xl font-extrabold">Próximas compras asignadas</h1>
        <p className="mt-1 text-xs text-blue-100">
          El sistema asigna al responsable según el criterio de equidad configurado por el grupo.
        </p>
      </div>

      <div className="mt-6 space-y-3">
        {assignments.map((a) => {
          const state = confirmState[a.product] ?? 'idle'
          return (
            <div
              key={a.product}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm shadow-slate-200/60"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <ShoppingCart size={17} />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-800">{a.product}</p>
                  <p className="text-[11px] text-slate-400">{a.reason}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <Avatar name={a.assignee} size={28} /> {a.assignee}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    state === 'done'
                      ? 'bg-emerald-50 text-emerald-600'
                      : a.due === 'Hoy'
                        ? 'bg-rose-50 text-rose-500'
                        : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  {state === 'done' ? 'Reabastecido' : a.due}
                </span>
                <button
                  onClick={() => confirm(a)}
                  disabled={state !== 'idle'}
                  className={`flex items-center gap-1 rounded-xl px-3.5 py-2 text-[11px] font-semibold text-white transition disabled:cursor-default ${
                    state === 'done'
                      ? 'bg-emerald-500'
                      : 'bg-brand-600 hover:bg-brand-700 disabled:opacity-70'
                  }`}
                >
                  {state === 'processing' ? (
                    'Procesando…'
                  ) : state === 'done' ? (
                    <>
                      <Check size={12} /> Confirmado
                    </>
                  ) : (
                    <>
                      Confirmar <ArrowRight size={12} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </Layout>
  )
}
