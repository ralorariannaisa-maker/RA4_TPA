// Pantalla de registro de usuario
import { Link, Navigate, useNavigate } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import { useToast } from '../components/Toast.jsx';
import { useFormulario } from '../utils/useFormulario.js';
import { obligatorio, correo, contrasena, confirmarContrasena } from '../utils/validators.js';
import { obtenerSesion, registrarUsuario } from '../utils/storage.js';

// Devuelve solo los campos con error
function validar(v) {
  const e = {};
  const reglas = {
    nombres: obligatorio(v.nombres),
    correo: correo(v.correo),
    usuario: obligatorio(v.usuario), // si el usuario ya existe, el servidor responde 409 y se avisa al registrar
    contrasena: contrasena(v.contrasena),
    confirmar: confirmarContrasena(v.confirmar, v.contrasena),
  };
  Object.keys(reglas).forEach((k) => { if (reglas[k]) e[k] = reglas[k]; });
  return e;
}

export default function RegistroPage() {
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const f = useFormulario({ nombres: '', correo: '', usuario: '', contrasena: '', confirmar: '' }, validar);

  if (obtenerSesion()) return <Navigate to="/inicio" replace />;

  const registrar = async (v) => {
    try {
      await registrarUsuario({
        nombres: v.nombres.trim(),
        correo: v.correo.trim(),
        usuario: v.usuario.trim(),
        contrasena: v.contrasena,
      });
      mostrar('Registro exitoso. Ahora inicia sesión');
      navegar('/login');
    } catch (e) {
      mostrar(e.message, 'error');
    }
  };

  return (
    <div className="fondo-auth">
      <div className="tarjeta-auth">
        <h1 className="logo">Bodeguita</h1>
        <p className="subtitulo">Crea tu cuenta</p>
        <form onSubmit={f.enviar(registrar)} noValidate>
          <FormField id="nombres" label="Nombres" value={f.valores.nombres}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.nombres} autoFocus />
          <FormField id="correo" label="Correo" value={f.valores.correo}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.correo} inputMode="email" />
          <FormField id="usuario" label="Usuario" value={f.valores.usuario}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.usuario} />
          <FormField id="contrasena" label="Contraseña" type="password" value={f.valores.contrasena}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.contrasena} />
          <FormField id="confirmar" label="Confirmar contraseña" type="password" value={f.valores.confirmar}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.confirmar} />
          <button type="submit" className="btn btn-completo">Registrarme</button>
        </form>
        <p className="pie-auth">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </div>
    </div>
  );
}
