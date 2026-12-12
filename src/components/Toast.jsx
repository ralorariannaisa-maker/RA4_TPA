// Avisos temporales (éxito o error). ToastProvider se usa una vez; useToast() en cada pantalla.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext({ mostrar: () => {} });

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [aviso, setAviso] = useState(null);
  const temporizador = useRef(null);

  // tipo: 'exito' o 'error'
  const mostrar = useCallback((mensaje, tipo = 'exito') => {
    clearTimeout(temporizador.current);
    setAviso({ mensaje, tipo });
    temporizador.current = setTimeout(() => setAviso(null), 3000);
  }, []);

  // Errores de la API (conexión fallida o datos rechazados)
  useEffect(() => {
    const alError = (e) => mostrar(e.detail, 'error');
    window.addEventListener('bodeguita:error', alError);
    return () => window.removeEventListener('bodeguita:error', alError);
  }, [mostrar]);

  return (
    <ToastContext.Provider value={{ mostrar }}>
      {children}
      {aviso && <Toast mensaje={aviso.mensaje} tipo={aviso.tipo} />}
    </ToastContext.Provider>
  );
}

export default function Toast({ mensaje, tipo }) {
  return (
    <div className={`toast toast-${tipo}`} role="status" aria-live="polite">
      {mensaje}
    </div>
  );
}
