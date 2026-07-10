import { useCallback, useEffect, useState, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import {
  TrendingUp,
  QrCode,
  ScanLine,
  Filter,
  Download,
  CheckCircle2,
  Clock3,
  Pencil,
  Trash2,
  X,
  Camera,
  Upload as UploadIcon
} from 'lucide-react'
import jsQR from 'jsqr'
import Layout from '../components/Layout'
import Avatar from '../components/Avatar'
import { BarChart, Donut } from '../components/charts'
import { api, type Expense, type Member, getCurrentUser } from '../lib/api'

const categoryChip: Record<string, string> = {
  Alimentación: 'bg-sky-50 text-sky-600',
  Internet: 'bg-cyan-50 text-cyan-600',
  Arriendo: 'bg-blue-50 text-blue-600',
  Servicios: 'bg-violet-50 text-violet-600',
  Limpieza: 'bg-emerald-50 text-emerald-600',
}

const emptyForm = { detail: '', amount: '', category: 'Alimentación', paid_by: 'Tú', status: 'Pendiente' }

const byId = (a: { id: number }, b: { id: number }) => a.id - b.id

export default function Gastos() {
  const location = useLocation()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)

  // QR and Scan states (RS-04, RS-05)
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const [qrDetails, setQrDetails] = useState<{ name: string; qrImageUrl: string } | null>(null)

  const [scanModalOpen, setScanModalOpen] = useState(false)
  const [scanResult, setScanResult] = useState<{ userId: number; name: string; amount: number } | null>(null)
  const [scanError, setScanError] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const [settlingQr, setSettlingQr] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)

  const openQrModal = async () => {
    const user = getCurrentUser()
    try {
      const res = await api.get<{ name: string; qrImageUrl: string }>(`/payments/qr?userId=${user.id}`)
      setQrDetails(res)
      setQrModalOpen(true)
    } catch {
      setQrDetails({
        name: user.name,
        qrImageUrl: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=roomsync:pay?userId=${user.id}%26name=${encodeURIComponent(user.name)}%26amount=0.00`
      })
      setQrModalOpen(true)
    }
  }

  const handleScannedData = (data: string) => {
    if (data.startsWith('roomsync:pay?')) {
      try {
        const urlParams = new URLSearchParams(data.split('?')[1])
        const userId = Number(urlParams.get('userId'))
        const name = decodeURIComponent(urlParams.get('name') || '')
        const amount = Number(urlParams.get('amount') || 0)
        if (userId && name) {
          setScanResult({ userId, name, amount })
          setScanError('')
        } else {
          setScanError('El código QR no contiene datos válidos de RoomSync.')
        }
      } catch (err) {
        setScanError('Error al decodificar los datos del código QR.')
      }
    } else {
      setScanError('Código QR no reconocido como formato de pago de RoomSync.')
    }
  }

  const startCamera = async () => {
    setScanError('')
    setCameraActive(true)
    setScanResult(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.setAttribute('playsinline', 'true')
        videoRef.current.play()
        animationFrameRef.current = requestAnimationFrame(tick)
      }
    } catch (err) {
      setScanError('No se pudo acceder a la cámara. Concede los permisos necesarios.')
      setCameraActive(false)
    }
  }

  const stopCamera = () => {
    setCameraActive(false)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
  }

  const tick = () => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      const canvas = canvasRef.current || document.createElement('canvas')
      const video = videoRef.current
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        })
        if (code) {
          stopCamera()
          handleScannedData(code.data)
          return
        }
      }
    }
    if (cameraActive) {
      animationFrameRef.current = requestAnimationFrame(tick)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setScanError('')
    setScanResult(null)
    stopCamera()
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0)
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const code = jsQR(imageData.data, imageData.width, imageData.height)
          if (code) {
            handleScannedData(code.data)
          } else {
            setScanError('No se pudo detectar ningún código QR en la imagen.')
          }
        } else {
          setScanError('Error al procesar la imagen.')
        }
      }
      img.onerror = () => {
        setScanError('No se pudo cargar la imagen.')
      }
      img.src = event.target?.result as string
    }
    reader.readAsDataURL(file)
  }

  const confirmQrPayment = async () => {
    if (!scanResult) return
    setSettlingQr(true)
    try {
      const res = await api.post<{ users: Member[] }>('/payments/settle', { userId: scanResult.userId })
      setMembers([...res.users].sort(byId))
      setScanModalOpen(false)
      setScanResult(null)
      loadExpenses()
    } catch {
      setScanError('No se pudo liquidar el saldo del usuario.')
    } finally {
      setSettlingQr(false)
    }
  }

  // Modal crear/editar
  const [modalOpen, setModalOpen] = useState(
    new URLSearchParams(location.search).has('nuevo')
  )
  const [editing, setEditing] = useState<Expense | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Acciones por fila
  const [deletingId, setDeletingId] = useState<number | null>(null)

  // Filtros de transacciones y descargas
  const [categoryFilter, setCategoryFilter] = useState('Todos')
  const [statusFilter, setStatusFilter] = useState('Todos')
  const [showFilterPanel, setShowFilterPanel] = useState(false)
  const currentUser = getCurrentUser()
  const isMember = currentUser.role === 'MIEMBRO'

  const filteredExpenses = expenses
    .filter((e) => categoryFilter === 'Todos' || e.category === categoryFilter)
    .filter((e) => statusFilter === 'Todos' || e.status === statusFilter)

  const downloadTransactions = () => {
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const lines = []
    lines.push('REPORTE DE TRANSACCIONES - RoomSync')
    lines.push('')
    lines.push(['Detalle', 'Categoría', 'Pagado por', 'Monto', 'Estado', 'Fecha'].map(escape).join(','))
    for (const e of filteredExpenses) {
      lines.push([e.detail, e.category, e.paid_by, e.amount.toFixed(2), e.status, e.date].map(escape).join(','))
    }
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'transacciones_roomsync.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  // Saldos entre roomies
  const [settling, setSettling] = useState<number | 'all' | null>(null)
  const [reminded, setReminded] = useState<Record<number, boolean>>({})

  const loadExpenses = useCallback(async () => {
    const rows = await api.get<Expense[]>('/expenses')
    setExpenses([...rows].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id))
  }, [])

  useEffect(() => {
    Promise.allSettled([
      loadExpenses(),
      api.get<Member[]>('/users').then((u) => setMembers([...u].sort(byId))),
    ]).finally(() => setLoading(false))
  }, [loadExpenses])

  // Abre el modal cada vez que se navega con { state: { nuevoGasto: true } },
  // incluso si ya estamos en /gastos (el componente no se remonta).
  useEffect(() => {
    if ((location.state as { nuevoGasto?: boolean } | null)?.nuevoGasto) {
      setEditing(null)
      setForm(emptyForm)
      setError('')
      setModalOpen(true)
    }
  }, [location])

  const currentMonth = new Date().toISOString().slice(0, 7)
  const totalMonth = expenses
    .filter((e) => e.status === 'Pagado' && e.date.startsWith(currentMonth))
    .reduce((s, e) => s + e.amount, 0)

  // balance > 0: te debe · balance < 0: tú le debes
  const saldos = members.filter((m) => m.role !== 'ADMIN' && m.balance !== 0)

  const openEdit = (e: Expense) => {
    setEditing(e)
    setForm({
      detail: e.detail,
      amount: String(e.amount),
      category: e.category,
      paid_by: e.paid_by,
      status: e.status,
    })
    setError('')
    setModalOpen(true)
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const amount = Number(form.amount)
    if (!form.detail.trim() || !amount || amount <= 0) {
      setError('Ingresa un detalle y un monto válido.')
      return
    }
    setSaving(true)
    setError('')
    const payload = {
      detail: form.detail.trim(),
      category: form.category,
      paid_by: form.paid_by,
      amount,
      status: form.status,
    }
    try {
      if (editing) await api.put(`/expenses/${editing.id}`, payload)
      else await api.post('/expenses', payload)
      await loadExpenses()
      setForm(emptyForm)
      setEditing(null)
      setModalOpen(false)
    } catch {
      setError('No se pudo guardar el gasto. Verifica que la API esté activa.')
    } finally {
      setSaving(false)
    }
  }

  const removeExpense = async (id: number) => {
    setDeletingId(id)
    try {
      const res = await api.delete<{ deleted: number; users: Member[] }>(`/expenses/${id}`)
      // La transacción desaparece de inmediato y los balances vuelven recalculados
      setExpenses((prev) => prev.filter((x) => x.id !== id))
      setMembers([...res.users].sort(byId))
    } catch {
      setError('No se pudo eliminar el gasto.')
    } finally {
      setDeletingId(null)
    }
  }

  const settle = async (userId?: number) => {
    setSettling(userId ?? 'all')
    try {
      const res = await api.post<{ users: Member[] }>(
        '/payments/settle',
        userId !== undefined ? { userId } : {}
      )
      setMembers([...res.users].sort(byId))
    } catch {
      // API inactiva: mantenemos los saldos actuales
    } finally {
      setSettling(null)
    }
  }

  const remind = async (m: Member) => {
    if (reminded[m.id]) return
    try {
      await api.post('/notifications', {
        type: 'pago',
        message: `Recordatorio enviado a ${m.name}: pago pendiente de $${Math.abs(m.balance).toFixed(2)}`,
      })
      setReminded((prev) => ({ ...prev, [m.id]: true }))
    } catch {
      // sin API no marcamos el recordatorio
    }
  }

  const inputCls =
    'mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

  return (
    <Layout title="Gastos Compartidos">
      <div className="grid gap-4 xl:grid-cols-3">
        {/* Gasto total + barras */}
        <div className="min-w-0 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60 xl:col-span-2">
          <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            Gasto total del mes
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            {loading ? (
              <div className="h-10 w-44 animate-pulse rounded-xl bg-slate-100" />
            ) : (
              <span className="text-4xl font-extrabold tracking-tight text-brand-600">
                ${totalMonth.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            )}
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
              <TrendingUp size={11} /> 12% vs mes pasado
            </span>
          </div>
          <div className="mt-6">
            <BarChart
              labels={['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun']}
              values={[520, 730, 480, 1080, 690, 1245]}
            />
          </div>
        </div>

        {/* Por categoría */}
        <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
          <h2 className="text-sm font-bold text-slate-900">Por Categoría</h2>
          <p className="text-[11px] text-slate-400">Distribución de gastos de Junio</p>
          <div className="mt-4 flex justify-center">
            <Donut
              centerTop="4"
              centerBottom="Categorías"
              slices={[
                { label: 'Arriendo', value: 600, color: '#2563eb' },
                { label: 'Alimentación', value: 350, color: '#d97706' },
                { label: 'Servicios', value: 210, color: '#7c3aed' },
                { label: 'Otros', value: 85, color: '#0891b2' },
              ]}
            />
          </div>
          <ul className="mt-4 space-y-2 text-xs">
            {[
              ['Arriendo', '$600', '#2563eb'],
              ['Alimentación', '$350', '#d97706'],
              ['Servicios', '$210', '#7c3aed'],
              ['Otros', '$85', '#0891b2'],
            ].map(([label, value, color]) => (
              <li key={label} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500">
                  <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                  {label}
                </span>
                <span className="font-semibold text-slate-700">{value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        {/* Saldos entre roomies */}
        <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Saldos entre Roomies</h2>
            <button
              onClick={() => settle()}
              disabled={settling !== null || saldos.length === 0}
              className="text-xs font-semibold text-brand-600 hover:underline disabled:opacity-50"
            >
              {settling === 'all' ? 'Liquidando…' : 'Liquidar todo'}
            </button>
          </div>
          <ul className="mt-4 space-y-3">
            {loading &&
              [1, 2].map((i) => (
                <li key={`skeleton-${i}`} className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-full bg-slate-100" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                      <div className="h-2.5 w-28 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-100" />
                </li>
              ))}
            {!loading && saldos.length === 0 && (
              <li className="rounded-xl bg-emerald-50/60 p-3.5 text-center text-xs font-semibold text-emerald-600">
                ✓ Todos los saldos están liquidados
              </li>
            )}
            {!loading &&
              saldos.map((m) =>
                m.balance > 0 ? (
                  <li key={m.id} className="flex items-center justify-between rounded-xl bg-emerald-50/60 p-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={m.name} />
                      <div className="leading-tight">
                        <p className="text-xs font-bold text-slate-700">{m.name}</p>
                        <p className="text-[11px] text-emerald-600">
                          Te debe ${m.balance.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => remind(m)}
                      className="rounded-lg bg-emerald-500 px-4 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-600"
                    >
                      {reminded[m.id] ? '✓ Recordado' : 'Recordar'}
                    </button>
                  </li>
                ) : (
                  <li key={m.id} className="flex items-center justify-between rounded-xl bg-rose-50/60 p-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={m.name} />
                      <div className="leading-tight">
                        <p className="text-xs font-bold text-slate-700">{m.name}</p>
                        <p className="text-[11px] text-rose-500">
                          Debes ${Math.abs(m.balance).toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => settle(m.id)}
                      disabled={settling !== null}
                      className="rounded-lg bg-rose-500 px-4 py-1.5 text-[11px] font-bold text-white transition hover:bg-rose-600 disabled:opacity-60"
                    >
                      {settling === m.id ? 'Pagando…' : 'Pagar ahora'}
                    </button>
                  </li>
                )
              )}
          </ul>
        </div>

        {/* Pago rápido QR */}
        <div className="flex flex-col items-center rounded-2xl bg-white p-6 text-center shadow-sm shadow-slate-200/60">
          <QrCode size={20} className="text-brand-600" />
          <h2 className="mt-2 text-sm font-bold text-slate-900">Pago Rápido</h2>
          <p className="text-[11px] text-slate-400">
            Escanea para transferir a tus roomies instantáneamente.
          </p>
          <div className="mt-4 flex h-28 w-28 items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 overflow-hidden">
            <QrCode size={56} className="text-slate-300 animate-pulse" />
          </div>
          <div className="mt-5 flex w-full gap-2">
            <button 
              onClick={openQrModal}
              className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Mi QR
            </button>
            <button 
              onClick={() => { setScanModalOpen(true); setScanResult(null); setScanError(''); }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
            >
              <ScanLine size={13} /> Escanear
            </button>
          </div>
        </div>
      </div>

      {/* Transacciones recientes */}
      <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Transacciones Recientes</h2>
          <div className="flex gap-2 text-slate-400">
            <button 
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className={`rounded-lg border p-1.5 cursor-pointer transition ${
                showFilterPanel ? 'border-brand-500 bg-brand-50 text-brand-600 font-bold' : 'border-slate-200 hover:bg-slate-50'
              }`}
              title="Filtrar transacciones"
            >
              <Filter size={13} />
            </button>
            <button 
              onClick={downloadTransactions}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 cursor-pointer"
              title="Descargar CSV de transacciones"
            >
              <Download size={13} />
            </button>
          </div>
        </div>

        {showFilterPanel && (
          <div className="mt-3 flex flex-wrap gap-3 border-t border-slate-100 pt-3">
            <div className="flex-1 min-w-[120px]">
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                Filtrar por Categoría
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 outline-none"
              >
                <option value="Todos">Todos</option>
                <option value="Alimentación">Alimentación</option>
                <option value="Arriendo">Arriendo</option>
                <option value="Servicios">Servicios</option>
                <option value="Internet">Internet</option>
                <option value="Limpieza">Limpieza</option>
              </select>
            </div>
            <div className="flex-1 min-w-[120px]">
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                Filtrar por Estado
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 outline-none"
              >
                <option value="Todos">Todos</option>
                <option value="Pagado">Pagado</option>
                <option value="Pendiente">Pendiente</option>
              </select>
            </div>
          </div>
        )}
        {error && !modalOpen && (
          <p className="mt-2 text-xs font-semibold text-rose-500">{error}</p>
        )}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                <th className="pb-3 font-medium">Detalle</th>
                <th className="pb-3 font-medium">Categoría</th>
                <th className="pb-3 font-medium">Pagado por</th>
                <th className="pb-3 font-medium">Monto</th>
                <th className="pb-3 font-medium">Estado</th>
                <th className="pb-3 text-right font-medium">Acción</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                [1, 2, 3].map((i) => (
                  <tr key={`skeleton-${i}`} className="border-b border-slate-50 last:border-0">
                    {[28, 16, 20, 12, 14, 6].map((w, j) => (
                      <td key={j} className="py-3.5">
                        <div
                          className="h-3.5 animate-pulse rounded bg-slate-100"
                          style={{ width: `${w * 4}px` }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              {!loading && expenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    Aún no hay gastos registrados. Usa el botón "Nuevo Gasto" para crear el primero.
                  </td>
                </tr>
              )}
              {!loading &&
                filteredExpenses.map((e) => (
                  <tr key={e.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-3.5">
                      <p className="font-semibold text-slate-700">{e.detail}</p>
                      <p className="text-[11px] text-slate-400">{e.date}</p>
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          categoryChip[e.category] ?? 'bg-slate-50 text-slate-500'
                        }`}
                      >
                        {e.category}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <span className="flex items-center gap-2 font-medium text-slate-600">
                        <Avatar name={e.paid_by} size={24} /> {e.paid_by}
                      </span>
                    </td>
                    <td className="py-3.5 font-bold text-slate-800">${e.amount.toFixed(2)}</td>
                    <td className="py-3.5">
                      {e.status === 'Pagado' ? (
                        <span className="flex w-fit items-center gap-1 text-emerald-500">
                          <CheckCircle2 size={13} /> Pagado
                        </span>
                      ) : (
                        <span className="flex w-fit items-center gap-1 text-amber-500">
                          <Clock3 size={13} /> Pendiente
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="flex justify-end gap-2.5">
                        <button
                          onClick={() => !isMember && openEdit(e)}
                          disabled={isMember}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-100 bg-white text-slate-400 transition hover:border-slate-200 hover:text-brand-600 cursor-pointer disabled:opacity-40 disabled:hover:text-slate-400 disabled:hover:border-slate-100 disabled:cursor-not-allowed"
                          title={isMember ? "Acción exclusiva de Administrador" : "Editar"}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => !isMember && removeExpense(e.id)}
                          disabled={isMember || deletingId === e.id}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-100 bg-white text-rose-400 transition hover:border-rose-200 hover:bg-rose-50/30 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:border-slate-100 disabled:cursor-not-allowed"
                          title={isMember ? "Acción exclusiva de Administrador" : "Eliminar"}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal crear / editar gasto */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => !saving && setModalOpen(false)}
        >
          <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/10"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? 'Editar Gasto' : 'Nuevo Gasto'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {editing
                ? `Actualizando "${editing.detail}".`
                : 'Se registrará en la base de datos del hogar.'}
            </p>

            <label className="mt-5 block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Detalle
            </label>
            <input
              value={form.detail}
              onChange={(e) => setForm({ ...form, detail: e.target.value })}
              placeholder="Ej: Supermercado Coral"
              className={inputCls}
            />

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Monto (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="0.00"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Categoría
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={inputCls}
                >
                  {['Alimentación', 'Arriendo', 'Servicios', 'Internet', 'Limpieza'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Pagado por
                </label>
                <select
                  value={form.paid_by}
                  onChange={(e) => setForm({ ...form, paid_by: e.target.value })}
                  className={inputCls}
                >
                  <option>Tú</option>
                  {members
                    .filter((m) => m.role !== 'ADMIN')
                    .map((m) => (
                      <option key={m.id}>{m.name}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Estado
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className={inputCls}
                >
                  <option>Pendiente</option>
                  <option>Pagado</option>
                </select>
              </div>
            </div>

            {error && <p className="mt-3 text-xs font-semibold text-rose-500">{error}</p>}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Guardando…' : editing ? 'Guardar Cambios' : 'Guardar Gasto'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Mi QR (RS-04) */}
      {qrModalOpen && qrDetails && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => setQrModalOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl shadow-blue-900/10"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Mi Código QR</h2>
              <button 
                onClick={() => setQrModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Presenta este código a otro roomie para recibir pagos.
            </p>
            <div className="mt-6 mx-auto flex h-48 w-48 items-center justify-center rounded-2xl bg-slate-50 border border-slate-100 shadow-sm p-4">
              <img src={qrDetails.qrImageUrl} alt="QR Code de Cobro" className="h-full w-full object-contain" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-700">{qrDetails.name}</p>
            <p className="text-xs text-slate-400">RoomSync ID de Cobro Activo</p>
            <button 
              onClick={() => setQrModalOpen(false)}
              className="mt-6 w-full rounded-xl bg-slate-950 py-2.5 text-xs font-semibold text-white shadow transition hover:bg-slate-800"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Modal Escanear QR (RS-05) */}
      {scanModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => { stopCamera(); setScanModalOpen(false); }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/10"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Escanear Pago QR</h2>
              <button 
                onClick={() => { stopCamera(); setScanModalOpen(false); }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Usa la cámara web o sube un archivo de imagen con el código QR.
            </p>

            {/* Selector de Entrada */}
            <div className="mt-4 flex gap-2">
              <button 
                onClick={startCamera}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold border transition ${
                  cameraActive 
                    ? 'bg-brand-50 border-brand-200 text-brand-600' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Camera size={14} /> Usar Cámara
              </button>
              <label 
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
              >
                <UploadIcon size={14} /> Subir Imagen
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleFileUpload} 
                />
              </label>
            </div>

            {/* Zona de Cámara */}
            {cameraActive && (
              <div className="mt-4 relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
                <video ref={videoRef} className="h-full w-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute inset-0 border-[3px] border-dashed border-brand-500 m-8 rounded-xl pointer-events-none animate-pulse" />
              </div>
            )}

            {/* Mensajes de Error */}
            {scanError && (
              <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-500">
                {scanError}
              </div>
            )}

            {/* Resultado del Escaneo */}
            {scanResult && (
              <div className="mt-4 rounded-2xl bg-emerald-50/60 p-4 border border-emerald-100">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Información de pago detectada</p>
                <div className="mt-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar name={scanResult.name} size={28} />
                    <div className="leading-tight">
                      <p className="text-xs font-bold text-slate-700">{scanResult.name}</p>
                      <p className="text-[10px] text-slate-400">ID de Roomie: {scanResult.userId}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Monto Sugerido</p>
                    <p className="text-sm font-extrabold text-emerald-600">
                      {scanResult.amount > 0 ? `$${scanResult.amount.toFixed(2)}` : 'Saldar deudas'}
                    </p>
                  </div>
                </div>
                
                <button 
                  onClick={confirmQrPayment}
                  disabled={settlingQr}
                  className="mt-4 w-full flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-65"
                >
                  {settlingQr ? 'Procesando pago...' : 'Confirmar Liquidación y Pagar'}
                </button>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button 
                onClick={() => { stopCamera(); setScanModalOpen(false); }}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
