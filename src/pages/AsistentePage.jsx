// Asistente de IA: recomendaciones de reposición (GET) y chat con el asistente (POST)
import { useEffect, useState } from 'react';
import { useToast } from '../components/Toast.jsx';
import { api } from '../utils/storage.js';

export default function AsistentePage() {
  const { mostrar } = useToast();
  const [recs, setRecs] = useState([]);
  const [pregunta, setPregunta] = useState('');
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    api('/ia/recomendaciones').then(setRecs).catch((e) => mostrar(e.message, 'error'));
  }, [mostrar]);

  const enviar = async (e) => {
    e.preventDefault();
    if (!pregunta.trim()) { mostrar('Escribe una pregunta', 'error'); return; }
    setCargando(true);
    try {
      const r = await api('/ia/chat', 'POST', { pregunta });
      setMensajes([...mensajes, { pregunta, ...r }]);
      if (r.aviso) mostrar(r.aviso, 'error');
      setPregunta('');
    } catch (err) {
      mostrar(err.message, 'error');
    } finally {
      setCargando(false);
    }
  };

  return (
    <section>
      <h1>Asistente IA</h1>
      <p className="descripcion">Recomendaciones de reposición según el stock y las ventas, y un chat sobre tu inventario.</p>

      <div className="tarjeta">
        <h2>Recomendaciones de reposición</h2>
        <div className="tabla-scroll">
          <table>
            <thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th><th>Unidades vendidas</th><th>Sugerencia</th></tr></thead>
            <tbody>
              {recs.map((r) => (
                <tr key={r.id} className={r.reponer ? 'fila-baja' : ''}>
                  <td>{r.nombre}</td><td>{r.stock}</td><td>{r.stockMin}</td><td>{r.rotacion}</td>
                  <td>{r.reponer ? <span className="etiqueta">Comprar {r.cantidadSugerida} u.</span> : 'Stock suficiente'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="tarjeta">
        <h2>Pregúntale al asistente</h2>
        {mensajes.map((m, i) => (
          <div key={i}>
            <p><strong>Tú:</strong> {m.pregunta}</p>
            <p><strong>Asistente ({m.origen === 'openai' ? 'OpenAI' : 'local'}):</strong> {m.respuesta}</p>
          </div>
        ))}
        <form onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="pregunta">Tu pregunta</label>
            <input id="pregunta" value={pregunta} onChange={(e) => setPregunta(e.target.value)}
              placeholder="Ej.: ¿Qué debo reponer? ¿Qué se vende más?" />
          </div>
          <button type="submit" className="btn" disabled={cargando}>{cargando ? 'Consultando...' : 'Preguntar'}</button>
        </form>
      </div>
    </section>
  );
}
