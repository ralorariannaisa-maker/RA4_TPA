// Formulario de pago de una venta: efectivo, Yape/Plin y tarjeta (se pueden combinar).
import FormField from './FormField.jsx';
import { BILLETERAS, MARCAS_TARJETA, TIPOS_TARJETA } from '../../shared/pagos.js';
import { aNumero } from '../utils/validators.js';
import { soles } from '../utils/formato.js';

/**
 * @param {{pago:object, alCambiar:(campo:string, valor:string)=>void, alTocar:(campo:string)=>()=>void,
 *          errores:object, errorPago:string, pagado:number, vuelto:number}} props
 *   errores: mensajes ya filtrados (solo los campos tocados) de efectivo, digital y tarjeta
 */
export default function PanelPago({ pago, alCambiar, alTocar, errores, errorPago, pagado, vuelto }) {
  const cambiar = (e) => alCambiar(e.target.name, e.target.value);
  const hayDigital = aNumero(pago.digital) > 0;
  const hayTarjeta = aNumero(pago.tarjeta) > 0;
  return (
    <>
      <fieldset className="pago">
        <legend>Pago (puedes combinar métodos)</legend>
        <FormField id="efectivo" label="Efectivo (S/)" inputMode="decimal" value={pago.efectivo}
          onChange={cambiar} onBlur={alTocar('efectivo')} error={errores.efectivo} />

        <div className="fila-dos">
          <FormField id="digital" label="Yape o Plin (S/)" inputMode="decimal" value={pago.digital}
            onChange={cambiar} onBlur={alTocar('digital')} error={errores.digital} />
          {hayDigital && (
            <FormField id="billetera" label="¿Con cuál?" opciones={BILLETERAS} value={pago.billetera}
              onChange={cambiar} onBlur={alTocar('billetera')} error={errores.billetera} />
          )}
        </div>

        <FormField id="tarjeta" label="Tarjeta (S/)" inputMode="decimal" value={pago.tarjeta}
          onChange={cambiar} onBlur={alTocar('tarjeta')} error={errores.tarjeta} />
        {hayTarjeta && (
          <div className="fila-dos">
            <FormField id="marca" label="Marca" opciones={MARCAS_TARJETA} value={pago.marca}
              onChange={cambiar} onBlur={alTocar('marca')} error={errores.marca} />
            <FormField id="tipo" label="Tipo" opciones={TIPOS_TARJETA} value={pago.tipo}
              onChange={cambiar} onBlur={alTocar('tipo')} error={errores.tipo} />
          </div>
        )}
        {errorPago && <small className="error" role="alert">{errorPago}</small>}
      </fieldset>
      <p className="vuelto">Pagado: <strong>{soles(pagado)}</strong> · Vuelto: <strong>{soles(vuelto)}</strong></p>
    </>
  );
}
