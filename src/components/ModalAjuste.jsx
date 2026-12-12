// Ventana para ajustar el stock de un producto (entrada o salida) con un motivo obligatorio.
import { useEffect } from 'react';
import FormField from './FormField.jsx';
import Modal from './Modal.jsx';
import { useFormulario } from '../utils/useFormulario.js';
import { obligatorio, enteroPositivo, cantidadVenta } from '../utils/validators.js';
import { MOTIVOS } from '../../shared/catalogos.js';

const vacio = { tipo: 'Salida', cantidad: '', motivo: '', detalle: '' };

/**
 * @param {{producto:object|null, alCerrar:Function, alGuardar:(datos:object)=>void}} props producto null = cerrada
 */
export default function ModalAjuste({ producto, alCerrar, alGuardar }) {
  // Una salida no puede superar el stock actual
  const validar = (v) => Object.fromEntries(Object.entries({
    cantidad: v.tipo === 'Salida' && enteroPositivo(v.cantidad) === ''
      ? cantidadVenta(Number(v.cantidad), producto ? producto.stock : 0)
      : enteroPositivo(v.cantidad),
    motivo: obligatorio(v.motivo),
    detalle: v.motivo === 'Otro' ? obligatorio(v.detalle) : '',
  }).filter(([, e]) => e));
  const a = useFormulario(vacio, validar);
  const { reiniciar } = a;

  useEffect(() => { if (producto) reiniciar(vacio); }, [producto]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal titulo="Ajustar stock" abierto={Boolean(producto)} alCerrar={alCerrar}>
      <p><strong>{producto?.nombre}</strong> · stock actual: {producto?.stock}</p>
      <form onSubmit={a.enviar((v) => alGuardar({ tipo: v.tipo, cantidad: Number(v.cantidad), motivo: v.motivo, detalle: v.detalle.trim() }))} noValidate>
        <FormField id="tipo" label="Tipo de ajuste" opciones={['Entrada', 'Salida']} sinVacio
          value={a.valores.tipo} onChange={(e) => a.establecer({ tipo: e.target.value, motivo: '', detalle: '' })} />
        <FormField id="cantidad" label="Cantidad" inputMode="numeric" value={a.valores.cantidad} onChange={a.cambiar} onBlur={a.salir} error={a.errores.cantidad} autoFocus />
        <FormField id="motivo" label="Motivo" opciones={MOTIVOS[a.valores.tipo]} value={a.valores.motivo} onChange={a.cambiar} onBlur={a.salir} error={a.errores.motivo} />
        {a.valores.motivo === 'Otro' && (
          <FormField id="detalle" label="Explica el motivo" value={a.valores.detalle} onChange={a.cambiar} onBlur={a.salir} error={a.errores.detalle} />
        )}
        <div className="botones-modal">
          <button type="button" className="btn btn-secundario" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="btn">Guardar ajuste</button>
        </div>
      </form>
    </Modal>
  );
}
