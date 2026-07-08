import { useEffect, useState } from 'react'
import { Mail, Shield, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { api, type Member } from '../lib/api'

export default function Perfil() {
  const navigate = useNavigate()
  const [user, setUser] = useState<Member | null>(null)
  const [fullName, setFullName] = useState('Esteban Fabian Larrea Ortiz')
  const [phone, setPhone] = useState('+593 99 000 0000')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api
      .get<Member[]>('/users')
      .then((rows) => {
        const admin = rows.find((u) => u.role === 'ADMIN')
        if (admin) {
          setUser(admin)
          setFullName(admin.name)
        }
      })
      .catch(() => {})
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
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      // API inactiva: no mostramos confirmación
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout title="Perfil">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm shadow-slate-200/60">
          <div className="flex justify-center">
            <Avatar name={user?.name ?? 'Esteban Larrea'} size={72} />
          </div>
          <h1 className="mt-4 text-lg font-extrabold text-slate-900">
            {user?.name ?? 'Esteban Larrea'}
          </h1>
          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <Mail size={12} /> {user?.email ?? 'esteban@roomsync.com'}
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[10px] font-extrabold tracking-widest text-brand-600">
            <Shield size={11} /> ADMINISTRADOR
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
      </div>
    </Layout>
  )
}
