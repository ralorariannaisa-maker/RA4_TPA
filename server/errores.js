// Error con código HTTP: los servicios lo lanzan y el servidor lo convierte en respuesta JSON.
export class ErrorHttp extends Error {
  /**
   * @param {number} codigo código HTTP (400, 401, 404, 409...)
   * @param {string} mensaje texto que verá el usuario
   */
  constructor(codigo, mensaje) {
    super(mensaje);
    this.codigo = codigo;
  }
}
