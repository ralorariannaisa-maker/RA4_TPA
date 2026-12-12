// Ayudas para el formulario de pago de una venta (los campos se escriben como texto).
import { aNumero, montoOpcional } from './validators.js';

export const PAGO_VACIO = { efectivo: '', digital: '', billetera: '', tarjeta: '', marca: '', tipo: '' };

/** Errores de formato de cada monto escrito (vacío se toma como 0). */
export function erroresMontos(p) {
  return { efectivo: montoOpcional(p.efectivo), digital: montoOpcional(p.digital), tarjeta: montoOpcional(p.tarjeta) };
}

/** Convierte el texto del formulario en el pago que entiende la API. */
export function pagoNumerico(p) {
  const err = erroresMontos(p);
  const n = (campo) => (err[campo] ? 0 : aNumero(p[campo]));
  return {
    pagoEfectivo: n('efectivo'), pagoDigital: n('digital'), billetera: p.billetera,
    pagoTarjeta: n('tarjeta'), tarjetaMarca: p.marca, tarjetaTipo: p.tipo,
  };
}
