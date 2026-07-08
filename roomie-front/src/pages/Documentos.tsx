import { useEffect, useRef, useState } from 'react'
import { BookText, Scale, Zap, Upload, SlidersHorizontal, Folder, FileText, X } from 'lucide-react'
import Layout from '../components/Layout'
import { api, type DocumentFolder } from '../lib/api'

const fallbackDocs: DocumentFolder[] = [
  { id: 1, name: 'Recibos', category: 'recibos', files: 24, size: '12MB' },
  { id: 2, name: 'Contratos', category: 'contratos', files: 5, size: '45MB' },
  { id: 3, name: 'Servicios', category: 'servicios', files: 18, size: '8MB' },
]

const folderIcon: Record<string, { icon: typeof BookText; color: string }> = {
  recibos: { icon: BookText, color: 'bg-brand-50 text-brand-600' },
  contratos: { icon: Scale, color: 'bg-sky-50 text-sky-500' },
  servicios: { icon: Zap, color: 'bg-amber-50 text-amber-500' },
}

const formatBytes = (bytes: number) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

export default function Documentos() {
  const [docs, setDocs] = useState<DocumentFolder[]>(fallbackDocs)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [category, setCategory] = useState('recibos')
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api
      .get<DocumentFolder[]>('/documents')
      .then((rows) => rows.length && setDocs([...rows].sort((a, b) => a.id - b.id)))
      .catch(() => {})
  }, [])

  const onFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setPendingFile(file)
      setError('')
    }
    e.target.value = '' // permite volver a elegir el mismo archivo
  }

  const uploadFile = async () => {
    if (!pendingFile) return
    setUploading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('file', pendingFile)
      formData.append('category', category)
      const res = await api.upload<{ file: { name: string }; folders: DocumentFolder[] }>(
        '/documents/upload',
        formData
      )
      // Los contadores de carpetas vuelven actualizados desde el backend
      setDocs([...res.folders].sort((a, b) => a.id - b.id))
      setPendingFile(null)
      setMessage(`✓ "${res.file.name}" subido con éxito`)
      setTimeout(() => setMessage(''), 4000)
    } catch {
      setError('No se pudo subir el archivo. Verifica que la API esté activa.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Layout>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Gestión de Documentos
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Centraliza, organiza y vincula los archivos de tu hogar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {message && <span className="text-xs font-semibold text-emerald-600">{message}</span>}
          <button className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
            <SlidersHorizontal size={13} /> Filtrar
          </button>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            onChange={onFilePicked}
            accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.txt"
          />
          <button
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700"
          >
            <Upload size={13} /> Subir Archivo
          </button>
        </div>
      </div>

      <p className="mt-8 flex items-center gap-2 text-xs font-bold text-slate-500">
        <Folder size={14} className="text-brand-500" /> Repositorio Central
      </p>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {docs.map((d) => {
          const meta = folderIcon[d.category] ?? folderIcon.recibos
          const Icon = meta.icon
          return (
            <button
              key={d.id}
              className="group rounded-2xl bg-white p-6 text-left shadow-sm shadow-slate-200/60 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${meta.color}`}>
                <Icon size={19} />
              </span>
              <p className="mt-4 text-sm font-bold text-slate-800">{d.name}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {d.files} archivos · {d.size}
              </p>
              <div className="mt-4 flex -space-x-1.5">
                <span className="h-4 w-4 rounded-full bg-brand-200 ring-2 ring-white" />
                <span className="h-4 w-4 rounded-full bg-slate-200 ring-2 ring-white" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Modal de confirmación de subida */}
      {pendingFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => !uploading && setPendingFile(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/10"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Subir Archivo</h2>
              <button
                onClick={() => setPendingFile(null)}
                className="text-slate-400 hover:text-slate-600"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              El archivo se guardará en el repositorio del hogar.
            </p>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <FileText size={16} />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-xs font-semibold text-slate-700">{pendingFile.name}</p>
                <p className="text-[11px] text-slate-400">{formatBytes(pendingFile.size)}</p>
              </div>
            </div>

            <label className="mt-4 block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Carpeta de destino
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500"
            >
              <option value="recibos">Recibos</option>
              <option value="contratos">Contratos</option>
              <option value="servicios">Servicios</option>
            </select>

            {error && <p className="mt-3 text-xs font-semibold text-rose-500">{error}</p>}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setPendingFile(null)}
                disabled={uploading}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={uploadFile}
                disabled={uploading}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700 disabled:opacity-60"
              >
                {uploading ? 'Subiendo…' : (<><Upload size={13} /> Subir</>)}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
