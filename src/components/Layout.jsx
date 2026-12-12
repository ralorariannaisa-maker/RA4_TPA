// Estructura de las pantallas internas: menú lateral (arriba en celular) + contenido.
// Si no hay sesión, redirige a /login.
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { obtenerSesion, cerrarSesion } from '../utils/storage.js';
import { useToast } from './Toast.jsx';

const opciones = [
  { ruta: '/inicio', texto: 'Inicio' },
  { ruta: '/productos', texto: 'Productos' },
  { ruta: '/compras', texto: 'Compras' },
  { ruta: '/ventas', texto: 'Ventas' },
  { ruta: '/asistente', texto: 'Asistente IA' },
];

export default function Layout() {
  const usuario = obtenerSesion();
  const navegar = useNavigate();
  const { mostrar } = useToast();

  if (!usuario) return <Navigate to="/login" replace />;

  const salir = () => {
    cerrarSesion();
    mostrar('Sesión cerrada');
    navegar('/login');
  };

  return (
    <div className="app">
      <aside className="menu">
        <div className="marca">Bodeguita<span className="punto" /></div>
        <nav aria-label="Menú principal">
          {opciones.map((o) => (
            <NavLink
              key={o.ruta}
              to={o.ruta}
              className={({ isActive }) => 'enlace' + (isActive ? ' activo' : '')}
            >
              {o.texto}
            </NavLink>
          ))}
          <button type="button" className="enlace salir" onClick={salir}>Cerrar sesión</button>
        </nav>
      </aside>
      <main className="contenido">
        <Outlet context={{ usuario }} />
      </main>
    </div>
  );
}
