// Pruebas de la lógica del cliente (validaciones y compras con varios productos); no necesitan navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarCompraForm, normalizarCompra, estadoCompra } from '../src/utils/compras.js';
import { cantidadVenta, decimalNoNegativo, fechaVencimiento, montoOpcional } from '../src/utils/validators.js';
import { pagoNumerico } from '../src/utils/pago.js';

const manana = new Date(Date.now() + 86400000).toLocaleDateString('en-CA');
const lejos = new Date(Date.now() + 200 * 86400000).toLocaleDateString('en-CA');
const linea = { productoId: '1', cantidad: '5', precioCompra: '4.2', precioVenta: '5.5', vencimiento: manana };

test('validarCompraForm: compra correcta con dos productos no tiene errores', () => {
  const r = validarCompraForm({ proveedor: 'Distribuidora Norte', ruc: '20123456789', lineas: [linea, { ...linea, productoId: '2' }] });
  assert.equal(r.hayErrores, false);
});
test('validarCompraForm: proveedor vacío, RUC corto, producto repetido y campos vacíos', () => {
  const r = validarCompraForm({ proveedor: '', ruc: '123', lineas: [linea, { ...linea }, { ...linea, productoId: '3', cantidad: '' }] });
  assert.equal(r.hayErrores, true);
  assert.match(r.proveedor, /obligatorio/);
  assert.match(r.ruc, /11 dígitos/);
  assert.equal(r.lineas[1].productoId, 'Producto repetido');
  assert.match(r.lineas[2].cantidad, /obligatorio/);
});
test('compras antiguas (RA3) se muestran como una compra de un producto', () => {
  const c = normalizarCompra({ id: 1, producto: 'Arroz', productoId: 1, cantidad: 3, precioCompra: 4, precioVenta: 5, total: 12, vencimiento: lejos });
  assert.equal(c.items.length, 1);
  assert.equal(c.numero, 'Sin boleta');
  assert.equal(estadoCompra(c), 'Vigente');
  assert.equal(estadoCompra({ items: [{ vencimiento: manana }] }), 'Por vencer');
});
test('estadoCompra: toma el peor estado entre los productos', () => {
  const c = { items: [{ vencimiento: manana }, { vencimiento: '2020-01-01' }] };
  assert.equal(estadoCompra(c), 'Vencido');
});
test('validators: stock, decimales, fecha y montos opcionales', () => {
  assert.match(cantidadVenta(5, 3), /Stock insuficiente/);
  assert.equal(decimalNoNegativo('4,5'), '');
  assert.equal(decimalNoNegativo('-1'), 'Formato incorrecto');
  assert.match(fechaVencimiento('2020-01-01'), /anterior a hoy/);
  assert.equal(montoOpcional(''), '');
});
test('pagoNumerico: convierte el texto del formulario y tolera coma decimal', () => {
  const p = pagoNumerico({ efectivo: '5,5', digital: '', billetera: '', tarjeta: 'abc', marca: '', tipo: '' });
  assert.equal(p.pagoEfectivo, 5.5);
  assert.equal(p.pagoTarjeta, 0);
});
