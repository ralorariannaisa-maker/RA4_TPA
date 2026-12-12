// Hook para formularios: guarda valores y errores, valida al salir del campo y al enviar
import { useState } from 'react';

// validar(valores) debe devolver un objeto { campo: 'mensaje' } solo con los campos con error
export function useFormulario(inicial, validar) {
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState({});

  // Al escribir: actualiza el valor y, si el campo ya tenía error, lo vuelve a revisar
  const cambiar = (e) => {
    const { name, value } = e.target;
    const nuevos = { ...valores, [name]: value };
    setValores(nuevos);
    if (errores[name]) setErrores({ ...errores, [name]: validar(nuevos)[name] || '' });
  };

  // Al salir del campo: valida solo ese campo
  const salir = (e) => {
    const { name } = e.target;
    setErrores({ ...errores, [name]: validar(valores)[name] || '' });
  };

  // Al enviar: valida todo y solo llama a alValido si no hay errores
  const enviar = (alValido) => (e) => {
    e.preventDefault();
    const errs = validar(valores);
    setErrores(errs);
    if (Object.keys(errs).length === 0) alValido(valores);
  };

  // Cambia varios valores a la vez (por ejemplo, al elegir un producto) y limpia sus errores
  const establecer = (parcial) => {
    setValores({ ...valores, ...parcial });
    const limpios = { ...errores };
    Object.keys(parcial).forEach((k) => { limpios[k] = ''; });
    setErrores(limpios);
  };

  const reiniciar = (nuevos = inicial) => {
    setValores(nuevos);
    setErrores({});
  };

  return { valores, errores, cambiar, salir, enviar, establecer, reiniciar };
}
