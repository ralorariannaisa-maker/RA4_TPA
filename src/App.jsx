// Rutas de la aplicación. Las pantallas internas viven dentro de Layout, que redirige a /login si no hay sesión.
// Las pantallas se cargan solo cuando se visitan (React.lazy): el primer arranque descarga menos código.
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegistroPage from './pages/RegistroPage.jsx';

const InicioPage = lazy(() => import('./pages/InicioPage.jsx'));
const ProductosPage = lazy(() => import('./pages/ProductosPage.jsx'));
const ComprasPage = lazy(() => import('./pages/ComprasPage.jsx'));
const VentasPage = lazy(() => import('./pages/VentasPage.jsx'));
const AsistentePage = lazy(() => import('./pages/AsistentePage.jsx'));

export default function App() {
  return (
    <Suspense fallback={<p className="vacio" role="status">Cargando...</p>}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistroPage />} />
        <Route element={<Layout />}>
          <Route path="/inicio" element={<InicioPage />} />
          <Route path="/productos" element={<ProductosPage />} />
          <Route path="/compras" element={<ComprasPage />} />
          <Route path="/ventas" element={<VentasPage />} />
          <Route path="/asistente" element={<AsistentePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/inicio" replace />} />
      </Routes>
    </Suspense>
  );
}
