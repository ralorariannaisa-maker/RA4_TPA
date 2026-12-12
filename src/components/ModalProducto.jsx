// Ventana para crear o editar un producto. Al editar, el precio de compra y el stock aparecen bloqueados:
// solo cambian con una compra, una venta o un ajuste de stock.
import { useEffect } from 'react';
import FormField from './FormField.jsx';
import Modal from './Modal.jsx';
import { useFormulario } from '../utils/useFormulario.js';
import { obligatorio, decimalNoNegativo, enteroNoNegativo, aNumero } from '../utils/validators.js';
import { CATEGORIAS } from '../../shared/catalogos.js';

const vacio = { nombre: '', categoria: '', precioCompra: '', precioVenta: '', stock: '', stockMin: '' };

// Devuelve solo los campos con error
function validar(v) {
  const reglas = {
    nombre: obligatorio(v.nombre), categoria: obligatorio(v.categoria),
    precioCompra: decimalNoNegativo(v.precioCompra), precioVenta: decimalNoNegativo(v.precioVenta),
    stock: enteroNoNegativo(v.stock), stockMin: enteroNoNegativo(v.stockMin),
  };
  return Object.fromEntries(Object.entries(reglas).filter(([, e]) => e));
}

/**
 * @param {{abierto:boolean, editando:object|null, alCerrar:Function, alGuardar:(datos:object)=>void}} props
 */
export default function ModalProducto({ abierto, editando, alCerrar, alGuardar }) {
  const f = useFormulario(vacio, validar);
  const { reiniciar } = f;

  // Cada vez que se abre, el formulario parte vacío (nuevo) o con los datos del producto (editar)
  useEffect(() => {
    if (!abierto) return;
    reiniciar(editando
      ? { nombre: editando.nombre, categoria: editando.categoria, precioCompra: String(editando.precioCompra), precioVenta: String(editando.precioVenta), stock: String(editando.stock), stockMin: String(editando.stockMin) }
      : vacio);
  }, [abierto, editando]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = (v) => alGuardar({
    nombre: v.nombre.trim(), categoria: v.categoria, precioCompra: aNumero(v.precioCompra),
    precioVenta: aNumero(v.precioVenta), stock: Number(v.stock), stockMin: Number(v.stockMin),
  });

  return (
    <Modal titulo={editando ? 'Editar producto' : 'Nuevo producto'} abierto={abierto} alCerrar={alCerrar}>
      <form onSubmit={f.enviar(enviar)} noValidate>
        <FormField id="nombre" label="Nombre" value={f.valores.nombre} onChange={f.cambiar} onBlur={f.salir} error={f.errores.nombre} autoFocus />
        <FormField id="categoria" label="Categoría" opciones={CATEGORIAS} value={f.valores.categoria} onChange={f.cambiar} onBlur={f.salir} error={f.errores.categoria} />
        <div className="fila-dos">
          <FormField id="precioCompra" label="Precio de compra (S/)" inputMode="decimal" value={f.valores.precioCompra}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.precioCompra} disabled={Boolean(editando)}
            ayuda={editando ? 'Cambia con una nueva compra' : undefined} />
          <FormField id="precioVenta" label="Precio de venta (S/)" inputMode="decimal" value={f.valores.precioVenta}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.precioVenta} />
        </div>
        <div className="fila-dos">
          <FormField id="stock" label={editando ? 'Stock actual' : 'Stock inicial'} inputMode="numeric" value={f.valores.stock}
            onChange={f.cambiar} onBlur={f.salir} error={f.errores.stock} disabled={Boolean(editando)}
            ayuda={editando ? 'Usa "Ajustar stock" para cambiarlo' : undefined} />
          <FormField id="stockMin" label="Stock mínimo" inputMode="numeric" value={f.valores.stockMin} onChange={f.cambiar} onBlur={f.salir} error={f.errores.stockMin} />
        </div>
        <div className="botones-modal">
          <button type="button" className="btn btn-secundario" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="btn">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}
