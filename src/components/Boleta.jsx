// Boletas de venta y de compra. Se muestran en una ventana y se pueden imprimir o guardar como PDF
// con el botón "Imprimir" del navegador. Son comprobantes internos: no tienen valor tributario.
import Modal from './Modal.jsx';
import { NEGOCIO } from '../config/negocio.js';
import { soles, fechaHora, fechaCorta } from '../utils/formato.js';

function Cabecera({ titulo, numero }) {
  return (
    <header className="boleta-cabecera">
      <strong className="boleta-negocio">{NEGOCIO.nombre}</strong>
      <span>RUC {NEGOCIO.ruc}</span>
      <span>{NEGOCIO.direccion}</span>
      <div className="boleta-titulo">
        <strong>{titulo}</strong>
        <strong>{numero}</strong>
      </div>
    </header>
  );
}

function BoletaVenta({ v }) {
  const filas = [
    v.pagoEfectivo > 0 && ['Efectivo recibido', v.pagoEfectivo],
    v.pagoDigital > 0 && [`${v.billetera || 'Yape/Plin'}`, v.pagoDigital],
    v.pagoTarjeta > 0 && [`Tarjeta ${v.tarjetaMarca} ${v.tarjetaTipo}`, v.pagoTarjeta],
  ].filter(Boolean);
  return (
    <>
      <Cabecera titulo="BOLETA DE VENTA" numero={v.numero || 'Sin número'} />
      <p className="boleta-datos">Fecha: {fechaHora(v.fecha)}{v.usuario ? ` · Atendió: ${v.usuario}` : ''}</p>
      <table className="boleta-tabla">
        <thead><tr><th>Cant.</th><th>Descripción</th><th>P. unit.</th><th>Importe</th></tr></thead>
        <tbody>
          {v.items.map((i) => (
            <tr key={i.id}><td>{i.cantidad}</td><td>{i.nombre}</td><td>{soles(i.precio)}</td><td>{soles(i.precio * i.cantidad)}</td></tr>
          ))}
        </tbody>
      </table>
      <dl className="boleta-totales">
        <div><dt>Subtotal</dt><dd>{soles(v.subtotal)}</dd></div>
        {v.descuento > 0 && <div><dt>Descuento ({v.descuentoPct} %)</dt><dd>− {soles(v.descuento)}</dd></div>}
        <div><dt>Base imponible</dt><dd>{soles(v.base ?? v.total - v.igv)}</dd></div>
        <div><dt>IGV incluido (18 %)</dt><dd>{soles(v.igv)}</dd></div>
        <div className="total"><dt>TOTAL</dt><dd>{soles(v.total)}</dd></div>
      </dl>
      <p className="boleta-subtitulo">Forma de pago: <strong>{v.metodo}</strong></p>
      <dl className="boleta-totales">
        {filas.map(([texto, monto]) => <div key={texto}><dt>{texto}</dt><dd>{soles(monto)}</dd></div>)}
        {v.vuelto > 0 && <div><dt>Vuelto</dt><dd>{soles(v.vuelto)}</dd></div>}
      </dl>
    </>
  );
}

function BoletaCompra({ c }) {
  return (
    <>
      <Cabecera titulo="BOLETA DE COMPRA" numero={c.numero} />
      <p className="boleta-datos">Fecha: {fechaHora(c.fecha)}{c.usuario ? ` · Registró: ${c.usuario}` : ''}</p>
      <p className="boleta-subtitulo">
        Proveedor: <strong>{c.proveedor.nombre}</strong>{c.proveedor.ruc ? ` · RUC ${c.proveedor.ruc}` : ''}
      </p>
      <table className="boleta-tabla">
        <thead><tr><th>Cant.</th><th>Producto</th><th>P. compra</th><th>Vence</th><th>Importe</th></tr></thead>
        <tbody>
          {c.items.map((i) => (
            <tr key={i.productoId}>
              <td>{i.cantidad}</td><td>{i.producto}</td><td>{soles(i.precioCompra)}</td>
              <td>{i.vencimiento ? fechaCorta(i.vencimiento) : '—'}</td><td>{soles(i.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="boleta-totales">
        <div className="total"><dt>TOTAL COMPRA</dt><dd>{soles(c.total)}</dd></div>
      </dl>
    </>
  );
}

/**
 * Ventana con la boleta lista para imprimir.
 * @param {{tipo:'venta'|'compra', datos:object|null, alCerrar:Function}} props
 */
export default function ModalBoleta({ tipo, datos, alCerrar }) {
  return (
    <Modal titulo={tipo === 'venta' ? 'Boleta de venta' : 'Boleta de compra'} abierto={Boolean(datos)} alCerrar={alCerrar}>
      {datos && (
        <article className="boleta" aria-label="Boleta">
          {tipo === 'venta' ? <BoletaVenta v={datos} /> : <BoletaCompra c={datos} />}
          <p className="boleta-pie">Comprobante interno sin valor tributario. Gracias por su preferencia.</p>
        </article>
      )}
      <div className="botones-modal no-imprimir">
        <button type="button" className="btn btn-secundario" onClick={alCerrar}>Cerrar</button>
        <button type="button" className="btn" onClick={() => window.print()}>Imprimir / Guardar PDF</button>
      </div>
    </Modal>
  );
}
