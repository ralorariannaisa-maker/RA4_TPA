// Historial de gestión de un producto: alta, compras, ventas, ajustes de stock y ediciones.
import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { api } from '../utils/storage.js';
import { fechaHora } from '../utils/formato.js';

const CLASE = { Alta: 'mov-alta', Compra: 'mov-entrada', Venta: 'mov-salida', 'Ajuste de entrada': 'mov-entrada', 'Ajuste de salida': 'mov-salida', Edición: 'mov-edicion' };

/**
 * @param {{producto:object|null, alCerrar:Function}} props producto es el que se está consultando (null = cerrado)
 */
export default function HistorialProducto({ producto, alCerrar }) {
  const [movimientos, setMovimientos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!producto) return;
    setMovimientos(null);
    setError('');
    api(`/productos/${producto.id}/historial`).then(setMovimientos).catch((e) => setError(e.message));
  }, [producto]);

  const suma = (tipos) => (movimientos || []).filter((m) => tipos.includes(m.tipo)).reduce((a, m) => a + Math.abs(m.cantidad), 0);

  return (
    <Modal titulo={producto ? `Historial: ${producto.nombre}` : 'Historial'} abierto={Boolean(producto)} alCerrar={alCerrar}>
      {producto && (
        <>
          <p className="descripcion">Stock actual: <strong>{producto.stock}</strong> · Mínimo: {producto.stockMin}</p>
          {error && <p className="error-general" role="alert">{error}</p>}
          {!error && movimientos === null && <p className="vacio">Cargando...</p>}
          {movimientos && (
            <>
              <div className="resumen-historial">
                <span>Comprado <strong>{suma(['Compra'])}</strong></span>
                <span>Vendido <strong>{suma(['Venta'])}</strong></span>
                <span>Ajustes <strong>{suma(['Ajuste de entrada', 'Ajuste de salida'])}</strong></span>
              </div>
              {movimientos.length === 0 ? <p className="vacio">Este producto aún no tiene movimientos.</p> : (
                <div className="tabla-scroll">
                  <table>
                    <thead><tr><th>Fecha</th><th>Movimiento</th><th>Cant.</th><th>Stock</th><th>Detalle</th></tr></thead>
                    <tbody>
                      {movimientos.map((m) => (
                        <tr key={m.id}>
                          <td>{fechaHora(m.fecha)}</td>
                          <td><span className={'mov ' + (CLASE[m.tipo] || '')}>{m.tipo}</span></td>
                          <td>{m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad === 0 ? '—' : m.cantidad}</td>
                          <td>{m.tipo === 'Edición' ? m.stockNuevo : `${m.stockAnterior} → ${m.stockNuevo}`}</td>
                          <td>{m.detalle}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      )}
      <div className="botones-modal"><button type="button" className="btn" onClick={alCerrar}>Cerrar</button></div>
    </Modal>
  );
}
