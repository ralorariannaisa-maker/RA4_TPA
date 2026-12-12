// Pantalla de inicio de sesión
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import { useToast } from '../components/Toast.jsx';
import { useFormulario } from '../utils/useFormulario.js';
import { obligatorio } from '../utils/validators.js';
import { obtenerSesion, validarCredenciales, iniciarSesion, cargarTodo } from '../utils/storage.js';

// Reglas: ambos campos son obligatorios
function validar(v) {
  const e = {};
  if (obligatorio(v.usuario)) e.usuario = obligatorio(v.usuario);
  if (obligatorio(v.contrasena)) e.contrasena = obligatorio(v.contrasena);
  return e;
}

export default function LoginPage() {
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const [verClave, setVerClave] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const f = useFormulario({ usuario: '', contrasena: '' }, validar);

  // Si ya hay sesión, va directo al inicio
  if (obtenerSesion()) return <Navigate to="/inicio" replace />;

  // El servidor compara la contraseña con su hash; los errores (datos incorrectos o API apagada) se muestran en pantalla
  const ingresar = async (v) => {
    try {
      const sesion = await validarCredenciales(v.usuario.trim(), v.contrasena);
      iniciarSesion(sesion);
      await cargarTodo(); // con el token ya se pueden descargar los datos
      mostrar(`Bienvenido, ${sesion.usuario.nombres}`);
      navegar('/inicio');
    } catch (e) {
      setErrorGeneral(e.message);
      mostrar(e.message, 'error');
    }
  };

  return (
    <div className="fondo-auth">
      <div className="tarjeta-auth">
        <h1 className="logo">Bodeguita</h1>
        <p className="subtitulo">Inicia sesión para continuar</p>
        <form onSubmit={f.enviar(ingresar)} noValidate>
          <FormField id="usuario" label="Usuario" value={f.valores.usuario}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.usuario} autoFocus />
          <FormField id="contrasena" label="Contraseña" type={verClave ? 'text' : 'password'}
            value={f.valores.contrasena} onChange={f.cambiar} onBlur={f.salir} error={f.errores.contrasena} />
          <label className="casilla">
            <input type="checkbox" checked={verClave} onChange={(e) => setVerClave(e.target.checked)} />
            Mostrar contraseña
          </label>
          {errorGeneral && <p className="error-general" role="alert">{errorGeneral}</p>}
          <button type="submit" className="btn btn-completo">Ingresar</button>
        </form>
        <p className="pie-auth">¿No tienes cuenta? <Link to="/registro">Regístrate</Link></p>
      </div>
    </div>
  );
}
