import { useEffect, useState } from 'react'
import {
  Home,
  MessageCircle,
  CloudUpload,
  Bell,
  MoreVertical,
  History,
  Settings2,
  Wallet,
  Package,
} from 'lucide-react'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { api, type Household, type Member } from '../lib/api'

const fallbackRoomies: Member[] = [
  { id: 1, name: 'Carlos Rodríguez', email: '', role: 'ADMIN', status: 'Pagado', balance: 0 },
  { id: 2, name: 'Sofía Martínez', email: '', role: 'MIEMBRO', status: 'Pagado', balance: 0 },
]

const currencyOptions = ['USD - Dólar Estadounidense', 'EUR - Euro']

export default function Configuracion() {
  const [roomies, setRoomies] = useState<Member[]>(fallbackRoomies)
  const [household, setHousehold] = useState<Household | null>(null)
  const [name, setName] = useState('Residencia Santa Clara')
  const [budget, setBudget] = useState('$ 2500')
  const [currency, setCurrency] = useState(currencyOptions[0])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api
      .get<Member[]>('/users')
      .then((rows) => rows.length && setRoomies([...rows].sort((a, b) => a.id - b.id)))
      .catch(() => {})
    api
      .get<Household[]>('/households')
      .then((rows) => {
        const h = rows[0]
        if (!h) return
        setHousehold(h)
        setName(h.name)
        setBudget(`$ ${h.budget_limit}`)
        setCurrency(currencyOptions.find((c) => c.startsWith(h.currency)) ?? currencyOptions[0])
      })
      .catch(() => {})
  }, [])

  const saveHousehold = async () => {
    setSaving(true)
    setSaved(false)
    try {
      const updated = await api.put<Household>(`/households/${household?.id ?? 1}`, {
        name: name.trim() || 'Residencia Santa Clara',
        budget_limit: Number(budget.replace(/[^0-9.]/g, '')) || 0,
        currency: currency.split(' ')[0],
      })
      setHousehold(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      // API inactiva: no mostramos confirmación
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout>
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
        Configuración del Sistema
      </h1>
      <p className="mt-1 text-xs text-slate-400">
        Personaliza los parámetros de convivencia, automatización e integraciones.
      </p>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {/* Perfil del hogar */}
          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Home size={15} />
              </span>
              Perfil del Hogar
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Define las reglas de negocio de tu residencia.
            </p>
            <div className="mt-5">
              <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                Nombre de la residencia
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Método de división por defecto
                </label>
                <select className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500">
                  <option>Equitativa (Partes iguales)</option>
                  <option>Por consumo</option>
                  <option>Por acuerdo</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Criterio del motor IA
                </label>
                <select className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500">
                  <option>Equidad (Balance de deudas)</option>
                  <option>Turno rotativo</option>
                  <option>Historial de compras</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Límite de presupuesto mensual
                </label>
                <input
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Moneda
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500"
                >
                  {currencyOptions.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={saveHousehold}
                disabled={saving}
                className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Guardando…' : 'Guardar Parámetros'}
              </button>
              {saved && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Cambios guardados con éxito
                </span>
              )}
            </div>
          </div>

          {/* Gestión de roomies */}
          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Gestión de Roomies</h2>
              <button className="rounded-xl border border-brand-200 px-4 py-2 text-xs font-bold text-brand-600 transition hover:bg-brand-50">
                Invitar Miembro
              </button>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">Roles y control de acceso del hogar.</p>
            <ul className="mt-4 divide-y divide-slate-50">
              {roomies.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-3">
                  <span className="flex items-center gap-3 text-xs font-semibold text-slate-700">
                    <Avatar name={r.name} size={32} /> {r.name}
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-md px-2.5 py-1 text-[9px] font-extrabold tracking-widest ${
                        r.role === 'ADMIN'
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {r.role}
                    </span>
                    <button className="text-slate-300 hover:text-slate-500" aria-label="Opciones">
                      <MoreVertical size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div className="text-[11px] text-slate-500">
                <p className="font-bold text-slate-700">
                  Plan Actual: Premium Core{' '}
                  <span className="ml-1 font-semibold text-amber-500">90% capacidad</span>
                </p>
                <p className="mt-0.5">
                  <span className="font-semibold">Cupos roomies:</span> 4 de 5 utilizados ·{' '}
                  <span className="font-semibold">Cloud storage:</span> 2.1GB de 5GB
                </p>
              </div>
              <button className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800">
                Upgrade Plan
              </button>
            </div>
          </div>
        </div>

        {/* Integraciones + auditoría */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Settings2 size={15} className="text-brand-600" /> Integraciones
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">Conectividad y almacenamiento.</p>
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-slate-100 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <MessageCircle size={14} className="text-emerald-500" /> WhatsApp Business API
                  </span>
                  <span className="h-5 w-9 rounded-full bg-emerald-500 p-0.5">
                    <span className="ml-4 block h-4 w-4 rounded-full bg-white shadow" />
                  </span>
                </div>
                <span className="mt-1.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold tracking-wide text-emerald-600">
                  ● CONECTADO
                </span>
                <p className="mt-1 text-[11px] text-slate-400">
                  Envío automático de recibos y recordatorios de pago semanales.
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3.5">
                <span className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <CloudUpload size={14} className="text-sky-500" /> Almacenamiento Cloud
                </span>
                <p className="mt-1 text-[11px] text-slate-400">
                  Respaldo automático de documentos legales.
                </p>
                <select className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 outline-none">
                  <option>Google Drive (Recomendado)</option>
                  <option>Dropbox</option>
                </select>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5">
                <span className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Bell size={14} className="text-brand-600" /> Alertas Push
                </span>
                <span className="h-5 w-9 rounded-full bg-emerald-500 p-0.5">
                  <span className="ml-4 block h-4 w-4 rounded-full bg-white shadow" />
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <History size={15} className="text-slate-400" /> Log de Auditoría
              </h2>
              <span className="rounded-full border border-slate-200 px-2 py-0.5 text-[9px] font-bold tracking-wide text-slate-400 uppercase">
                Orden cronológico
              </span>
            </div>
            <ul className="mt-4 space-y-4 border-l-2 border-slate-100 pl-4">
              <li>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Settings2 size={12} className="text-brand-500" /> Parámetros del motor IA actualizados
                </p>
                <p className="text-[11px] text-slate-400">
                  Modo "Equidad" activado por Sistema. <span className="text-slate-300">Hace 10 min</span>
                </p>
              </li>
              <li>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Wallet size={12} className="text-emerald-500" /> Cambio en límite presupuestario
                </p>
                <p className="text-[11px] text-slate-400">
                  De $2,000 a $2,500 por Carlos R. <span className="text-slate-300">Hoy, 10:45 AM</span>
                </p>
              </li>
              <li>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Package size={12} className="text-amber-500" /> Alerta de stock: Artículos de limpieza
                </p>
                <p className="text-[11px] text-slate-400">
                  Sugerencia automática de compra generada. <span className="text-slate-300">Ayer, 04:30 PM</span>
                </p>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Layout>
  )
}
