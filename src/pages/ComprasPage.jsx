// Compras: una boleta de compra puede traer varios productos de un mismo proveedor.
// Incluye búsqueda del historial (texto y fechas) y la boleta de cada compra.
import { useMemo, useState } from 'react';
import FormField from '../components/FormField.jsx';
import LineasCompra from '../components/LineasCompra.jsx';
import Modal from '../components/Modal.jsx';
import ModalBoleta from '../components/Boleta.jsx';
import { useToast } from '../components/Toast.jsx';
import { aNumero } from '../utils/validators.js';
import { LINEA_VACIA, estadoCompra, normalizarCompra, validarCompraForm } from '../utils/compras.js';
import { calcularTotalCompra, redondear } from '../utils/calculos.js';
import { soles, fechaHora } from '../utils/formato.js';
import { api, obtener, refrescar } from '../utils/storage.js';

let contador = 0;
const nuevaLinea = () => ({ ...LINEA_VACIA, clave: ++contador });
const formularioVacio = () => ({ proveedor: '', ruc: '', lineas: [nuevaLinea()] });
const fechaLocal = (iso) => new Date(iso).toLocaleDateString('en-CA');

export default function ComprasPage() {
  const { mostrar } = useToast();
  const [productos, setProductos] = useState(() => obtener('productos'));
  const [compras, setCompras] = useState(() => obtener('compras').map(normalizarCompra));
  const [form, setForm] = useState(formularioVacio);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [tocado, setTocado] = useState({});
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [boleta, setBoleta] = useState(null);
  const [filtro, setFiltro] = useState({ texto: '', desde: '', hasta: '' });

  const errores = validarCompraForm(form);
  const ver = (clave, error) => (tocado[clave] || intento ? error : '');
  const alTocar = (clave) => () => setTocado({ ...tocado, [clave]: true });
  const totalForm = calcularTotalCompra(form.lineas.map((l) => ({ cantidad: aNumero(l.cantidad), precioCompra: aNumero(l.precioCompra) })));

  const abrir = () => { setForm(formularioVacio()); setTocado({}); setIntento(false); setModalAbierto(true); };
  const cambiarLinea = (i, parcial) => setForm({ ...form, lineas: form.lineas.map((l, j) => (j === i ? { ...l, ...parcial } : l)) });
  const quitarLinea = (i) => setForm({ ...form, lineas: form.lineas.filter((_, j) => j !== i) });

  const registrar = async (e) => {
    e.preventDefault();
    setIntento(true);
    if (errores.hayErrores) { mostrar('Revisa los datos de la compra', 'error'); return; }
    setEnviando(true);
    try {
      const compra = await api('/compras', 'POST', {
        proveedor: { nombre: form.proveedor.trim(), ruc: form.ruc.trim() },
        items: form.lineas.map((l) => ({
          productoId: Number(l.productoId), cantidad: Number(l.cantidad), precioCompra: aNumero(l.precioCompra),
          precioVenta: aNumero(l.precioVenta), vencimiento: l.vencimiento,
        })),
      });
      await refrescar('productos', 'compras', 'movimientos');
      setProductos(obtener('productos'));
      setCompras(obtener('compras').map(normalizarCompra));
      setModalAbierto(false);
      setBoleta(normalizarCompra(compra));
      mostrar('Compra registrada correctamente');
    } catch (err) {
      mostrar(err.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  // Búsqueda: por boleta, proveedor, RUC o producto, y por rango de fechas
  const encontradas = useMemo(() => {
    const q = filtro.texto.trim().toLowerCase();
    return compras.filter((c) => {
      const dia = fechaLocal(c.fecha);
      if (filtro.desde && dia < filtro.desde) return false;
      if (filtro.hasta && dia > filtro.hasta) return false;
      if (!q) return true;
      return [c.numero, c.proveedor.nombre, c.proveedor.ruc, ...c.items.map((i) => i.producto)].some((t) => String(t || '').toLowerCase().includes(q));
    });
  }, [compras, filtro]);
  const hayFiltro = filtro.texto || filtro.desde || filtro.hasta;
  const cambiarFiltro = (e) => setFiltro({ ...filtro, [e.target.name]: e.target.value });

  return (
    <section>
      <div className="encabezado-pagina">
        <h1>Compras</h1>
        <button type="button" className="btn" onClick={abrir}>Nueva compra</button>
      </div>

      <div className="tarjeta">
        <h2>Historial de compras</h2>
        <div className="filtros">
          <div className="campo campo-busqueda">
            <label htmlFor="texto">Buscar compra</label>
            <input id="texto" name="texto" type="search" placeholder="Boleta, proveedor, RUC o producto..." value={filtro.texto} onChange={cambiarFiltro} />
          </div>
          <div className="campo"><label htmlFor="desde">Desde</label><input id="desde" name="desde" type="date" value={filtro.desde} onChange={cambiarFiltro} /></div>
          <div className="campo"><label htmlFor="hasta">Hasta</label><input id="hasta" name="hasta" type="date" value={filtro.hasta} onChange={cambiarFiltro} /></div>
          {hayFiltro && <button type="button" className="btn btn-secundario" onClick={() => setFiltro({ texto: '', desde: '', hasta: '' })}>Limpiar</button>}
        </div>
        {compras.length > 0 && (
          <p className="resultado-filtro" aria-live="polite">
            {encontradas.length} de {compras.length} compras · Total: <strong>{soles(redondear(encontradas.reduce((a, c) => a + c.total, 0)))}</strong>
          </p>
        )}

        {compras.length === 0 ? (
          <p className="vacio">Aún no hay compras registradas.</p>
        ) : encontradas.length === 0 ? (
          <p className="vacio">No se encontraron compras con esa búsqueda.</p>
        ) : (
          <div className="tabla-scroll">
            <table>
              <thead><tr><th>Boleta</th><th>Fecha</th><th>Proveedor</th><th>Productos</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>
                {encontradas.map((c) => {
                  const estado = estadoCompra(c);
                  return (
                    <tr key={c.id} className={estado === 'Vigente' ? '' : 'fila-baja'}>
                      <td>{c.numero}</td>
                      <td>{fechaHora(c.fecha)}</td>
                      <td>{c.proveedor.nombre}</td>
                      <td>{c.items.length === 1 ? c.items[0].producto : `${c.items.length} productos`}<small className="detalle-linea">{c.items.map((i) => `${i.cantidad} × ${i.producto}`).join(', ')}</small></td>
                      <td>{soles(c.total)}</td>
                      <td>{estado === 'Vigente' ? estado : <span className="etiqueta">{estado}</span>}</td>
                      <td><button type="button" className="btn btn-secundario btn-chico" onClick={() => setBoleta(c)}>Ver boleta</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal titulo="Nueva compra" abierto={modalAbierto} alCerrar={() => setModalAbierto(false)}>
        <form onSubmit={registrar} noValidate>
          <div className="fila-dos">
            <FormField id="proveedor" label="Proveedor" value={form.proveedor} autoFocus
              onChange={(e) => setForm({ ...form, proveedor: e.target.value })} onBlur={alTocar('proveedor')} error={ver('proveedor', errores.proveedor)} />
            <FormField id="ruc" label="RUC del proveedor (opcional)" inputMode="numeric" value={form.ruc}
              onChange={(e) => setForm({ ...form, ruc: e.target.value })} onBlur={alTocar('ruc')} error={ver('ruc', errores.ruc)} />
          </div>
          <LineasCompra lineas={form.lineas} productos={productos} errores={errores.lineas} alCambiar={cambiarLinea}
            alQuitar={quitarLinea} alTocar={alTocar} ver={ver} />
          <button type="button" className="btn btn-secundario" onClick={() => setForm({ ...form, lineas: [...form.lineas, nuevaLinea()] })}
            disabled={form.lineas.length >= productos.length}>+ Agregar otro producto</button>
          <p className="vuelto">Total de la compra: <strong>{soles(totalForm)}</strong></p>
          <div className="botones-modal">
            <button type="button" className="btn btn-secundario" onClick={() => setModalAbierto(false)}>Cancelar</button>
            <button type="submit" className="btn" disabled={enviando}>{enviando ? 'Registrando...' : 'Registrar compra'}</button>
          </div>
        </form>
      </Modal>

      <ModalBoleta tipo="compra" datos={boleta} alCerrar={() => setBoleta(null)} />
    </section>
  );
}
