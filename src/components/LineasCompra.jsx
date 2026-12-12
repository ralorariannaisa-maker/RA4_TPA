// Editor de las líneas (productos) de una compra: cada línea tiene producto, cantidad, precios y vencimiento.
import FormField from './FormField.jsx';
import { calcularCostoCompra } from '../utils/calculos.js';
import { aNumero } from '../utils/validators.js';
import { soles } from '../utils/formato.js';

/**
 * @param {{lineas:object[], productos:object[], errores:object[], alCambiar:(i:number, parcial:object)=>void,
 *          alQuitar:(i:number)=>void, alTocar:(clave:string)=>()=>void, ver:(clave:string, error:string)=>string}} props
 */
export default function LineasCompra({ lineas, productos, errores, alCambiar, alQuitar, alTocar, ver }) {
  // Al elegir un producto se cargan sus precios actuales para poder editarlos
  const elegir = (i, valor) => {
    const p = productos.find((x) => String(x.id) === valor);
    alCambiar(i, { productoId: valor, precioCompra: p ? String(p.precioCompra) : '', precioVenta: p ? String(p.precioVenta) : '' });
  };
  const cambiar = (i) => (e) => alCambiar(i, { [e.target.name.split('-')[0]]: e.target.value });

  return (
    <div className="lineas-compra">
      {lineas.map((l, i) => {
        const e = errores[i] || {};
        const campo = (nombre) => `${nombre}-${i}`;
        const clave = (nombre) => `${i}.${nombre}`;
        const usados = lineas.filter((_, j) => j !== i).map((x) => x.productoId);
        const opciones = productos.filter((p) => !usados.includes(String(p.id))).map((p) => ({ valor: String(p.id), texto: p.nombre }));
        return (
          <fieldset className="linea-compra" key={l.clave}>
            <legend>Producto {i + 1}</legend>
            <div className="fila-dos">
              <FormField id={campo('productoId')} label="Producto" opciones={opciones} value={l.productoId}
                onChange={(ev) => elegir(i, ev.target.value)} onBlur={alTocar(clave('productoId'))} error={ver(clave('productoId'), e.productoId)} />
              <FormField id={campo('cantidad')} label="Cantidad comprada" inputMode="numeric" value={l.cantidad}
                onChange={cambiar(i)} onBlur={alTocar(clave('cantidad'))} error={ver(clave('cantidad'), e.cantidad)} />
            </div>
            <div className="fila-tres">
              <FormField id={campo('precioCompra')} label="P. compra (S/)" inputMode="decimal" value={l.precioCompra}
                onChange={cambiar(i)} onBlur={alTocar(clave('precioCompra'))} error={ver(clave('precioCompra'), e.precioCompra)} />
              <FormField id={campo('precioVenta')} label="P. venta (S/)" inputMode="decimal" value={l.precioVenta}
                onChange={cambiar(i)} onBlur={alTocar(clave('precioVenta'))} error={ver(clave('precioVenta'), e.precioVenta)} />
              <FormField id={campo('vencimiento')} label="Vencimiento" type="date" value={l.vencimiento}
                onChange={cambiar(i)} onBlur={alTocar(clave('vencimiento'))} error={ver(clave('vencimiento'), e.vencimiento)} />
            </div>
            <div className="linea-pie">
              <span>Importe: <strong>{soles(calcularCostoCompra(aNumero(l.cantidad), aNumero(l.precioCompra)))}</strong></span>
              {lineas.length > 1 && (
                <button type="button" className="btn btn-peligro btn-chico" onClick={() => alQuitar(i)}>Quitar producto</button>
              )}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
