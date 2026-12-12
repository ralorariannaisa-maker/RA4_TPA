// Servicio de compras: una compra (boleta) puede traer varios productos de un mismo proveedor.
import { ErrorHttp } from '../errores.js';
import { anotarMovimiento } from './productos.js';
import { formatearNumero } from './ventas.js';
import { calcularCostoCompra, calcularTotalCompra, redondear } from '../../shared/calculos.js';

const SERIE_COMPRA = 'C001';
const esPrecio = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Valida el proveedor y cada línea. Devuelve el mensaje de error o ''. */
export function validarCompra(c) {
  const nombre = String(c.proveedor?.nombre || '').trim();
  if (nombre.length < 2) return 'Escribe el nombre del proveedor';
  const ruc = String(c.proveedor?.ruc || '').trim();
  if (ruc && !/^\d{11}$/.test(ruc)) return 'El RUC debe tener 11 dígitos';
  if (!Array.isArray(c.items) || c.items.length === 0) return 'La compra no tiene productos';
  const hoy = new Date().toLocaleDateString('en-CA');
  const vistos = new Set();
  for (const it of c.items) {
    if (vistos.has(it.productoId)) return 'Un producto está repetido en la compra';
    vistos.add(it.productoId);
    if (!Number.isInteger(it.cantidad) || it.cantidad < 1) return 'La cantidad debe ser un entero mayor que 0';
    if (!esPrecio(it.precioCompra) || !esPrecio(it.precioVenta)) return 'Los precios deben ser números mayores o iguales a 0';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(it.vencimiento || ''))) return 'Cada producto necesita su fecha de vencimiento';
    if (it.vencimiento < hoy) return 'La fecha de vencimiento no puede ser anterior a hoy';
  }
  return '';
}

/**
 * Registra una compra: suma el stock, actualiza los precios de cada producto, anota el historial
 * y guarda la boleta de compra, todo en una transacción.
 * @returns {object} la compra guardada (incluye el número de boleta)
 */
export function registrarCompra(db, cuerpo, usuario = '') {
  const error = validarCompra(cuerpo);
  if (error) throw new ErrorHttp(400, error);
  for (const it of cuerpo.items) {
    if (!db.buscar('productos', it.productoId)) throw new ErrorHttp(404, 'Uno de los productos ya no existe');
  }
  return db.transaccion(() => {
    const numero = formatearNumero(SERIE_COMPRA, db.siguienteNumero('boleta_compra'));
    const proveedor = { nombre: cuerpo.proveedor.nombre.trim(), ruc: String(cuerpo.proveedor.ruc || '').trim() };
    const items = cuerpo.items.map((it) => {
      const p = db.buscar('productos', it.productoId);
      const nuevoStock = p.stock + it.cantidad;
      db.guardar('productos', { ...p, stock: nuevoStock, precioCompra: it.precioCompra, precioVenta: it.precioVenta });
      const precios = p.precioCompra !== it.precioCompra || p.precioVenta !== it.precioVenta
        ? ` · Precios: compra ${p.precioCompra} → ${it.precioCompra}, venta ${p.precioVenta} → ${it.precioVenta}` : '';
      anotarMovimiento(db, p, { tipo: 'Compra', cantidad: it.cantidad, stockAnterior: p.stock, stockNuevo: nuevoStock, detalle: `Boleta de compra ${numero} · Proveedor: ${proveedor.nombre}${precios}`, referencia: numero, usuario });
      return {
        productoId: p.id, producto: p.nombre, cantidad: it.cantidad, precioCompra: it.precioCompra,
        precioVenta: it.precioVenta, vencimiento: it.vencimiento, subtotal: calcularCostoCompra(it.cantidad, it.precioCompra),
      };
    });
    const compra = { id: db.nuevoId(), numero, fecha: new Date().toISOString(), proveedor, items, total: redondear(calcularTotalCompra(items)), usuario };
    db.guardar('compras', compra);
    return compra;
  });
}
