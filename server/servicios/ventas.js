// Servicio de ventas: valida stock y pago, descuenta el stock y guarda la boleta en UNA sola transacción.
import { ErrorHttp } from '../errores.js';
import { anotarMovimiento } from './productos.js';
import { calcularTotales, calcularPagado, calcularVuelto, redondear } from '../../shared/calculos.js';
import { describirMetodo, validarPago } from '../../shared/pagos.js';

const SERIE_VENTA = 'B001';
export const formatearNumero = (serie, n) => `${serie}-${String(n).padStart(6, '0')}`;

/**
 * Registra una venta. El cliente solo envía { items: [{id, cantidad}], descuentoPct, pago... };
 * los precios se leen de la base de datos y los totales se calculan aquí, nunca se confía en los del cliente.
 * @returns {object} la venta guardada (incluye el número de boleta)
 */
export function registrarVenta(db, cuerpo, usuario = '') {
  if (!Array.isArray(cuerpo.items) || cuerpo.items.length === 0) throw new ErrorHttp(400, 'La venta no tiene productos');

  // Junta las líneas repetidas del mismo producto y valida existencia y stock
  const pedidas = new Map();
  for (const it of cuerpo.items) {
    if (!Number.isInteger(it.cantidad) || it.cantidad < 1) throw new ErrorHttp(400, 'La cantidad debe ser un entero mayor que 0');
    pedidas.set(it.id, (pedidas.get(it.id) || 0) + it.cantidad);
  }
  const items = [];
  for (const [id, cantidad] of pedidas) {
    const p = db.buscar('productos', id);
    if (!p) throw new ErrorHttp(404, 'Uno de los productos ya no existe');
    if (cantidad > p.stock) throw new ErrorHttp(409, `Stock insuficiente de ${p.nombre}: quedan ${p.stock} unidades`);
    items.push({ id, nombre: p.nombre, precio: p.precioVenta, precioCompra: p.precioCompra, cantidad });
  }

  const pct = Number(cuerpo.descuentoPct) || 0;
  if (pct < 0 || pct > 100) throw new ErrorHttp(400, 'El descuento debe estar entre 0 y 100');
  const t = calcularTotales(items, pct);

  const pago = {
    pagoEfectivo: redondear(cuerpo.pagoEfectivo), pagoDigital: redondear(cuerpo.pagoDigital), billetera: cuerpo.billetera || '',
    pagoTarjeta: redondear(cuerpo.pagoTarjeta), tarjetaMarca: cuerpo.tarjetaMarca || '', tarjetaTipo: cuerpo.tarjetaTipo || '',
  };
  const errorPago = validarPago(t.total, pago);
  if (errorPago) throw new ErrorHttp(400, errorPago);
  if (pago.pagoDigital === 0) pago.billetera = '';
  if (pago.pagoTarjeta === 0) { pago.tarjetaMarca = ''; pago.tarjetaTipo = ''; }

  return db.transaccion(() => {
    const numero = formatearNumero(SERIE_VENTA, db.siguienteNumero('boleta_venta'));
    for (const it of items) {
      const p = db.buscar('productos', it.id);
      db.guardar('productos', { ...p, stock: p.stock - it.cantidad });
      anotarMovimiento(db, p, { tipo: 'Venta', cantidad: -it.cantidad, stockAnterior: p.stock, stockNuevo: p.stock - it.cantidad, detalle: `Boleta de venta ${numero}`, referencia: numero, usuario });
    }
    const venta = {
      id: db.nuevoId(), numero, fecha: new Date().toISOString(), items,
      subtotal: t.subtotal, descuentoPct: pct, descuento: t.descuento, total: t.total, base: t.base, igv: t.igv,
      ...pago, metodo: describirMetodo(pago),
      vuelto: calcularVuelto(calcularPagado(pago.pagoEfectivo, pago.pagoDigital, pago.pagoTarjeta), t.total),
      ganancia: t.ganancia, usuario,
    };
    db.guardar('ventas', venta);
    return venta;
  });
}
