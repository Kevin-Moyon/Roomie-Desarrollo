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
  Mail,
  Copy,
  Check,
  X,
  Shield
} from 'lucide-react'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { api, type Household, type Member, getCurrentUser } from '../lib/api'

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

  // WhatsApp Meta Cloud API settings states
  const [waToken, setWaToken] = useState('')
  const [waPhoneId, setWaPhoneId] = useState('')
  const [waRecipient, setWaRecipient] = useState('')

  // Role Request states
  const currentUser = getCurrentUser()
  const isMember = currentUser.role === 'MIEMBRO'
  const [requestStatus, setRequestStatus] = useState('')
  const [requestSent, setRequestSent] = useState(false)
  const [adminAlertOpen, setAdminAlertOpen] = useState(false)

  const requestAdminRole = async () => {
    setRequestStatus('Enviando solicitud...')
    try {
      await api.post('/role_requests', {
        user_id: currentUser.id,
        name: currentUser.name,
        requested_role: 'ADMIN'
      })
      setRequestSent(true)
      setRequestStatus('✓ Solicitud de administración enviada con éxito.')
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Error al enviar la solicitud.'
      setRequestStatus(msg)
    }
  }

  // Invitar miembro states (RS-13)
  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteCopied, setInviteCopied] = useState(false)
  const [inviteStatus, setInviteStatus] = useState('')

  const copyInviteCode = () => {
    const code = household?.invite_code || 'RSC-2026'
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code)
      } else {
        // Fallback for non-secure / local iframe sandboxes
        const textArea = document.createElement("textarea")
        textArea.value = code
        textArea.style.position = "fixed"
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
      }
      setInviteCopied(true)
      setTimeout(() => setInviteCopied(false), 2000)
    } catch {
      // ignore clipboard error
    }
  }

  const toggleRole = async (member: Member) => {
    if (isMember) return
    if (member.id === currentUser.id) {
      setAdminAlertOpen(true)
      return
    }
    const newRole = member.role === 'ADMIN' ? 'MIEMBRO' : 'ADMIN'
    try {
      await api.put(`/users/${member.id}`, { role: newRole })
      setRoomies((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, role: newRole } : m))
      )
    } catch {
      // ignore API failure
    }
  }

  const sendEmailInvitation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setInviteStatus('Enviando invitación...')
    try {
      await api.post('/notifications', {
        type: 'tarea',
        message: `Invitación enviada al correo ${inviteEmail.trim()}`
      })
      setInviteStatus(`✓ Invitación enviada con éxito a ${inviteEmail.trim()}`)
      setInviteEmail('')
      setTimeout(() => setInviteStatus(''), 4500)
    } catch {
      setInviteStatus('Error al enviar la invitación. Inténtalo de nuevo.')
    }
  }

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
        setWaToken(h.wa_token || '')
        setWaPhoneId(h.wa_phone_id || '')
        setWaRecipient(h.wa_recipient || '')
      })
      .catch(() => {})
  }, [])

  const saveHousehold = async () => {
    if (isMember) return
    setSaving(true)
    setSaved(false)
    try {
      const updated = await api.put<Household>(`/households/${household?.id ?? 1}`, {
        name: name.trim() || 'Residencia Santa Clara',
        budget_limit: Number(budget.replace(/[^0-9.]/g, '')) || 0,
        currency: currency.split(' ')[0],
        wa_token: waToken.trim(),
        wa_phone_id: waPhoneId.trim(),
        wa_recipient: waRecipient.trim()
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
                disabled={isMember}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Método de división por defecto
                </label>
                <select 
                  disabled={isMember}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option>Equitativa (Partes iguales)</option>
                  <option>Por consumo</option>
                  <option>Por acuerdo</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Criterio del motor IA
                </label>
                <select 
                  disabled={isMember}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 disabled:opacity-60 disabled:cursor-not-allowed"
                >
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
                  disabled={isMember}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Moneda
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  disabled={isMember}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 disabled:opacity-60 disabled:cursor-not-allowed"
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
                disabled={saving || isMember}
                className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed"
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

          {/* Integración Real WhatsApp (Meta API) */}
          {!isMember && (
            <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <MessageCircle size={15} />
                </span>
                Integración API WhatsApp (Meta Cloud)
              </h2>
              <p className="mt-1 text-[11px] text-slate-400">
                Configura los parámetros para que el servidor envíe notificaciones reales de plantilla a tu teléfono.
              </p>
              
              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-[10px] font-bold tracking-widest text-slate-400">
                    TOKEN DE ACCESO TEMPORAL / PERMANENTE
                  </label>
                  <input
                    type="password"
                    value={waToken}
                    onChange={(e) => setWaToken(e.target.value)}
                    placeholder="EAAGb..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] font-bold tracking-widest text-slate-400">
                      ID DEL TELÉFONO (PHONE ID)
                    </label>
                    <input
                      type="text"
                      value={waPhoneId}
                      onChange={(e) => setWaPhoneId(e.target.value)}
                      placeholder="10928374..."
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold tracking-widest text-slate-400">
                      TELÉFONO DESTINO (EJ: 59399...)
                    </label>
                    <input
                      type="text"
                      value={waRecipient}
                      onChange={(e) => setWaRecipient(e.target.value)}
                      placeholder="593998877666"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Solicitud de Rol (Solo Miembros) */}
          {isMember && (
            <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
              <h2 className="text-sm font-bold text-slate-900">Privilegios de Administrador</h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Actualmente eres un **Miembro** del hogar con permisos de solo lectura. Para editar gastos o existencias, debes solicitar ser Administrador.
              </p>
              <div className="mt-4">
                <button
                  onClick={requestAdminRole}
                  disabled={requestSent}
                  className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700 disabled:opacity-60 cursor-pointer"
                >
                  {requestSent ? 'Solicitud Pendiente' : 'Solicitar ser Administrador'}
                </button>
                {requestStatus && (
                  <p className="mt-2 text-xs font-semibold text-slate-600">{requestStatus}</p>
                )}
              </div>
            </div>
          )}

          {/* Gestión de roomies */}
          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Gestión de Roomies</h2>
              <button 
                onClick={() => { setInviteModalOpen(true); setInviteStatus(''); setInviteEmail(''); }}
                disabled={isMember}
                className="rounded-xl border border-brand-200 px-4 py-2 text-xs font-bold text-brand-600 transition hover:bg-brand-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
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
                    <button
                      onClick={() => !isMember && toggleRole(r)}
                      disabled={isMember}
                      title={isMember ? "Acción exclusiva de Administrador" : "Haz clic para cambiar el rol del miembro"}
                      className={`rounded-md px-2.5 py-1 text-[9px] font-extrabold tracking-widest transition hover:opacity-85 disabled:opacity-90 disabled:cursor-not-allowed cursor-pointer ${
                        r.role === 'ADMIN'
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {r.role}
                    </button>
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

      {/* Modal Invitar Miembro (RS-13) */}
      {inviteModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => setInviteModalOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/10"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Invitar Miembro</h2>
              <button 
                onClick={() => setInviteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Agrega nuevos compañeros a tu hogar compartido en RoomSync.
            </p>

            {/* Código de Invitación Copiable */}
            <div className="mt-5 rounded-2xl bg-brand-50/50 p-4 border border-brand-100/50">
              <p className="text-[10px] font-bold text-brand-700 tracking-wider uppercase">Código de acceso del hogar</p>
              <div className="mt-2 flex items-center justify-between bg-white rounded-xl border border-slate-100 p-2 pl-3">
                <span className="font-mono font-bold text-slate-800 text-sm tracking-wide">
                  {household?.invite_code || 'RSC-2026'}
                </span>
                <button 
                  onClick={copyInviteCode}
                  className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[10px] font-semibold text-white hover:bg-slate-800 transition"
                >
                  {inviteCopied ? (
                    <>
                      <Check size={11} /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy size={11} /> Copiar
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2 text-[10px] text-slate-400 leading-normal">
                Tus roomies pueden ingresar este código al crear o unirse a un hogar para sincronizarse de inmediato.
              </p>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-100" />
              <span className="text-[10px] text-slate-400 tracking-wider uppercase">O enviar invitación por email</span>
              <span className="h-px flex-1 bg-slate-100" />
            </div>

            {/* Formulario de Email */}
            <form onSubmit={sendEmailInvitation} className="mt-4">
              <label className="block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                Correo Electrónico
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
                <Mail size={15} className="text-slate-400" />
                <input 
                  type="email" 
                  placeholder="roomie@roomsync.com" 
                  value={inviteEmail} 
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-300"
                  required
                />
              </div>
              
              {inviteStatus && (
                <p className="mt-3 text-xs font-semibold text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {inviteStatus}
                </p>
              )}

              <div className="mt-6 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cerrar
                </button>
                <button 
                  type="submit"
                  className="flex-1 rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700"
                >
                  Enviar Acceso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Alerta Premium Administrador (Acción Bloqueada) */}
      {adminAlertOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => setAdminAlertOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/10 text-center text-xs"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500">
              <Shield size={22} className="animate-pulse" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-slate-900">Acción Protegida</h3>
            <p className="mt-2.5 text-slate-500 leading-relaxed">
              No puedes degradar tu propio rol de **Administrador**. Para transferir la administración del hogar, otro miembro debe solicitar el cargo y tú debes concederlo.
            </p>
            <button
              onClick={() => setAdminAlertOpen(false)}
              className="mt-6 w-full rounded-xl bg-slate-950 py-2.5 font-bold text-white hover:bg-slate-900 transition cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </Layout>
  )
}
