import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, LogIn, CreditCard, Archive, Home } from 'lucide-react'
import hero from '../assets/hero.png'

export default function Login() {
  const navigate = useNavigate()
  const [show, setShow] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    navigate('/panel')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-blue-50 to-sky-200 px-4 py-8 sm:px-8">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16 lg:pt-10">
        {/* Panel izquierdo: marca */}
        <div className="order-2 lg:order-1">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 font-bold text-white">
              ⟳
            </span>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">RoomSync</span>
          </div>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Gestiona tu hogar
            <br />
            <span className="text-brand-600">con inteligencia.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-500">
            Sincroniza gastos, inventario y tareas en un solo lugar. La app definitiva para la
            convivencia moderna.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <span className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm">
              <CreditCard size={14} className="text-brand-600" /> Gastos Claros
            </span>
            <span className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm">
              <Archive size={14} className="text-brand-600" /> Stock al día
            </span>
          </div>
          <img
            src={hero}
            alt="RoomSync en tablet"
            className="mt-8 hidden w-full max-w-md rounded-2xl shadow-2xl shadow-blue-900/20 lg:block"
          />
        </div>

        {/* Panel derecho: formulario */}
        <div className="order-1 space-y-4 lg:order-2">
          <form
            onSubmit={submit}
            className="rounded-3xl bg-white p-8 shadow-xl shadow-blue-900/10"
          >
            <h2 className="text-2xl font-bold text-slate-900">Bienvenido</h2>
            <p className="mt-1 text-xs text-slate-400">Ingresa tus credenciales para continuar</p>

            <label className="mt-6 block text-xs font-semibold text-slate-600">Email</label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
              <Mail size={15} className="text-slate-400" />
              <input
                type="email"
                placeholder="ejemplo@roomsync.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-300"
              />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Contraseña</label>
              <a href="#" className="text-[11px] font-semibold text-brand-600 hover:underline">
                ¿Olvidaste tu contraseña?
              </a>
            </div>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
              <Lock size={15} className="text-slate-400" />
              <input
                type={show ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-300"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="text-slate-400"
                aria-label="Mostrar contraseña"
              >
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            <label className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <input type="checkbox" className="h-3.5 w-3.5 rounded accent-blue-600" />
              Mantener sesión iniciada
            </label>

            <button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-brand-700"
            >
              Iniciar Sesión <LogIn size={15} />
            </button>

            <div className="mt-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-100" />
              <span className="text-[11px] text-slate-400">O continúa con</span>
              <span className="h-px flex-1 bg-slate-100" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                className="rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <span className="mr-1.5 font-bold text-[#4285F4]">G</span> Google
              </button>
              <button
                type="button"
                className="rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <span className="mr-1.5 font-bold text-[#1877F2]">f</span> Facebook
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between gap-4 rounded-2xl bg-white/90 p-5 shadow-md shadow-blue-900/5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Home size={16} />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-700">¿Eres nuevo aquí?</p>
                <p className="text-[11px] text-slate-400">Únete a un hogar existente o crea uno nuevo.</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/panel')}
              className="shrink-0 rounded-xl border-2 border-brand-600 px-4 py-2 text-xs font-bold text-brand-600 transition hover:bg-brand-50"
            >
              Crear Hogar
            </button>
          </div>

          <p className="flex justify-center gap-4 pt-2 text-[10px] font-medium tracking-wide text-slate-400">
            <span>TÉRMINOS</span>
            <span>PRIVACIDAD</span>
            <span>SOPORTE</span>
            <span>© 2026 ROOMSYNC</span>
          </p>
        </div>
      </div>
    </div>
  )
}
