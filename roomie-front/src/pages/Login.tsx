import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, LogIn, CreditCard, Archive, User, UserPlus } from 'lucide-react'
import { api } from '../lib/api'
import hero from '../assets/hero.png'

export default function Login() {
  const navigate = useNavigate()
  const [show, setShow] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password.trim()) {
      setError('Por favor, ingresa todos los campos.')
      return
    }
    if (isRegister && !name.trim()) {
      setError('Por favor, ingresa tu nombre completo.')
      return
    }

    setLoading(true)
    try {
      let loggedUser: any;
      if (isRegister) {
        // RS-02: Registrar al usuario individualmente en la base de datos
        loggedUser = await api.post<any>('/users', {
          name: name.trim(),
          email: email.trim(),
          role: 'MIEMBRO',
          status: 'Pagado',
          balance: 0,
        })
      } else {
        const users = await api.get<any[]>('/users')
        loggedUser = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
        if (!loggedUser) {
          setError('Esta cuenta no está registrada. Por favor, crea una cuenta primero.')
          setLoading(false)
          return
        }
      }
      localStorage.setItem('currentUser', JSON.stringify(loggedUser))
      navigate('/panel')
    } catch (err) {
      setError('Ocurrió un error. Verifica que el servidor de la API esté activo y el correo sea único.')
    } finally {
      setLoading(false)
    }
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
            <h2 className="text-2xl font-bold text-slate-900">
              {isRegister ? 'Crear Cuenta' : 'Bienvenido'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {isRegister ? 'Regístrate individualmente para unirte a un hogar' : 'Ingresa tus credenciales para continuar'}
            </p>

            {isRegister && (
              <div className="mt-6">
                <label className="block text-xs font-semibold text-slate-600">Nombre Completo</label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
                  <User size={15} className="text-slate-400" />
                  <input
                    type="text"
                    placeholder="Esteban Larrea"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-300"
                  />
                </div>
              </div>
            )}

            <div className={isRegister ? "mt-4" : "mt-6"}>
              <label className="block text-xs font-semibold text-slate-600">Email</label>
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
            </div>

            <div className="mt-4 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Contraseña</label>
              {!isRegister && (
                <a href="#" className="text-[11px] font-semibold text-brand-600 hover:underline">
                  ¿Olvidaste tu contraseña?
                </a>
              )}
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

            {!isRegister && (
              <label className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <input type="checkbox" className="h-3.5 w-3.5 rounded accent-blue-600" />
                Mantener sesión iniciada
              </label>
            )}

            {error && <p className="mt-3 text-xs font-semibold text-rose-500">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-brand-700 disabled:opacity-60"
            >
              {loading ? (
                'Procesando...'
              ) : isRegister ? (
                <>
                  Registrarse <UserPlus size={15} />
                </>
              ) : (
                <>
                  Iniciar Sesión <LogIn size={15} />
                </>
              )}
            </button>



            <div className="mt-6 text-center text-xs text-slate-500">
              {isRegister ? (
                <p>
                  ¿Ya tienes una cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(false)
                      setError('')
                    }}
                    className="font-bold text-brand-600 hover:underline"
                  >
                    Inicia Sesión
                  </button>
                </p>
              ) : (
                <p>
                  ¿No tienes cuenta cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(true)
                      setError('')
                    }}
                    className="font-bold text-brand-600 hover:underline"
                  >
                    Regístrate aquí
                  </button>
                </p>
              )}
            </div>
          </form>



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
