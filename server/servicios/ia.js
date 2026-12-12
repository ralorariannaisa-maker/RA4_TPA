// Inteligencia artificial: recomendaciones de reposición (reglas) y asistente (OpenAI opcional + reglas locales).

/**
 * Sugiere qué reponer según el stock y las unidades vendidas.
 * Si stock <= mínimo: sugerido = (mínimo x 2 - stock) + rotación / 2 (redondeado hacia arriba).
 * @param {object[]} productos
 * @param {Record<string, number>} vendidas unidades vendidas por id de producto
 */
export function recomendar(productos, vendidas = {}) {
  return productos
    .map((p) => {
      const rotacion = vendidas[p.id] || 0;
      const falta = p.stock <= p.stockMin;
      const sugerido = falta ? Math.max(p.stockMin * 2 - p.stock, 1) + Math.ceil(rotacion / 2) : 0;
      return { id: p.id, nombre: p.nombre, stock: p.stock, stockMin: p.stockMin, rotacion, reponer: falta, cantidadSugerida: sugerido };
    })
    .sort((a, b) => Number(b.reponer) - Number(a.reponer) || b.rotacion - a.rotacion);
}

/** Asistente local (reglas) que se usa cuando no hay clave de OpenAI o falla la conexión. */
export function responderLocal(pregunta, productos, vendidas) {
  const q = pregunta.toLowerCase();
  const rec = recomendar(productos, vendidas);
  if (/(repon|comprar|falta|bajo)/.test(q)) {
    const l = rec.filter((r) => r.reponer);
    return l.length ? 'Conviene reponer: ' + l.map((r) => `${r.nombre} (${r.cantidadSugerida} u.)`).join(', ') + '.' : 'Ningún producto tiene stock bajo.';
  }
  if (/(vend|rota|popular|mas vendido|más vendido)/.test(q)) {
    const t = rec.filter((r) => r.rotacion > 0).sort((a, b) => b.rotacion - a.rotacion).slice(0, 3);
    return t.length ? 'Lo más vendido: ' + t.map((r) => `${r.nombre} (${r.rotacion} u.)`).join(', ') + '.' : 'Aún no hay ventas registradas.';
  }
  const p = productos.find((x) => q.includes(x.nombre.toLowerCase().split(' ')[0]));
  if (p) return `${p.nombre}: stock ${p.stock}, mínimo ${p.stockMin}, precio de venta S/ ${p.precioVenta.toFixed(2)}.`;
  return 'Puedo decirte qué productos reponer, cuáles se venden más o el stock de un producto.';
}

/**
 * Responde con OpenAI si hay OPENAI_API_KEY; si falla o tarda más de 10 s, avisa y responde con reglas locales.
 * @returns {Promise<{respuesta:string, origen:'openai'|'local', aviso?:string}>}
 */
export async function responderIA(pregunta, productos, vendidas) {
  const clave = process.env.OPENAI_API_KEY;
  if (!clave) return { respuesta: responderLocal(pregunta, productos, vendidas), origen: 'local' };
  try {
    const contexto = JSON.stringify(recomendar(productos, vendidas));
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clave}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'Eres el asistente de una bodega peruana. Responde en español, breve, usando solo estos datos de inventario: ' + contexto },
          { role: 'user', content: pregunta },
        ],
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error('OpenAI respondió ' + r.status);
    const j = await r.json();
    return { respuesta: j.choices[0].message.content, origen: 'openai' };
  } catch (e) {
    return { respuesta: responderLocal(pregunta, productos, vendidas), origen: 'local', aviso: 'No se pudo usar OpenAI (' + e.message + '). Respuesta generada localmente.' };
  }
}
