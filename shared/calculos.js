// Funciones matemáticas puras, compartidas por el cliente (React) y el servidor (Node).
// Todas redondean a 2 decimales.

export const TASA_IGV = 0.18;

/** Redondea a 2 decimales. Devuelve 0 si el valor no es un número finito. */
export function redondear(numero) {
  const n = Number(numero);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** subtotal = suma(precio x cantidad) */
export function calcularSubtotal(items) {
  return redondear(items.reduce((acum, it) => acum + it.precio * it.cantidad, 0));
}

/** descuento = subtotal x (porcentaje / 100). El porcentaje se limita a 0-100. */
export function calcularDescuento(subtotal, porcentaje) {
  const pct = Math.min(Math.max(Number(porcentaje) || 0, 0), 100);
  return redondear(subtotal * (pct / 100));
}

/** total = subtotal - descuento */
export function calcularTotal(subtotal, descuento) {
  return redondear(subtotal - descuento);
}

/** IGV incluido (18 %): base = total / 1.18 ; IGV = total - base */
export function calcularIgv(total) {
  const base = redondear(total / (1 + TASA_IGV));
  return { base, igv: redondear(total - base) };
}

/** vuelto = montoRecibido - total */
export function calcularVuelto(montoRecibido, total) {
  return redondear(montoRecibido - total);
}

/** ganancia = suma((precioVenta - precioCompra) x cantidad) */
export function calcularGanancia(items) {
  return redondear(items.reduce((acum, it) => acum + (it.precio - it.precioCompra) * it.cantidad, 0));
}

/** margen (%) = (precioVenta - precioCompra) / precioCompra x 100. Si el precio de compra es 0 devuelve 0. */
export function calcularMargen(precioVenta, precioCompra) {
  if (!precioCompra) return 0;
  return redondear(((precioVenta - precioCompra) / precioCompra) * 100);
}

/** stock bajo: stock <= stock mínimo */
export function tieneStockBajo(stock, stockMin) {
  return stock <= stockMin;
}

/** costo de una línea de compra = cantidad x precio de compra */
export function calcularCostoCompra(cantidad, precioCompra) {
  return redondear((Number(cantidad) || 0) * (Number(precioCompra) || 0));
}

/** total de una compra con varios productos = suma(cantidad x precio de compra) */
export function calcularTotalCompra(items) {
  return redondear(items.reduce((acum, it) => acum + calcularCostoCompra(it.cantidad, it.precioCompra), 0));
}

/** pagado = efectivo + billetera digital (Yape/Plin) + tarjeta */
export function calcularPagado(efectivo, digital, tarjeta = 0) {
  return redondear((Number(efectivo) || 0) + (Number(digital) || 0) + (Number(tarjeta) || 0));
}

/**
 * Todos los totales de una venta a partir de sus ítems y el porcentaje de descuento.
 * @param {{precio:number, precioCompra:number, cantidad:number}[]} items
 * @param {number} porcentaje
 */
export function calcularTotales(items, porcentaje) {
  const subtotal = calcularSubtotal(items);
  const descuento = calcularDescuento(subtotal, porcentaje);
  const total = calcularTotal(subtotal, descuento);
  const { base, igv } = calcularIgv(total);
  return { subtotal, descuento, total, base, igv, ganancia: redondear(calcularGanancia(items) - descuento) };
}
