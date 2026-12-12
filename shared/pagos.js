// Reglas de los métodos de pago de una venta (compartidas por el cliente y el servidor).
import { calcularPagado, redondear } from './calculos.js';

export const BILLETERAS = ['Yape', 'Plin'];
export const MARCAS_TARJETA = ['Visa', 'Mastercard', 'American Express', 'Otra'];
export const TIPOS_TARJETA = ['Crédito', 'Débito'];

/**
 * Texto que resume cómo se pagó, p. ej. "Efectivo + Yape" o "Tarjeta Visa Crédito".
 * @param {object} p pago: pagoEfectivo, pagoDigital, billetera, pagoTarjeta, tarjetaMarca, tarjetaTipo
 */
export function describirMetodo(p) {
  const partes = [];
  if (p.pagoEfectivo > 0) partes.push('Efectivo');
  if (p.pagoDigital > 0) partes.push(p.billetera || 'Yape/Plin');
  if (p.pagoTarjeta > 0) partes.push(`Tarjeta ${p.tarjetaMarca} ${p.tarjetaTipo}`.trim());
  return partes.length ? partes.join(' + ') : 'Efectivo';
}

/**
 * Valida el pago de una venta. Devuelve el mensaje de error o '' si es correcto.
 * Reglas: los montos son números >= 0; si hay pago digital se elige Yape o Plin; si hay pago con tarjeta
 * se indica la marca y si es crédito o débito; lo digital + tarjeta no supera el total (el vuelto solo sale
 * del efectivo); y lo pagado cubre el total.
 */
export function validarPago(total, p) {
  const montos = [p.pagoEfectivo, p.pagoDigital, p.pagoTarjeta].map((m) => Number(m) || 0);
  if (montos.some((m) => !Number.isFinite(m) || m < 0)) return 'Los montos de pago deben ser números mayores o iguales a 0';
  const [efectivo, digital, tarjeta] = montos;
  if (digital > 0 && !BILLETERAS.includes(p.billetera)) return 'Elige si el pago digital fue con Yape o Plin';
  if (tarjeta > 0 && !MARCAS_TARJETA.includes(p.tarjetaMarca)) return 'Elige la marca de la tarjeta (Visa, Mastercard...)';
  if (tarjeta > 0 && !TIPOS_TARJETA.includes(p.tarjetaTipo)) return 'Indica si la tarjeta es de crédito o de débito';
  if (redondear(digital + tarjeta) > total) return 'Yape/Plin y tarjeta juntos no pueden superar el total';
  if (calcularPagado(efectivo, digital, tarjeta) < total) return `El monto pagado es menor que el total (S/ ${total.toFixed(2)})`;
  return '';
}
