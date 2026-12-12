// Pruebas unitarias de las fórmulas y de las reglas de pago (lógica compartida cliente/servidor).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularTotales, calcularIgv, calcularMargen, calcularTotalCompra, redondear, calcularPagado } from '../shared/calculos.js';
import { describirMetodo, validarPago } from '../shared/pagos.js';

test('redondear: 2 decimales y 0 si no es número', () => {
  assert.equal(redondear(1.005), 1.01);
  assert.equal(redondear('abc'), 0);
});
test('calcularTotales: subtotal, descuento, IGV incluido y ganancia', () => {
  const t = calcularTotales([{ precio: 10, precioCompra: 6, cantidad: 2 }], 10);
  assert.deepEqual([t.subtotal, t.descuento, t.total], [20, 2, 18]);
  assert.deepEqual([t.base, t.igv], [15.25, 2.75]);
  assert.equal(t.ganancia, 6); // (10-6)*2 = 8, menos el descuento 2
});
test('calcularIgv: base + IGV = total', () => {
  const { base, igv } = calcularIgv(118);
  assert.deepEqual([base, igv], [100, 18]);
});
test('calcularMargen: divide entre cero devuelve 0', () => {
  assert.equal(calcularMargen(5, 0), 0);
  assert.equal(calcularMargen(5.5, 4.4), 25);
});
test('calcularTotalCompra: suma varias líneas', () => {
  assert.equal(calcularTotalCompra([{ cantidad: 10, precioCompra: 4.3 }, { cantidad: 5, precioCompra: 8.5 }]), 85.5);
});
test('calcularPagado: efectivo + digital + tarjeta', () => {
  assert.equal(calcularPagado(10, 5.5, 1.25), 16.75);
});
test('describirMetodo: combina los métodos usados', () => {
  assert.equal(describirMetodo({ pagoEfectivo: 5 }), 'Efectivo');
  assert.equal(describirMetodo({ pagoDigital: 5, billetera: 'Plin' }), 'Plin');
  assert.equal(describirMetodo({ pagoEfectivo: 1, pagoTarjeta: 5, tarjetaMarca: 'Visa', tarjetaTipo: 'Débito' }), 'Efectivo + Tarjeta Visa Débito');
});
test('validarPago: reglas de Yape/Plin y tarjeta', () => {
  assert.match(validarPago(10, { pagoDigital: 10 }), /Yape o Plin/);
  assert.match(validarPago(10, { pagoTarjeta: 10 }), /marca/);
  assert.match(validarPago(10, { pagoTarjeta: 10, tarjetaMarca: 'Visa' }), /crédito o de débito/);
  assert.match(validarPago(10, { pagoDigital: 12, billetera: 'Yape' }), /superar el total/);
  assert.match(validarPago(10, { pagoEfectivo: 5 }), /menor que el total/);
  assert.equal(validarPago(10, { pagoEfectivo: 20 }), '');
  assert.equal(validarPago(10, { pagoTarjeta: 10, tarjetaMarca: 'Visa', tarjetaTipo: 'Crédito' }), '');
});
