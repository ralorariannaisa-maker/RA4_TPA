// Mide el antes y el después de las optimizaciones del RA4 (node scripts/benchmark.js [usuarios] [ventas]).
// "Antes" = cómo lo hacía el RA3 (leer toda la tabla y filtrar en JavaScript); "Después" = como lo hace ahora.
import { DatabaseSync } from 'node:sqlite';
import { gzipSync } from 'node:zlib';
import { abrirBase } from '../server/db.js';

const N_USUARIOS = Number(process.argv[2]) || 20000;
const N_VENTAS = Number(process.argv[3]) || 20000;
const REPETIR = 5;

const db = abrirBase(':memory:');
const bd = db.bd;
bd.exec('BEGIN');
for (let i = 1; i <= N_USUARIOS; i++) db.guardar('usuarios', { id: i, nombres: 'Usuario ' + i, correo: `u${i}@x.pe`, usuario: 'user' + i, contrasena: 'a:b' });
for (let i = 1; i <= N_VENTAS; i++) {
  db.guardar('ventas', {
    id: i, numero: 'B001-' + i, fecha: new Date(2026, 0, 1 + (i % 300)).toISOString(), metodo: 'Efectivo', total: 20,
    items: [{ id: 1 + (i % 7), nombre: 'Producto', precio: 5, precioCompra: 3, cantidad: 1 + (i % 4) }, { id: 1 + ((i + 3) % 7), nombre: 'Otro', precio: 2, precioCompra: 1, cantidad: 2 }],
  });
}
bd.exec('COMMIT');

/** Mediana de varias repeticiones, en milisegundos. */
function medir(fn) {
  const t = [];
  for (let i = 0; i < REPETIR; i++) { const a = performance.now(); fn(); t.push(performance.now() - a); }
  return t.sort((x, y) => x - y)[Math.floor(REPETIR / 2)];
}
const filas = [];
const comparar = (nombre, antes, despues) => {
  const a = medir(antes), d = medir(despues);
  filas.push([nombre, a.toFixed(2) + ' ms', d.toFixed(2) + ' ms', (a / d).toFixed(1) + '×']);
};

const objetivo = 'user' + N_USUARIOS; // el peor caso: el último usuario
comparar(`Buscar usuario al iniciar sesión (${N_USUARIOS} usuarios)`,
  () => db.listar('usuarios').find((u) => u.usuario === objetivo),
  () => db.buscarUsuario(objetivo));

comparar(`Unidades vendidas por producto (${N_VENTAS} ventas)`,
  () => { const v = {}; db.listar('ventas').forEach((x) => x.items.forEach((i) => { v[i.id] = (v[i.id] || 0) + i.cantidad; })); return v; },
  () => db.unidadesVendidas());

// Memoria que reserva cada petición de "unidades vendidas" (requiere ejecutar con --expose-gc)
const unidadesAntes = () => { const v = {}; db.listar('ventas').forEach((x) => x.items.forEach((i) => { v[i.id] = (v[i.id] || 0) + i.cantidad; })); return v; };
const memoria = (fn) => { global.gc?.(); const a = process.memoryUsage().heapUsed; fn(); return (process.memoryUsage().heapUsed - a) / 1048576; };

const SQL = 'SELECT data FROM usuarios WHERE id=?';
comparar('1000 lecturas por id: preparar la sentencia cada vez vs. reutilizarla',
  () => { for (let i = 1; i <= 1000; i++) bd.prepare(SQL).get(i); },
  () => { for (let i = 1; i <= 1000; i++) db.buscar('usuarios', i); });

console.log(`\nBase de prueba: ${N_USUARIOS} usuarios y ${N_VENTAS} ventas (mediana de ${REPETIR} ejecuciones)\n`);
console.log('| Operación | Antes (RA3) | Después (RA4) | Mejora |\n|---|---|---|---|');
filas.forEach((f) => console.log('| ' + f.join(' | ') + ' |'));

const json = JSON.stringify(db.listar('ventas').slice(0, 2000));
const gz = gzipSync(json);
if (global.gc) {
  console.log(`Memoria reservada por "unidades vendidas": ${memoria(unidadesAntes).toFixed(1)} MB antes → ${memoria(() => db.unidadesVendidas()).toFixed(1)} MB después (el tiempo es similar; el beneficio es no cargar todas las ventas en memoria)`);
}
console.log(`\nTamaño de la respuesta GET /api/ventas (2000 ventas): ${(json.length / 1024).toFixed(0)} KB sin comprimir → ${(gz.length / 1024).toFixed(0)} KB con gzip (${(100 - (gz.length / json.length) * 100).toFixed(0)} % menos)`);
db.cerrar();
