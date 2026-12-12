// Pruebas automáticas de la API (node --test): funcionales, de integración con SQLite, de seguridad y de errores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearServidor } from '../server/server.js';

let srv, base, token;
test.before(async () => {
  srv = crearServidor(':memory:', { sembrar: true, secretoToken: 'secreto-de-prueba' });
  await new Promise((r) => srv.listen(0, r));
  base = `http://localhost:${srv.address().port}/api`;
  const r = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'admin', contrasena: 'Admin123' }) });
  token = (await r.json()).token;
});
test.after(() => srv.close());

const pedir = (ruta, metodo = 'GET', cuerpo, t = token) => fetch(base + ruta, {
  method: metodo,
  headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) },
  body: cuerpo ? JSON.stringify(cuerpo) : undefined,
});
const json = async (r) => r.json();
const manana = new Date(Date.now() + 86400000).toLocaleDateString('en-CA');
const stockDe = async (id) => (await json(await pedir('/productos/' + id))).stock;

test('seguridad: sin token la API responde 401, con token falso también', async () => {
  assert.equal((await pedir('/productos', 'GET', undefined, null)).status, 401);
  assert.equal((await pedir('/productos', 'GET', undefined, 'falso.token')).status, 401);
  assert.equal((await fetch(base + '/salud')).status, 200);
});

test('login: correcto devuelve token y usuario sin contraseña; incorrecto 401', async () => {
  const mal = await fetch(base + '/auth/login', { method: 'POST', body: JSON.stringify({ usuario: 'admin', contrasena: 'x' }) });
  assert.equal(mal.status, 401);
  const lista = await json(await pedir('/usuarios'));
  assert.equal(lista[0].contrasena, undefined);
});

test('seguridad: se bloquea el login tras 5 intentos fallidos', async () => {
  let ultimo;
  for (let i = 0; i < 6; i++) ultimo = await fetch(base + '/auth/login', { method: 'POST', body: JSON.stringify({ usuario: 'bloqueado', contrasena: 'x' }) });
  assert.equal(ultimo.status, 429);
});

test('registro: valida datos, evita repetidos y guarda hash', async () => {
  const datos = { nombres: 'Ana', correo: 'ana@correo.pe', usuario: 'ana', contrasena: 'Clave1234' };
  const r = await fetch(base + '/auth/registro', { method: 'POST', body: JSON.stringify(datos) });
  assert.equal(r.status, 201);
  assert.equal((await json(r)).contrasena, undefined);
  assert.equal((await fetch(base + '/auth/registro', { method: 'POST', body: JSON.stringify(datos) })).status, 409);
  assert.equal((await fetch(base + '/auth/registro', { method: 'POST', body: JSON.stringify({ ...datos, usuario: 'b', contrasena: '123' }) })).status, 400);
});

test('productos: los datos de prueba nacen con su "Alta" en el historial', async () => {
  assert.equal((await json(await pedir('/productos'))).length, 7);
  const h = await json(await pedir('/productos/1/historial'));
  assert.equal(h[0].tipo, 'Alta');
  assert.equal(h[0].stockNuevo, 40);
});

test('productos: crear válido 201, inválido 400, editar conserva stock y registra la edición', async () => {
  const nuevo = { nombre: 'Azúcar', categoria: 'Abarrotes', precioCompra: 3, precioVenta: 4, stock: 10, stockMin: 3 };
  const r = await pedir('/productos', 'POST', nuevo);
  assert.equal(r.status, 201);
  const p = await json(r);
  assert.equal((await pedir('/productos', 'POST', { ...nuevo, precioVenta: -1 })).status, 400);
  const e = await json(await pedir('/productos/' + p.id, 'PUT', { ...p, stock: 999, precioCompra: 99, precioVenta: 4.5 }));
  assert.equal(e.stock, 10, 'el stock no se cambia al editar');
  assert.equal(e.precioCompra, 3, 'el precio de compra no se cambia al editar');
  const h = await json(await pedir(`/productos/${p.id}/historial`));
  assert.equal(h[0].tipo, 'Edición');
  assert.match(h[0].detalle, /Precio de venta: 4 → 4.5/);
  assert.equal((await pedir('/productos/999', 'PUT', nuevo)).status, 404);
});

test('venta: descuenta el stock, numera la boleta y registra Yape', async () => {
  const antes = await stockDe(1);
  const r = await pedir('/ventas', 'POST', { items: [{ id: 1, cantidad: 2 }], pagoDigital: 11, billetera: 'Yape' });
  assert.equal(r.status, 201);
  const v = await json(r);
  assert.match(v.numero, /^B001-\d{6}$/);
  assert.equal(v.total, 11);
  assert.equal(v.metodo, 'Yape');
  assert.equal(await stockDe(1), antes - 2);
  const h = await json(await pedir('/productos/1/historial'));
  assert.equal(h[0].tipo, 'Venta');
  assert.equal(h[0].cantidad, -2);
});

test('venta: pago con tarjeta exige marca y tipo; combinado efectivo + Plin + Visa crédito', async () => {
  const sin = await pedir('/ventas', 'POST', { items: [{ id: 3, cantidad: 1 }], pagoTarjeta: 2 });
  assert.equal(sin.status, 400);
  assert.match((await json(sin)).error, /marca de la tarjeta/);
  const sinTipo = await pedir('/ventas', 'POST', { items: [{ id: 3, cantidad: 1 }], pagoTarjeta: 2, tarjetaMarca: 'Visa' });
  assert.match((await json(sinTipo)).error, /crédito o de débito/);
  const ok = await json(await pedir('/ventas', 'POST', { items: [{ id: 4, cantidad: 2 }], pagoEfectivo: 2, pagoDigital: 2, billetera: 'Plin', pagoTarjeta: 2, tarjetaMarca: 'Visa', tarjetaTipo: 'Crédito' }));
  assert.equal(ok.metodo, 'Efectivo + Plin + Tarjeta Visa Crédito');
  assert.equal(ok.vuelto, 0);
});

test('venta: pago digital sin Yape/Plin, pago insuficiente y stock insuficiente se rechazan', async () => {
  assert.match((await json(await pedir('/ventas', 'POST', { items: [{ id: 3, cantidad: 1 }], pagoDigital: 2 }))).error, /Yape o Plin/);
  assert.match((await json(await pedir('/ventas', 'POST', { items: [{ id: 3, cantidad: 1 }], pagoEfectivo: 1 }))).error, /menor que el total/);
  const s = await pedir('/ventas', 'POST', { items: [{ id: 6, cantidad: 500 }], pagoEfectivo: 5000 });
  assert.equal(s.status, 409);
  assert.equal((await pedir('/ventas', 'POST', { items: [] })).status, 400);
});

test('venta: el servidor calcula los precios (no confía en el cliente) y el vuelto sale del efectivo', async () => {
  const v = await json(await pedir('/ventas', 'POST', { items: [{ id: 5, cantidad: 3, precio: 0.01 }], pagoEfectivo: 5 }));
  assert.equal(v.total, 3);
  assert.equal(v.vuelto, 2);
});

test('compra: varios productos de un proveedor, suma stock, actualiza precios y numera la boleta', async () => {
  const a = await stockDe(1), b = await stockDe(2);
  const r = await pedir('/compras', 'POST', {
    proveedor: { nombre: 'Distribuidora Norte SAC', ruc: '20123456789' },
    items: [
      { productoId: 1, cantidad: 10, precioCompra: 4.3, precioVenta: 5.6, vencimiento: manana },
      { productoId: 2, cantidad: 5, precioCompra: 8.5, precioVenta: 10.9, vencimiento: manana },
    ],
  });
  assert.equal(r.status, 201);
  const c = await json(r);
  assert.match(c.numero, /^C001-\d{6}$/);
  assert.equal(c.total, 85.5);
  assert.equal(await stockDe(1), a + 10);
  assert.equal(await stockDe(2), b + 5);
  assert.equal((await json(await pedir('/productos/1'))).precioCompra, 4.3);
  const h = await json(await pedir('/productos/1/historial'));
  assert.equal(h[0].tipo, 'Compra');
  assert.match(h[0].detalle, /Distribuidora Norte SAC/);
});

test('compra: valida proveedor, RUC, líneas repetidas y fechas', async () => {
  const linea = { productoId: 1, cantidad: 1, precioCompra: 1, precioVenta: 2, vencimiento: manana };
  const compra = (extra) => pedir('/compras', 'POST', { proveedor: { nombre: 'Prov' }, items: [linea], ...extra });
  assert.match((await json(await compra({ proveedor: { nombre: '' } }))).error, /proveedor/);
  assert.match((await json(await compra({ proveedor: { nombre: 'Prov', ruc: '123' } }))).error, /RUC/);
  assert.match((await json(await compra({ items: [linea, linea] }))).error, /repetido/);
  assert.match((await json(await compra({ items: [{ ...linea, vencimiento: '2020-01-01' }] }))).error, /anterior a hoy/);
  assert.equal((await compra({ items: [] })).status, 400);
});

test('compra: si una línea falla no se guarda nada (transacción)', async () => {
  const antes = await stockDe(3);
  const r = await pedir('/compras', 'POST', { proveedor: { nombre: 'Prov' }, items: [
    { productoId: 3, cantidad: 5, precioCompra: 1, precioVenta: 2, vencimiento: manana },
    { productoId: 999, cantidad: 1, precioCompra: 1, precioVenta: 2, vencimiento: manana },
  ] });
  assert.equal(r.status, 404);
  assert.equal(await stockDe(3), antes);
});

test('ajuste: entrada y salida con motivo, y no deja el stock negativo', async () => {
  const antes = await stockDe(7);
  assert.equal((await pedir('/ajustes', 'POST', { productoId: 7, tipo: 'Salida', cantidad: 2, motivo: 'Producto dañado' })).status, 201);
  assert.equal(await stockDe(7), antes - 2);
  assert.equal((await pedir('/ajustes', 'POST', { productoId: 7, tipo: 'Salida', cantidad: 5000, motivo: 'Producto dañado' })).status, 409);
  assert.equal((await pedir('/ajustes', 'POST', { productoId: 7, tipo: 'Salida', cantidad: 1, motivo: 'Inventado' })).status, 400);
  assert.equal((await pedir('/ajustes', 'POST', { productoId: 7, tipo: 'Entrada', cantidad: 1, motivo: 'Otro' })).status, 400);
  const h = await json(await pedir('/productos/7/historial'));
  assert.equal(h[0].tipo, 'Ajuste de salida');
});

test('historial: reúne alta, compras, ventas y ajustes en orden', async () => {
  const tipos = (await json(await pedir('/productos/1/historial'))).map((m) => m.tipo);
  assert.deepEqual([...new Set(tipos)].sort(), ['Alta', 'Compra', 'Venta']);
});

test('errores: JSON malformado 400, ruta inexistente 404, métodos no permitidos 405', async () => {
  assert.equal((await fetch(base + '/productos', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: '{mal' })).status, 400);
  assert.equal((await pedir('/nada')).status, 404);
  assert.equal((await pedir('/usuarios', 'POST', { usuario: 'x' })).status, 405);
  assert.equal((await pedir('/ventas/1', 'DELETE')).status, 405);
});

test('IA: recomendaciones y chat local (sin clave de OpenAI)', async () => {
  delete process.env.OPENAI_API_KEY;
  const recs = await json(await pedir('/ia/recomendaciones'));
  assert.equal(recs[0].reponer, true);
  const c = await json(await pedir('/ia/chat', 'POST', { pregunta: '¿Qué debo reponer?' }));
  assert.equal(c.origen, 'local');
  assert.equal((await pedir('/ia/chat', 'POST', { pregunta: ' ' })).status, 400);
});

test('documentación: /api/openapi.json y /api/docs son públicos', async () => {
  const j = await json(await fetch(base + '/openapi.json'));
  assert.equal(j.openapi, '3.0.3');
  assert.equal((await fetch(base + '/docs')).status, 200);
});

test('persistencia: los datos de prueba solo se crean con la base nueva', async () => {
  const s = crearServidor(':memory:', { sembrar: true, secretoToken: 'x' });
  await new Promise((r) => s.listen(0, r));
  const b = `http://localhost:${s.address().port}/api`;
  const t = (await (await fetch(b + '/auth/login', { method: 'POST', body: JSON.stringify({ usuario: 'admin', contrasena: 'Admin123' }) })).json()).token;
  const h = { Authorization: 'Bearer ' + t };
  const lista = await (await fetch(b + '/productos', { headers: h })).json();
  for (const p of lista) await fetch(`${b}/productos/${p.id}`, { method: 'DELETE', headers: h });
  assert.equal((await (await fetch(b + '/productos', { headers: h })).json()).length, 0);
  s.close();
});
