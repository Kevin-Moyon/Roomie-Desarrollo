import { useEffect, useState } from 'react'
import { Mail, Shield, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { api, type Member, getCurrentUser } from '../lib/api'

export default function Perfil() {
  const navigate = useNavigate()
  const currentUser = getCurrentUser()
  const [user, setUser] = useState<Member>(currentUser)
  const [fullName, setFullName] = useState(currentUser.name)
  const [phone, setPhone] = useState('+593 99 000 0000')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [roleRequests, setRoleRequests] = useState<any[]>([])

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
    const active = getCurrentUser()
    setUser(active)
    setFullName(active.name)
    if (active.role === 'ADMIN') {
      api.get<any[]>('/role_requests').then(setRoleRequests).catch(() => {})
    }
  }, [])

  const save = async () => {
    if (!user) return
    setSaving(true)
    setSaved(false)
    try {
      const updated = await api.put<Member>(`/users/${user.id}`, {
        name: fullName.trim() || user.name,
      })
      setUser(updated)
      setFullName(updated.name)
      localStorage.setItem('currentUser', JSON.stringify(updated))
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      // API inactiva
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout title="Perfil">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm shadow-slate-200/60">
          <div className="flex justify-center">
            <Avatar name={user?.name ?? 'Usuario'} size={72} />
          </div>
          <h1 className="mt-4 text-lg font-extrabold text-slate-900">
            {user?.name ?? 'Usuario'}
          </h1>
          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <Mail size={12} /> {user?.email ?? 'correo@roomsync.com'}
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[10px] font-extrabold tracking-widest text-brand-600">
            <Shield size={11} /> {user?.role ?? 'MIEMBRO'}
          </span>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
          <label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            Nombre completo
          </label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <label className="mt-4 block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            Teléfono (WhatsApp)
          </label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={save}
                disabled={saving || !user}
                className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Guardando…' : 'Guardar Cambios'}
              </button>
              {saved && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Cambios guardados con éxito
                </span>
              )}
            </div>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 px-5 py-2.5 text-xs font-bold text-rose-500 transition hover:bg-rose-50"
            >
              <LogOut size={13} /> Cerrar Sesión
            </button>
          </div>
        </div>

        {/* Solicitudes de Administración Pendientes */}
        {user?.role === 'ADMIN' && roleRequests.length > 0 && (
          <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Solicitudes de Administración</h2>
            <div className="space-y-3">
              {roleRequests.map((req) => (
                <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 bg-slate-50/50">
                  <div className="leading-tight text-xs">
                    <p className="font-semibold text-slate-700">{req.name} solicita ser Administrador</p>
                    <p className="text-[10px] text-slate-400">¿Deseas concederle el puesto y pasar a ser Miembro?</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRoleRequest(req.id, false)}
                      className="rounded-lg bg-white border border-slate-200 px-3.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Denegar
                    </button>
                    <button
                      onClick={() => handleRoleRequest(req.id, true)}
                      className="rounded-lg bg-brand-600 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-brand-700 shadow-md shadow-blue-600/10 cursor-pointer"
                    >
                      Aceptar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
