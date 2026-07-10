import { useEffect, useRef, useState } from 'react'
import { BookText, Scale, Zap, Upload, SlidersHorizontal, Folder, FileText, X, ArrowLeft, Eye, Download as DownloadIcon } from 'lucide-react'
import Layout from '../components/Layout'
import { api, type DocumentFolder } from '../lib/api'

export interface DocumentFile {
  id: number
  name: string
  stored_name: string
  category: string
  size_bytes: number
  uploaded_at: string
}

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
  const [allFiles, setAllFiles] = useState<DocumentFile[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  
  // Upload states
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [category, setCategory] = useState('recibos')
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Filter and Sort states (RS-08)
  const [filterMenuOpen, setFilterMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'size'>('date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const loadData = async () => {
    try {
      const folders = await api.get<DocumentFolder[]>('/documents')
      if (folders.length) setDocs([...folders].sort((a, b) => a.id - b.id))
      const files = await api.get<DocumentFile[]>('/document_files')
      setAllFiles(files)
    } catch {
      // Fallback
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const onFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setPendingFile(file)
      setError('')
    }
    e.target.value = ''
  }

  const uploadFile = async () => {
    if (!pendingFile) return
    setUploading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('file', pendingFile)
      formData.append('category', category)
      const res = await api.upload<{ file: DocumentFile; folders: DocumentFolder[] }>(
        '/documents/upload',
        formData
      )
      
      // Actualizar estados reactivos
      setDocs([...res.folders].sort((a, b) => a.id - b.id))
      setAllFiles((prev) => [res.file, ...prev])
      setPendingFile(null)
      setMessage(`✓ "${res.file.name}" subido con éxito`)
      setTimeout(() => setMessage(''), 4000)
    } catch {
      setError('No se pudo subir el archivo. Verifica que la API esté activa.')
    } finally {
      setUploading(false)
    }
  }

  // Filtrado y Ordenación de Archivos (RS-08)
  const filteredFiles = allFiles
    .filter((f) => !selectedCategory || f.category === selectedCategory)
    .filter((f) => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      let comp = 0
      if (sortBy === 'name') {
        comp = a.name.localeCompare(b.name)
      } else if (sortBy === 'size') {
        comp = a.size_bytes - b.size_bytes
      } else {
        comp = a.uploaded_at.localeCompare(b.uploaded_at)
      }
      return sortOrder === 'asc' ? comp : -comp
    })

  return (
    <Layout title="Gestión de Documentos">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Gestión de Documentos
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Centraliza, organiza y vincula los archivos de tu hogar.
          </p>
        </div>
        <div className="flex items-center gap-2 relative">
          {message && <span className="text-xs font-semibold text-emerald-600 mr-2">{message}</span>}
          
          <input
            type="text"
            placeholder="Buscar en archivos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 outline-none placeholder:text-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 w-44"
          />

          {/* Botón de Filtrado */}
          <button 
            onClick={() => setFilterMenuOpen(!filterMenuOpen)}
            className={`flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
              filterMenuOpen 
                ? 'bg-slate-100 border-slate-300 text-slate-800' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal size={13} /> Filtrar
          </button>

          {/* Menú desplegable de filtros (RS-08) */}
          {filterMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setFilterMenuOpen(false)} />
              <div className="absolute right-36 top-10 z-20 mt-1 w-52 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl shadow-slate-300/40 text-xs">
                <p className="font-bold text-slate-800 mb-2">Ordenar por</p>
                <div className="space-y-1.5 mb-4">
                  {[
                    { key: 'date', label: 'Fecha de subida' },
                    { key: 'name', label: 'Nombre de archivo' },
                    { key: 'size', label: 'Tamaño' },
                  ].map((opt) => (
                    <label key={opt.key} className="flex items-center gap-2 cursor-pointer text-slate-600">
                      <input 
                        type="radio" 
                        name="sortBy" 
                        checked={sortBy === opt.key} 
                        onChange={() => setSortBy(opt.key as any)}
                        className="accent-brand-600"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>

                <p className="font-bold text-slate-800 mb-2">Orden</p>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                    <input 
                      type="radio" 
                      name="sortOrder" 
                      checked={sortOrder === 'desc'} 
                      onChange={() => setSortOrder('desc')}
                      className="accent-brand-600"
                    />
                    Descendente
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                    <input 
                      type="radio" 
                      name="sortOrder" 
                      checked={sortOrder === 'asc'} 
                      onChange={() => setSortOrder('asc')}
                      className="accent-brand-600"
                    />
                    Ascendente
                  </label>
                </div>
              </div>
            </>
          )}

          <input
            ref={inputRef}
            type="file"
            className="hidden"
            onChange={onFilePicked}
            accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.txt"
          />
          <button
            onClick={() => {
              if (selectedCategory) setCategory(selectedCategory)
              inputRef.current?.click()
            }}
            className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-brand-700"
          >
            <Upload size={13} /> Subir Archivo
          </button>
        </div>
      </div>

      {selectedCategory === null ? (
        <>
          <p className="mt-8 flex items-center gap-2 text-xs font-bold text-slate-500 font-sans tracking-wide uppercase">
            <Folder size={14} className="text-brand-500" /> Repositorio Central
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {docs.map((d) => {
              const meta = folderIcon[d.category] ?? folderIcon.recibos
              const Icon = meta.icon
              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedCategory(d.category)}
                  className="group rounded-2xl bg-white p-6 text-left shadow-sm shadow-slate-200/60 transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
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
        </>
      ) : (
        <div className="mt-6">
          {/* Vista Detallada de Archivos en Carpeta */}
          <div className="flex items-center gap-2 mb-4">
            <button 
              onClick={() => setSelectedCategory(null)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              aria-label="Volver"
            >
              <ArrowLeft size={14} />
            </button>
            <p className="text-sm font-bold text-slate-800 capitalize">
              Repositorio / {selectedCategory}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm shadow-slate-200/60">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] text-slate-400">
                    <th className="pb-3 font-medium">Nombre del Archivo</th>
                    <th className="pb-3 font-medium">Fecha de Subida</th>
                    <th className="pb-3 font-medium">Tamaño</th>
                    <th className="pb-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFiles.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        No hay archivos en esta carpeta.
                      </td>
                    </tr>
                  ) : (
                    filteredFiles.map((file) => (
                      <tr key={file.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/40">
                        <td className="py-3.5">
                          <span className="flex items-center gap-2.5 font-semibold text-slate-700">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400">
                              <FileText size={15} />
                            </span>
                            {file.name}
                          </span>
                        </td>
                        <td className="py-3.5 text-slate-500">
                          {new Date(file.uploaded_at).toLocaleString()}
                        </td>
                        <td className="py-3.5 text-slate-500">
                          {formatBytes(file.size_bytes)}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="flex justify-end gap-2">
                            {/* RS-07: Visualizar el archivo (abrir en pestaña externa proxied) */}
                            <a 
                              href={`/uploads/${file.stored_name}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50"
                            >
                              <Eye size={12} /> Abrir
                            </a>
                            {/* RS-07: Descargar el archivo */}
                            <a 
                              href={`/uploads/${file.stored_name}`}
                              download={file.name}
                              className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-md shadow-blue-600/10 transition hover:bg-brand-700"
                            >
                              <DownloadIcon size={12} /> Descargar
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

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
