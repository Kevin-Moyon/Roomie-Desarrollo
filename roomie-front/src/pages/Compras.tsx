import { useEffect, useState } from 'react'
import { ShoppingCart, Sparkles, ArrowRight, Check } from 'lucide-react'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { api } from '../lib/api'

export interface ShoppingItem {
  id: number
  product: string
  assignee: string
  reason: string
  due: string
  status: string
}

type ConfirmState = 'idle' | 'processing' | 'done'

export default function Compras() {
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([])
  const [confirmState, setConfirmState] = useState<Record<number, ConfirmState>>({})

  const loadData = async () => {
    try {
      const list = await api.get<ShoppingItem[]>('/shopping_list')
      // Mostrar primero los pendientes
      setShoppingList([...list].sort((a, b) => {
        if (a.status === b.status) return b.id - a.id
        return a.status === 'done' ? 1 : -1
      }))
    } catch {
      // Fallback si la API no está disponible
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const confirm = async (item: ShoppingItem) => {
    if (item.status === 'done' || (confirmState[item.id] && confirmState[item.id] !== 'idle')) return
    setConfirmState((prev) => ({ ...prev, [item.id]: 'processing' }))
    try {
      // RS-06: Persistir el cambio de estado de compra en la base de datos de manera permanente
      await api.put(`/shopping_list/confirm/${item.id}`, { assignee: item.assignee })
      
      setShoppingList((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, status: 'done' } : x))
      )
      setConfirmState((prev) => ({ ...prev, [item.id]: 'done' }))
    } catch {
      setConfirmState((prev) => ({ ...prev, [item.id]: 'idle' }))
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
        {shoppingList.length === 0 && (
          <div className="text-center py-8 text-xs text-slate-400 bg-white rounded-2xl shadow-sm border border-slate-100">
            No hay compras asignadas en este momento.
          </div>
        )}
        {shoppingList.map((a) => {
          const isConfirmed = a.status === 'done'
          const state = confirmState[a.id] ?? (isConfirmed ? 'done' : 'idle')
          return (
            <div
              key={a.id}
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
