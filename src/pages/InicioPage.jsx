// Vista principal: saludo, 4 tarjetas de resumen y últimas 5 ventas
import { useOutletContext } from 'react-router-dom';
import { obtener } from '../utils/storage.js';
import { tieneStockBajo, redondear } from '../utils/calculos.js';
import { soles, fechaHora } from '../utils/formato.js';

export default function InicioPage() {
  const { usuario } = useOutletContext();
  const productos = obtener('productos');
  const ventas = obtener('ventas'); // la más reciente primero

  // Ventas realizadas hoy
  const hoy = new Date().toDateString();
  const ventasHoy = ventas.filter((v) => new Date(v.fecha).toDateString() === hoy);

  const totalHoy = redondear(ventasHoy.reduce((a, v) => a + v.total, 0));
  const gananciaHoy = redondear(ventasHoy.reduce((a, v) => a + v.ganancia, 0));
  const stockBajo = productos.filter((p) => tieneStockBajo(p.stock, p.stockMin)).length;

  const tarjetas = [
    { titulo: 'Ventas del día', valor: soles(totalHoy) },
    { titulo: 'Número de ventas', valor: ventasHoy.length },
    { titulo: 'Productos con stock bajo', valor: stockBajo, alerta: stockBajo > 0 },
    { titulo: 'Ganancia estimada del día', valor: soles(gananciaHoy) },
  ];

  return (
    <section>
      <h1>Hola, {usuario.nombres}</h1>
      <p className="descripcion">Resumen de tu bodega el día de hoy.</p>

      <div className="rejilla-tarjetas">
        {tarjetas.map((t) => (
          <div key={t.titulo} className={'tarjeta resumen' + (t.alerta ? ' resumen-alerta' : '')}>
            <span className="resumen-titulo">{t.titulo}</span>
            <strong className="resumen-valor">{t.valor}</strong>
          </div>
        ))}
      </div>

      <div className="tarjeta">
        <h2>Últimas 5 ventas</h2>
        {ventas.length === 0 ? (
          <p className="vacio">Aún no hay ventas registradas.</p>
        ) : (
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr><th>Boleta</th><th>Fecha</th><th>Total</th><th>Método de pago</th></tr>
              </thead>
              <tbody>
                {ventas.slice(0, 5).map((v) => (
                  <tr key={v.id}>
                    <td>{v.numero || 'Sin boleta'}</td>
                    <td>{fechaHora(v.fecha)}</td>
                    <td>{soles(v.total)}</td>
                    <td>{v.metodo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
