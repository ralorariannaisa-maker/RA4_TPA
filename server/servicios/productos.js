// Servicio de productos: alta, edición y baja. Registra el historial (movimientos) de cada producto.
import { ErrorHttp } from '../errores.js';

const esNum = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const esEntero = (v) => Number.isInteger(v) && v >= 0;

/** Valida un producto. Devuelve el mensaje de error o ''. */
export function validarProducto(d) {
  if (!String(d.nombre || '').trim()) return 'El nombre es obligatorio';
  if (!esNum(d.precioCompra) || !esNum(d.precioVenta)) return 'Los precios deben ser números mayores o iguales a 0';
  if (!esEntero(d.stock) || !esEntero(d.stockMin)) return 'El stock y el stock mínimo deben ser enteros mayores o iguales a 0';
  return '';
}

/**
 * Anota un movimiento en el historial de un producto.
 * @param {object} db base de datos
 * @param {object} p producto afectado
 * @param {{tipo:string, cantidad:number, stockAnterior:number, stockNuevo:number, detalle?:string, referencia?:string, usuario?:string}} m
 */
export function anotarMovimiento(db, p, m) {
  db.guardar('movimientos', {
    id: db.nuevoId(),
    fecha: new Date().toISOString(),
    productoId: p.id,
    producto: p.nombre,
    detalle: '',
    referencia: '',
    ...m,
  });
}

/** Crea un producto y deja anotado su stock inicial. */
export function crearProducto(db, cuerpo, usuario = '') {
  const error = validarProducto(cuerpo);
  if (error) throw new ErrorHttp(400, error);
  const id = cuerpo.id || db.nuevoId();
  if (db.buscar('productos', id)) throw new ErrorHttp(409, 'El registro ya existe');
  const p = { ...cuerpo, id, nombre: cuerpo.nombre.trim() };
  db.transaccion(() => {
    db.guardar('productos', p);
    anotarMovimiento(db, p, { tipo: 'Alta', cantidad: p.stock, stockAnterior: 0, stockNuevo: p.stock, detalle: 'Producto registrado con stock inicial', usuario });
  });
  return p;
}

const CAMPOS_EDITABLES = [['nombre', 'Nombre'], ['categoria', 'Categoría'], ['precioVenta', 'Precio de venta'], ['stockMin', 'Stock mínimo']];

/**
 * Edita un producto. Regla de negocio: el stock y el precio de compra NO se cambian aquí
 * (solo con compras, ventas o ajustes), así que se conservan los valores guardados.
 */
export function editarProducto(db, id, cuerpo, usuario = '') {
  const actual = db.buscar('productos', id);
  if (!actual) throw new ErrorHttp(404, 'No existe el registro');
  const nuevo = { ...actual, ...cuerpo, id, stock: actual.stock, precioCompra: actual.precioCompra };
  const error = validarProducto(nuevo);
  if (error) throw new ErrorHttp(400, error);
  nuevo.nombre = nuevo.nombre.trim();
  const cambios = CAMPOS_EDITABLES.filter(([c]) => actual[c] !== nuevo[c]).map(([c, etiqueta]) => `${etiqueta}: ${actual[c]} → ${nuevo[c]}`);
  db.transaccion(() => {
    db.guardar('productos', nuevo);
    if (cambios.length) {
      anotarMovimiento(db, nuevo, { tipo: 'Edición', cantidad: 0, stockAnterior: actual.stock, stockNuevo: actual.stock, detalle: cambios.join(' · '), usuario });
    }
  });
  return nuevo;
}

/** Elimina un producto (su historial se conserva). */
export function eliminarProducto(db, id) {
  if (!db.buscar('productos', id)) throw new ErrorHttp(404, 'No existe el registro');
  db.borrar('productos', id);
}
