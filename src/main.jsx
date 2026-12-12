// Punto de entrada: si hay sesión carga los datos desde la API y monta React con HashRouter y el proveedor de avisos
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { cargarTodo, obtenerSesion } from './utils/storage.js';
import './styles/estilos.css';

const raiz = ReactDOM.createRoot(document.getElementById('root'));

const mostrarApp = () => raiz.render(
  <React.StrictMode>
    <HashRouter>
      <ToastProvider>
        <App />
      </ToastProvider>
    </HashRouter>
  </React.StrictMode>
);

const mostrarError = (e) => raiz.render(
  <div className="fondo-auth">
    <div className="tarjeta-auth" role="alert">
      <h1 className="logo">Bodeguita</h1>
      <p className="error-general">{e.message}</p>
      <p className="subtitulo">Revisa que la API esté encendida y recarga la página.</p>
      <button type="button" className="btn btn-completo" onClick={() => location.reload()}>Reintentar</button>
    </div>
  </div>
);

(obtenerSesion() ? cargarTodo() : Promise.resolve())
  .then(mostrarApp)
  // Si la sesión venció (401) la API ya la cerró: se muestra el inicio de sesión
  .catch((e) => (e.codigo === 401 ? mostrarApp() : mostrarError(e)));
