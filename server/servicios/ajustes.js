// Servicio de ajustes de stock (entradas o salidas con motivo obligatorio).
import { ErrorHttp } from '../errores.js';
import { anotarMovimiento } from './productos.js';
import { MOTIVOS } from '../../shared/catalogos.js';

/**
 * Registra un ajuste de stock y lo anota en el historial del producto.
 * @param {object} cuerpo { productoId, tipo: 'Entrada'|'Salida', cantidad, motivo, detalle? }
 */
export function registrarAjuste(db, cuerpo, usuario = '') {
  const tipo = cuerpo.tipo;
  if (!MOTIVOS[tipo]) throw new ErrorHttp(400, 'El tipo de ajuste debe ser Entrada o Salida');
  if (!Number.isInteger(cuerpo.cantidad) || cuerpo.cantidad < 1) throw new ErrorHttp(400, 'La cantidad debe ser un entero mayor que 0');
  if (!MOTIVOS[tipo].includes(cuerpo.motivo)) throw new ErrorHttp(400, 'El motivo no es válido para este tipo de ajuste');
  const detalle = String(cuerpo.detalle || '').trim();
  if (cuerpo.motivo === 'Otro' && !detalle) throw new ErrorHttp(400, 'Explica el motivo del ajuste');
  const p = db.buscar('productos', cuerpo.productoId);
  if (!p) throw new ErrorHttp(404, 'No existe el producto');
  const nuevo = tipo === 'Entrada' ? p.stock + cuerpo.cantidad : p.stock - cuerpo.cantidad;
  if (nuevo < 0) throw new ErrorHttp(409, `Stock insuficiente: quedan ${p.stock} unidades`);
  const motivo = cuerpo.motivo === 'Otro' ? `Otro: ${detalle}` : cuerpo.motivo;

  return db.transaccion(() => {
    db.guardar('productos', { ...p, stock: nuevo });
    const ajuste = {
      id: db.nuevoId(), fecha: new Date().toISOString(), productoId: p.id, producto: p.nombre, tipo,
      cantidad: cuerpo.cantidad, stockAnterior: p.stock, stockNuevo: nuevo, motivo, usuario,
    };
    db.guardar('ajustes', ajuste);
    anotarMovimiento(db, p, {
      tipo: `Ajuste de ${tipo.toLowerCase()}`, cantidad: tipo === 'Entrada' ? cuerpo.cantidad : -cuerpo.cantidad,
      stockAnterior: p.stock, stockNuevo: nuevo, detalle: motivo, usuario,
    });
    return ajuste;
  });
}
