import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { RequiereRol } from './auth/RequiereRol'
import { Marco } from './components/Marco'
import { Animales } from './pages/Animales'
import { DefinirClave } from './pages/DefinirClave'
import { Inicio } from './pages/Inicio'
import { Login } from './pages/Login'
import { SinRol } from './pages/SinRol'
import { Usuarios } from './pages/Usuarios'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/definir-clave" element={<DefinirClave />} />
        <Route path="/sin-rol" element={<SinRol />} />
        <Route
          element={
            <RequiereRol>
              <Marco />
            </RequiereRol>
          }
        >
          <Route index element={<Inicio />} />
          <Route path="animales" element={<Animales />} />
          <Route
            path="usuarios"
            element={
              <RequiereRol roles={['administrador']}>
                <Usuarios />
              </RequiereRol>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
