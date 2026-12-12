// Ayudas para las compras: validación del formulario con varios productos y lectura de compras antiguas.
import { obligatorio, enteroPositivo, decimalNoNegativo, fechaVencimiento } from './validators.js';
import { estadoVencimiento } from './formato.js';

export const LINEA_VACIA = { productoId: '', cantidad: '', precioCompra: '', precioVenta: '', vencimiento: '' };

/**
 * Valida el proveedor y cada línea de la compra.
 * @returns {{proveedor:string, ruc:string, lineas:object[], hayErrores:boolean}} mensajes de error por campo
 */
export function validarCompraForm({ proveedor, ruc, lineas }) {
  const ruc11 = ruc.trim() === '' || /^\d{11}$/.test(ruc.trim()) ? '' : 'El RUC debe tener 11 dígitos';
  const prov = obligatorio(proveedor) || (proveedor.trim().length < 2 ? 'Escribe el nombre completo' : '');
  const usados = new Set();
  const errLineas = lineas.map((l) => {
    const e = {
      productoId: obligatorio(l.productoId) || (usados.has(l.productoId) ? 'Producto repetido' : ''),
      cantidad: enteroPositivo(l.cantidad),
      precioCompra: decimalNoNegativo(l.precioCompra),
      precioVenta: decimalNoNegativo(l.precioVenta),
      vencimiento: fechaVencimiento(l.vencimiento),
    };
    usados.add(l.productoId);
    return e;
  });
  const hayErrores = Boolean(prov || ruc11 || errLineas.some((e) => Object.values(e).some(Boolean)));
  return { proveedor: prov, ruc: ruc11, lineas: errLineas, hayErrores };
}

/** Devuelve las líneas de una compra; las compras guardadas en el RA3 traían un solo producto sin "items". */
export function itemsDe(c) {
  if (c.items) return c.items;
  return [{ productoId: c.productoId, producto: c.producto, cantidad: c.cantidad, precioCompra: c.precioCompra, precioVenta: c.precioVenta, vencimiento: c.vencimiento, subtotal: c.total }];
}

/** Compra tal como la usa la pantalla (con número y proveedor aunque sea una compra antigua). */
export function normalizarCompra(c) {
  return { ...c, numero: c.numero || 'Sin boleta', proveedor: c.proveedor || { nombre: '—', ruc: '' }, items: itemsDe(c) };
}

/** Peor estado de vencimiento entre los productos de la compra: Vencido > Por vencer > Vigente. */
export function estadoCompra(c) {
  const estados = c.items.map((i) => estadoVencimiento(i.vencimiento));
  return ['Vencido', 'Por vencer'].find((e) => estados.includes(e)) || 'Vigente';
}
