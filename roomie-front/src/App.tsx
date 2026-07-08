import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Gastos from './pages/Gastos'
import Inventario from './pages/Inventario'
import Compras from './pages/Compras'
import Documentos from './pages/Documentos'
import Notificaciones from './pages/Notificaciones'
import Reportes from './pages/Reportes'
import Configuracion from './pages/Configuracion'
import Perfil from './pages/Perfil'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/panel" element={<Dashboard />} />
        <Route path="/gastos" element={<Gastos />} />
        <Route path="/inventario" element={<Inventario />} />
        <Route path="/compras" element={<Compras />} />
        <Route path="/documentos" element={<Documentos />} />
        <Route path="/notificaciones" element={<Notificaciones />} />
        <Route path="/reportes" element={<Reportes />} />
        <Route path="/configuracion" element={<Configuracion />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
