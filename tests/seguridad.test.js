// Pruebas de seguridad: tokens firmados, contraseñas con hash y entrega segura de archivos estáticos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crearToken, verificarToken, hashear, coincide } from '../server/auth.js';
import { crearServidor } from '../server/server.js';

test('token: válido, manipulado, firmado con otra clave y vencido', () => {
  const t = crearToken('admin', 'clave', 8);
  assert.equal(verificarToken(t, 'clave'), 'admin');
  assert.equal(verificarToken(t, 'otra-clave'), null);
  const [cuerpo, firma] = t.split('.');
  const falso = Buffer.from(JSON.stringify({ u: 'root', exp: Date.now() + 1e9 })).toString('base64url');
  assert.equal(verificarToken(falso + '.' + firma, 'clave'), null);
  assert.equal(verificarToken(crearToken('admin', 'clave', -1), 'clave'), null);
  assert.equal(verificarToken('', 'clave'), null);
  assert.ok(cuerpo);
});

test('contraseña: el hash no contiene el texto y dos hashes de la misma clave difieren', () => {
  const h1 = hashear('Admin123'), h2 = hashear('Admin123');
  assert.ok(!h1.includes('Admin123'));
  assert.notEqual(h1, h2);
  assert.ok(coincide('Admin123', h1));
  assert.ok(!coincide('admin123', h1));
});

test('estáticos: sirve la web, usa gzip y no permite salir de la carpeta', async () => {
  const web = mkdtempSync(join(tmpdir(), 'web-'));
  mkdirSync(join(web, 'assets'));
  writeFileSync(join(web, 'index.html'), '<h1>Bodeguita</h1>');
  writeFileSync(join(web, 'assets', 'app.js'), 'console.log(1);'.repeat(200));
  const s = crearServidor(':memory:', { carpetaWeb: web });
  await new Promise((r) => s.listen(0, r));
  const base = `http://localhost:${s.address().port}`;
  const inicio = await fetch(base + '/');
  assert.equal(inicio.status, 200);
  assert.match(await inicio.text(), /Bodeguita/);
  const js = await fetch(base + '/assets/app.js', { headers: { 'Accept-Encoding': 'gzip' } });
  assert.equal(js.headers.get('content-encoding'), 'gzip');
  assert.match(js.headers.get('cache-control'), /immutable/);
  assert.equal((await fetch(base + '/%2e%2e/%2e%2e/etc/passwd')).status, 404);
  assert.equal((await fetch(base + '/no-existe.js')).status, 404);
  s.close();
});

test('registro desactivado: responde 403 cuando PERMITIR_REGISTRO es false', async () => {
  const s = crearServidor(':memory:', { permitirRegistro: false });
  await new Promise((r) => s.listen(0, r));
  const r = await fetch(`http://localhost:${s.address().port}/api/auth/registro`, { method: 'POST', body: JSON.stringify({ nombres: 'A', correo: 'a@a.pe', usuario: 'a', contrasena: '12345678' }) });
  assert.equal(r.status, 403);
  s.close();
});
