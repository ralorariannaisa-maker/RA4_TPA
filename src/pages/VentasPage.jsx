// Punto de venta: buscador + carrito + totales + pago (efectivo, Yape/Plin, tarjeta), boleta e historial de ventas.
// El servidor valida el stock y el pago, descuenta el stock y numera la boleta en una sola transacción.
import { useState } from 'react';
import FormField from '../components/FormField.jsx';
import Modal from '../components/Modal.jsx';
import ModalBoleta from '../components/Boleta.jsx';
import PanelPago from '../components/PanelPago.jsx';
import { useToast } from '../components/Toast.jsx';
import { aNumero, cantidadVenta, porcentaje } from '../utils/validators.js';
import { calcularTotales, calcularPagado, calcularVuelto, tieneStockBajo } from '../utils/calculos.js';
import { BILLETERAS, MARCAS_TARJETA, TIPOS_TARJETA, validarPago } from '../../shared/pagos.js';
import { PAGO_VACIO, erroresMontos, pagoNumerico } from '../utils/pago.js';
import { soles, fechaHora } from '../utils/formato.js';
import { api, obtener, refrescar } from '../utils/storage.js';

const FORMULAS = [
  ['Subtotal', 'suma(precio × cantidad)'], ['Descuento', 'subtotal × (porcentaje ÷ 100)'], ['Total', 'subtotal − descuento'],
  ['Base imponible', 'total ÷ 1.18'], ['IGV incluido (18 %)', 'total − base imponible'],
  ['Pagado', 'efectivo + Yape/Plin + tarjeta'], ['Vuelto', 'pagado − total (solo sale del efectivo)'],
  ['Ganancia', 'suma((precio de venta − precio de compra) × cantidad) − descuento'],
  ['Margen (%)', '(precio de venta − precio de compra) ÷ precio de compra × 100'], ['Stock bajo', 'stock ≤ stock mínimo'],
];

export default function VentasPage() {
  const { mostrar } = useToast();
  const [productos, setProductos] = useState(() => obtener('productos'));
  const [ventas, setVentas] = useState(() => obtener('ventas'));
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [descuentoTxt, setDescuentoTxt] = useState('0');
  const [pago, setPago] = useState(PAGO_VACIO);
  const [tocado, setTocado] = useState({});
  const [intento, setIntento] = useState(false);
  const [verFormulas, setVerFormulas] = useState(false);
  const [boleta, setBoleta] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const filtrados = productos.filter((p) => p.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()));
  const stockDe = (id) => productos.find((p) => p.id === id)?.stock ?? 0;

  // Agrega 1 unidad al carrito (valida contra el stock)
  const agregar = (p) => {
    const enCarrito = carrito.find((c) => c.id === p.id);
    const nueva = (enCarrito ? enCarrito.cantidad : 0) + 1;
    const error = cantidadVenta(nueva, p.stock);
    if (error) { mostrar(error, 'error'); return; }
    if (enCarrito) setCarrito(carrito.map((c) => (c.id === p.id ? { ...c, cantidad: nueva } : c)));
    else setCarrito([...carrito, { id: p.id, nombre: p.nombre, precio: p.precioVenta, precioCompra: p.precioCompra, cantidad: 1 }]);
  };

  const cambiarCantidad = (id, delta) => {
    const nueva = carrito.find((c) => c.id === id).cantidad + delta;
    if (nueva < 1) return;
    const error = cantidadVenta(nueva, stockDe(id));
    if (error) { mostrar(error, 'error'); return; }
    setCarrito(carrito.map((c) => (c.id === id ? { ...c, cantidad: nueva } : c)));
  };

  // Cálculos en vivo (las mismas fórmulas que usa el servidor)
  const errDescuento = porcentaje(descuentoTxt);
  const pct = errDescuento ? 0 : aNumero(descuentoTxt);
  const { subtotal, descuento, total, igv } = calcularTotales(carrito, pct);

  const errMontos = erroresMontos(pago);
  const pagoNum = pagoNumerico(pago);
  const pagado = calcularPagado(pagoNum.pagoEfectivo, pagoNum.pagoDigital, pagoNum.pagoTarjeta);
  const errCampos = {
    ...errMontos,
    billetera: pagoNum.pagoDigital > 0 && !BILLETERAS.includes(pago.billetera) ? 'Elige Yape o Plin' : '',
    marca: pagoNum.pagoTarjeta > 0 && !MARCAS_TARJETA.includes(pago.marca) ? 'Elige la marca' : '',
    tipo: pagoNum.pagoTarjeta > 0 && !TIPOS_TARJETA.includes(pago.tipo) ? 'Crédito o débito' : '',
  };
  const hayErrorCampo = Object.values(errCampos).some(Boolean);
  const errPago = hayErrorCampo ? '' : validarPago(total, pagoNum);
  const vuelto = hayErrorCampo || errPago ? 0 : calcularVuelto(pagado, total);

  // Muestra el error solo si el campo fue tocado o se intentó confirmar
  const ver = (campo, error) => (tocado[campo] || intento ? error : '');
  const alTocar = (campo) => () => setTocado({ ...tocado, [campo]: true });
  const erroresVisibles = Object.fromEntries(Object.entries(errCampos).map(([k, e]) => [k, ver(k, e)]));

  const confirmar = async () => {
    setIntento(true);
    if (carrito.length === 0) { mostrar('Agrega productos al carrito', 'error'); return; }
    if (errDescuento) { mostrar('Revisa el descuento', 'error'); return; }
    if (hayErrorCampo) { mostrar('Revisa los datos del pago', 'error'); return; }
    if (errPago) { mostrar(errPago, 'error'); return; }
    setEnviando(true);
    try {
      const venta = await api('/ventas', 'POST', {
        items: carrito.map((c) => ({ id: c.id, cantidad: c.cantidad })), descuentoPct: pct, ...pagoNum,
      });
      await refrescar('productos', 'ventas', 'movimientos');
      setProductos(obtener('productos'));
      setVentas(obtener('ventas'));
      setCarrito([]); setDescuentoTxt('0'); setPago(PAGO_VACIO); setTocado({}); setIntento(false);
      setBoleta(venta);
      mostrar('Venta registrada correctamente');
    } catch (e) {
      mostrar(e.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section>
      <div className="encabezado-pagina">
        <h1>Ventas</h1>
        <button type="button" className="btn btn-ambar" onClick={() => setVerFormulas(true)}>¿Cómo se calcula?</button>
      </div>

      <div className="rejilla-venta">
        <div className="tarjeta">
          <h2>Productos</h2>
          <div className="campo">
            <label htmlFor="buscarVenta">Buscar producto</label>
            <input id="buscarVenta" type="search" placeholder="Escribe un nombre..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>
          <ul className="lista-productos">
            {filtrados.map((p) => (
              <li key={p.id}>
                <button type="button" className="producto-btn" onClick={() => agregar(p)} disabled={p.stock === 0}>
                  <span>{p.nombre}</span>
                  <span className="producto-detalle">
                    {soles(p.precioVenta)} · stock {p.stock}
                    {tieneStockBajo(p.stock, p.stockMin) && <span className="etiqueta">{p.stock === 0 ? 'Agotado' : 'Stock bajo'}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {filtrados.length === 0 && <p className="vacio">No se encontraron productos.</p>}
        </div>

        <div className="tarjeta">
          <h2>Carrito</h2>
          {carrito.length === 0 ? (
            <p className="vacio">Haz clic en un producto para agregarlo.</p>
          ) : (
            <ul className="carrito">
              {carrito.map((c) => (
                <li key={c.id}>
                  <div className="carrito-nombre"><strong>{c.nombre}</strong><span>{soles(c.precio)} c/u</span></div>
                  <div className="cantidad">
                    <button type="button" className="btn btn-secundario btn-chico" onClick={() => cambiarCantidad(c.id, -1)} aria-label={`Quitar una unidad de ${c.nombre}`}>−</button>
                    <span aria-live="polite">{c.cantidad}</span>
                    <button type="button" className="btn btn-secundario btn-chico" onClick={() => cambiarCantidad(c.id, 1)} aria-label={`Agregar una unidad de ${c.nombre}`}>+</button>
                  </div>
                  <strong className="carrito-importe">{soles(c.precio * c.cantidad)}</strong>
                  <button type="button" className="btn btn-peligro btn-chico" onClick={() => setCarrito(carrito.filter((x) => x.id !== c.id))}>Quitar</button>
                </li>
              ))}
            </ul>
          )}

          <FormField id="descuento" label="Descuento (%)" inputMode="decimal" value={descuentoTxt}
            onChange={(e) => setDescuentoTxt(e.target.value)} onBlur={alTocar('descuento')} error={ver('descuento', errDescuento)} />

          <dl className="totales">
            <div><dt>Subtotal</dt><dd>{soles(subtotal)}</dd></div>
            <div><dt>Descuento ({pct} %)</dt><dd>− {soles(descuento)}</dd></div>
            <div><dt>IGV incluido (18 %)</dt><dd>{soles(igv)}</dd></div>
            <div className="total"><dt>Total</dt><dd>{soles(total)}</dd></div>
          </dl>

          <PanelPago pago={pago} alCambiar={(campo, valor) => setPago({ ...pago, [campo]: valor })} alTocar={alTocar}
            errores={erroresVisibles} errorPago={intento || tocado.efectivo || tocado.digital || tocado.tarjeta ? errPago : ''}
            pagado={pagado} vuelto={vuelto} />

          <button type="button" className="btn btn-completo" onClick={confirmar} disabled={enviando}>
            {enviando ? 'Registrando...' : 'Confirmar venta'}
          </button>
        </div>
      </div>

      <div className="tarjeta">
        <h2>Historial de ventas</h2>
        {ventas.length === 0 ? (
          <p className="vacio">Aún no hay ventas registradas.</p>
        ) : (
          <div className="tabla-scroll">
            <table>
              <thead><tr><th>Boleta</th><th>Fecha</th><th>Total</th><th>Método de pago</th><th>Acciones</th></tr></thead>
              <tbody>
                {ventas.map((v) => (
                  <tr key={v.id}>
                    <td>{v.numero || 'Sin boleta'}</td>
                    <td>{fechaHora(v.fecha)}</td>
                    <td>{soles(v.total)}</td>
                    <td>{v.metodo}</td>
                    <td><button type="button" className="btn btn-secundario btn-chico" onClick={() => setBoleta(v)}>Ver boleta</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ModalBoleta tipo="venta" datos={boleta} alCerrar={() => setBoleta(null)} />

      <Modal titulo="¿Cómo se calcula?" abierto={verFormulas} alCerrar={() => setVerFormulas(false)}>
        <ul className="formulas">
          {FORMULAS.map(([nombre, formula]) => <li key={nombre}><strong>{nombre}</strong> = {formula}</li>)}
        </ul>
        <div className="botones-modal"><button type="button" className="btn" onClick={() => setVerFormulas(false)}>Entendido</button></div>
      </Modal>
    </section>
  );
}
