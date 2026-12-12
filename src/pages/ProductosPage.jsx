// Inventario: resumen, filtros por categoría y estado de stock, alta/edición, ajuste de stock,
// historial de cada producto y historial general de ajustes.
import { useState } from 'react';
import HistorialProducto from '../components/HistorialProducto.jsx';
import Modal from '../components/Modal.jsx';
import ModalAjuste from '../components/ModalAjuste.jsx';
import ModalProducto from '../components/ModalProducto.jsx';
import { useToast } from '../components/Toast.jsx';
import { calcularMargen, redondear } from '../utils/calculos.js';
import { soles, fechaHora } from '../utils/formato.js';
import { CATEGORIAS } from '../../shared/catalogos.js';
import { api, obtener, refrescar } from '../utils/storage.js';

/** Estado del stock de un producto: Agotado (0), Stock bajo (<= mínimo) o Normal. */
const estadoStock = (p) => (p.stock === 0 ? 'Agotado' : p.stock <= p.stockMin ? 'Stock bajo' : 'Normal');
const CLASE_ESTADO = { Agotado: 'estado-agotado', 'Stock bajo': 'estado-bajo', Normal: 'estado-ok' };

export default function ProductosPage() {
  const { mostrar } = useToast();
  const [productos, setProductos] = useState(() => obtener('productos'));
  const [ajustes, setAjustes] = useState(() => obtener('ajustes'));
  const [filtro, setFiltro] = useState({ texto: '', categoria: '', estado: '' });
  const [modalProducto, setModalProducto] = useState({ abierto: false, editando: null });
  const [porEliminar, setPorEliminar] = useState(null);
  const [porAjustar, setPorAjustar] = useState(null);
  const [verHistorial, setVerHistorial] = useState(null);

  // Ejecuta una operación en la API y vuelve a cargar lo que cambió
  const ejecutar = async (operacion, mensaje) => {
    try {
      await operacion();
      await refrescar('productos', 'ajustes', 'movimientos');
      setProductos(obtener('productos'));
      setAjustes(obtener('ajustes'));
      mostrar(mensaje);
      return true;
    } catch (e) {
      mostrar(e.message, 'error');
      return false;
    }
  };

  const guardarProducto = async (datos) => {
    const { editando } = modalProducto;
    const ok = await ejecutar(
      () => (editando ? api(`/productos/${editando.id}`, 'PUT', { ...editando, ...datos }) : api('/productos', 'POST', datos)),
      editando ? 'Producto actualizado' : 'Producto guardado',
    );
    if (ok) setModalProducto({ abierto: false, editando: null });
  };
  const eliminar = async () => {
    await ejecutar(() => api(`/productos/${porEliminar.id}`, 'DELETE'), 'Producto eliminado');
    setPorEliminar(null);
  };
  const guardarAjuste = async (datos) => {
    const ok = await ejecutar(() => api('/ajustes', 'POST', { ...datos, productoId: porAjustar.id }), 'Ajuste de inventario registrado');
    if (ok) setPorAjustar(null);
  };

  const filtrados = productos.filter((p) => (
    p.nombre.toLowerCase().includes(filtro.texto.trim().toLowerCase())
    && (!filtro.categoria || p.categoria === filtro.categoria)
    && (!filtro.estado || estadoStock(p) === filtro.estado)
  ));
  const cambiarFiltro = (e) => setFiltro({ ...filtro, [e.target.name]: e.target.value });

  const resumen = [
    { titulo: 'Productos', valor: productos.length },
    { titulo: 'Con stock bajo', valor: productos.filter((p) => estadoStock(p) === 'Stock bajo').length, alerta: true },
    { titulo: 'Agotados', valor: productos.filter((p) => p.stock === 0).length, alerta: true },
    { titulo: 'Inventario a costo', valor: soles(redondear(productos.reduce((a, p) => a + p.stock * p.precioCompra, 0))) },
    { titulo: 'Inventario a precio de venta', valor: soles(redondear(productos.reduce((a, p) => a + p.stock * p.precioVenta, 0))) },
  ];

  return (
    <section>
      <div className="encabezado-pagina">
        <h1>Productos</h1>
        <button type="button" className="btn" onClick={() => setModalProducto({ abierto: true, editando: null })}>Nuevo producto</button>
      </div>

      <div className="rejilla-tarjetas">
        {resumen.map((r) => (
          <div key={r.titulo} className={'tarjeta resumen' + (r.alerta && r.valor > 0 ? ' resumen-alerta' : '')}>
            <span className="resumen-titulo">{r.titulo}</span>
            <strong className="resumen-valor">{r.valor}</strong>
          </div>
        ))}
      </div>

      <div className="tarjeta">
        <div className="filtros">
          <div className="campo campo-busqueda">
            <label htmlFor="buscar">Buscar producto</label>
            <input id="buscar" name="texto" type="search" placeholder="Escribe un nombre..." value={filtro.texto} onChange={cambiarFiltro} />
          </div>
          <div className="campo">
            <label htmlFor="filtroCategoria">Categoría</label>
            <select id="filtroCategoria" name="categoria" value={filtro.categoria} onChange={cambiarFiltro}>
              <option value="">Todas</option>
              {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="filtroEstado">Estado del stock</label>
            <select id="filtroEstado" name="estado" value={filtro.estado} onChange={cambiarFiltro}>
              <option value="">Todos</option>
              <option>Agotado</option><option>Stock bajo</option><option>Normal</option>
            </select>
          </div>
        </div>

        <div className="tabla-scroll">
          <table>
            <thead>
              <tr><th>Producto</th><th>Categoría</th><th>P. compra</th><th>P. venta</th><th>Margen</th><th>Stock</th><th>Mínimo</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {filtrados.map((p) => {
                const estado = estadoStock(p);
                return (
                  <tr key={p.id} className={estado === 'Normal' ? '' : 'fila-baja'}>
                    <td><button type="button" className="enlace-texto" onClick={() => setVerHistorial(p)} title="Ver historial">{p.nombre}</button></td>
                    <td>{p.categoria}</td>
                    <td>{soles(p.precioCompra)}</td>
                    <td>{soles(p.precioVenta)}</td>
                    <td>{calcularMargen(p.precioVenta, p.precioCompra)} %</td>
                    <td>
                      <div className="stock-celda">
                        <strong>{p.stock}</strong>
                        <span className={'estado ' + CLASE_ESTADO[estado]}>{estado}</span>
                      </div>
                      <div className="barra" aria-hidden="true"><span className={CLASE_ESTADO[estado]} style={{ width: `${Math.min(100, (p.stock / Math.max(p.stockMin * 2, 1)) * 100)}%` }} /></div>
                    </td>
                    <td>{p.stockMin}</td>
                    <td className="acciones">
                      <button type="button" className="btn btn-ambar btn-chico" onClick={() => setVerHistorial(p)}>Historial</button>
                      <button type="button" className="btn btn-secundario btn-chico" onClick={() => setModalProducto({ abierto: true, editando: p })}>Editar</button>
                      <button type="button" className="btn btn-secundario btn-chico" onClick={() => setPorAjustar(p)}>Ajustar stock</button>
                      <button type="button" className="btn btn-peligro btn-chico" onClick={() => setPorEliminar(p)}>Eliminar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtrados.length === 0 && <p className="vacio">No se encontraron productos.</p>}
        </div>
      </div>

      <div className="tarjeta">
        <h2>Historial de ajustes de inventario</h2>
        {ajustes.length === 0 ? (
          <p className="vacio">Aún no hay ajustes registrados.</p>
        ) : (
          <div className="tabla-scroll">
            <table>
              <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Stock anterior</th><th>Stock nuevo</th><th>Motivo</th></tr></thead>
              <tbody>
                {ajustes.map((x) => (
                  <tr key={x.id}>
                    <td>{fechaHora(x.fecha)}</td><td>{x.producto}</td><td>{x.tipo}</td><td>{x.cantidad}</td>
                    <td>{x.stockAnterior}</td><td>{x.stockNuevo}</td><td>{x.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ModalProducto abierto={modalProducto.abierto} editando={modalProducto.editando} alCerrar={() => setModalProducto({ abierto: false, editando: null })} alGuardar={guardarProducto} />
      <ModalAjuste producto={porAjustar} alCerrar={() => setPorAjustar(null)} alGuardar={guardarAjuste} />
      <HistorialProducto producto={verHistorial} alCerrar={() => setVerHistorial(null)} />

      <Modal titulo="Eliminar producto" abierto={Boolean(porEliminar)} alCerrar={() => setPorEliminar(null)}>
        <p>¿Seguro que deseas eliminar <strong>{porEliminar?.nombre}</strong>? Esta acción no se puede deshacer (su historial se conserva).</p>
        <div className="botones-modal">
          <button type="button" className="btn btn-secundario" onClick={() => setPorEliminar(null)}>Cancelar</button>
          <button type="button" className="btn btn-peligro" onClick={eliminar}>Sí, eliminar</button>
        </div>
      </Modal>
    </section>
  );
}
