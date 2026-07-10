import { useEffect, useState } from 'react'
import {
  Home,
  Bell,
  MessageCircle,
  Info,
  Headphones,
  Pencil,
  AlertTriangle,
  UserPlus,
  Trash2,
  CheckCircle2,
  History,
} from 'lucide-react'
import Layout from '../components/Layout'
import { api, type Household } from '../lib/api'

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      aria-pressed={on}
      className={`relative h-5.5 w-10 shrink-0 rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-slate-200'
        }`}
    >
      <span
        className={`absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all ${on ? 'left-5' : 'left-0.5'
          }`}
      />
    </button>
  )
}

const auditLog = [
  {
    icon: Pencil,
    color: 'text-brand-500 bg-brand-50',
    title: 'Límite de presupuesto actualizado',
    detail: 'Cambiado de $2,000 a $2,500 por Carlos R.',
    time: 'Hoy, 10:45 AM',
  },
  {
    icon: AlertTriangle,
    color: 'text-amber-500 bg-amber-50',
    title: 'Intento de acceso denegado',
    detail: 'IP no reconocida intentó acceder a Configuración.',
    time: 'Ayer, 11:20 PM',
  },
  {
    icon: UserPlus,
    color: 'text-sky-500 bg-sky-50',
    title: 'Nuevo usuario invitado',
    detail: 'Sofía Martínez ha sido invitada al hogar.',
    time: '12 Oct, 08:15 AM',
  },
  {
    icon: Trash2,
    color: 'text-rose-500 bg-rose-50',
    title: 'Documento eliminado',
    detail: '"Contrato_Antiguo.pdf" eliminado permanentemente.',
    time: '11 Oct, 04:30 PM',
  },
  {
    icon: CheckCircle2,
    color: 'text-emerald-500 bg-emerald-50',
    title: 'Sincronización bancaria exitosa',
    detail: 'Cuentas vinculadas actualizadas correctamente.',
    time: '10 Oct, 09:00 AM',
  },
]

const currencyOptions = ['USD - Dólar Estadounidense', 'EUR - Euro']

// Número de teléfono de soporte de WhatsApp configurable (Edítalo aquí)
const SUPPORT_PHONE_NUMBER = '593987470679'

export default function Notificaciones() {
  const [push, setPush] = useState(true)
  const [whatsapp, setWhatsapp] = useState(true)
  const [household, setHousehold] = useState<Household | null>(null)
  const [name, setName] = useState('Residencia Santa Clara')
  const [budget, setBudget] = useState('$ 2500')
  const [currency, setCurrency] = useState(currencyOptions[0])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const loadHousehold = async () => {
    try {
      const rows = await api.get<Household[]>('/households')
      const h = rows[0]
      if (!h) return
      setHousehold(h)
      setName(h.name)
      setBudget(`$ ${h.budget_limit}`)
      setCurrency(currencyOptions.find((c) => c.startsWith(h.currency)) ?? currencyOptions[0])

      // RS-09: Cargar la configuración real de notificaciones
      setPush(h.push_notifications === 1)
      setWhatsapp(h.whatsapp_notifications === 1)
    } catch { }
  }

  useEffect(() => {
    loadHousehold()
  }, [])

  const togglePush = async () => {
    const newValue = !push
    setPush(newValue)
    if (household) {
      try {
        await api.put(`/households/${household.id}`, {
          push_notifications: newValue ? 1 : 0
        })
      } catch { }
    }
  }

  const toggleWhatsapp = async () => {
    const newValue = !whatsapp
    setWhatsapp(newValue)
    if (household) {
      try {
        await api.put(`/households/${household.id}`, {
          whatsapp_notifications: newValue ? 1 : 0
        })
      } catch { }
    }
  }

  const saveHousehold = async () => {
    if (!household) return
    setSaving(true)
    setSaved(false)
    try {
      const updated = await api.put<Household>(`/households/${household.id}`, {
        name: name.trim() || 'Residencia Santa Clara',
        budget_limit: Number(budget.replace(/[^0-9.]/g, '')) || 0,
        currency: currency.split(' ')[0],
      })
      setHousehold(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      // API inactiva
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout>
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
        Configuración y Notificaciones
      </h1>
      <p className="mt-1 text-xs text-slate-400">
        Gestiona tu hogar y las vías de comunicación de RoomSync.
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
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {saving ? 'Guardando…' : 'Actualizar Ajustes'}
              </button>
              {saved && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Cambios guardados con éxito
                </span>
              )}
            </div>
          </div>

          {/* Logs de auditoría */}
          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <History size={15} className="text-slate-400" /> Logs de Auditoría
              </h2>
              <span className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-400">
                Últimas 5 acciones
              </span>
            </div>
            <ul className="mt-4 space-y-3">
              {auditLog.map(({ icon: Icon, color, title, detail, time }) => (
                <li key={title} className="flex items-start gap-3 rounded-xl border border-slate-100 p-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${color}`}>
                    <Icon size={14} />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-semibold text-slate-700">{title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{detail}</p>
                    <p className="mt-1 text-[10px] text-slate-300">{time}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Centro de notificaciones */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <h2 className="text-sm font-bold text-slate-900">Centro de Notificaciones</h2>
            <div className="mt-5 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Bell size={14} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-700">Alertas Push</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                      Recibe avisos inmediatos en tu dispositivo sobre nuevos gastos y recordatorios.
                    </p>
                  </div>
                </div>
                <Toggle on={push} onChange={togglePush} />
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-500">
                    <MessageCircle size={14} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-700">WhatsApp Business API</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                      Automatiza reportes semanales y confirmaciones de pago directamente a tu chat.
                    </p>
                    {whatsapp && (
                      <span className="mt-1.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold tracking-wide text-emerald-600">
                        ✓ API CONECTADA
                      </span>
                    )}
                  </div>
                </div>
                <Toggle on={whatsapp} onChange={toggleWhatsapp} />
              </div>
            </div>
            <div className="mt-6 rounded-xl bg-brand-50/70 p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-brand-700 uppercase">
                <Info size={11} /> Nota de privacidad
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                RoomSync cifra todos los datos transmitidos a través de WhatsApp Business API. No
                compartimos información con terceros sin tu consentimiento explícito.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 text-center shadow-sm shadow-slate-200/60">
            <p className="text-xs text-slate-400">¿Necesitas ayuda con la configuración?</p>
            {/* RS-14: Redireccionar el evento de clic para abrir soporte técnico en WhatsApp */}
            <button
              onClick={() => {
                const msg = encodeURIComponent("Hola, necesito ayuda técnica con la configuración del hogar en RoomSync.");
                window.open(`https://api.whatsapp.com/send?phone=${SUPPORT_PHONE_NUMBER}&text=${msg}`, '_blank');
              }}
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-brand-200 px-5 py-2.5 text-xs font-bold text-brand-600 transition hover:bg-brand-50 cursor-pointer"
            >
              <Headphones size={14} /> Contactar Soporte
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
