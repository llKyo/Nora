// n8nWebhookClient.js
import axios from 'axios';
import crypto from 'node:crypto';

export class N8nWebhookClient {
  /**
   * @param {Object} config - Configuración del cliente
   * @param {string} config.baseUrl - URL base de tu instancia de n8n
   * @param {string} config.apiKey - API Key en texto plano (se enviará como hash SHA-256)
   * @param {boolean} [config.debug=false] - Forzar modo debug/test. Si no se pasa, toma process.env.DEBUG_WEBHOOK_N8N
   * @param {number} [config.timeout=10000] - Tiempo de espera en ms
   */
  constructor({ baseUrl, apiKey, debug = false, timeout = 10000 }) {
    if (!baseUrl) {
      throw new Error('La propiedad "baseUrl" es obligatoria.');
    }
    if (!apiKey) {
      throw new Error('La propiedad "apiKey" es obligatoria para la autenticación.');
    }

    // Determina el modo debug por parámetro o por variable de entorno (DEBUG_WEBHOOK_N8N=true)
    this.debug = debug !== undefined 
      ? Boolean(debug) 
      : process.env.DEBUG_WEBHOOK_N8N === 'true';

    const hashedApiKey = this.hashSHA256(apiKey);

    this.client = axios.create({
      baseURL: baseUrl.replace(/\/$/, ''),
      timeout,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': hashedApiKey,
      },
    });
  }

  /**
   * Genera un hash SHA-256 en hexadecimal
   */
  hashSHA256(secret) {
    return crypto.createHash('sha256').update(secret).digest('hex');
  }

  /**
   * Convierte la ruta según el estado de debug
   */
  resolvePath(path, overrideDebug = null) {
    const isDebug = overrideDebug !== null ? Boolean(overrideDebug) : this.debug;
    let clean = path.startsWith('/') ? path : `/${path}`;

    if (isDebug) {
      if (clean.startsWith('/webhook/')) {
        return clean.replace('/webhook/', '/webhook-test/');
      }
  
      if (!clean.startsWith('/webhook-test/')) {
        return `/webhook-test${clean}`;
      }
    } else {

      if (clean.startsWith('/webhook-test/')) {
        return clean.replace('/webhook-test/', '/webhook/');
      }

      if (!clean.startsWith('/webhook/')) {
        return `/webhook${clean}`;
      }
    }

    return clean;
  }

  /**
   * Envía datos por método POST
   * @param {string} path - Ruta del webhook (ej. 'webhook/mi-flujo' o simplemente 'mi-flujo')
   * @param {Object} data - Payload a enviar
   * @param {Object} [options] - Opciones adicionales
   * @param {boolean} [options.debug] - Permite forzar o anular el modo debug solo para esta llamada
   * @param {Object} [options.headers] - Headers adicionales
   */
  async triggerPost(path, data = {}, options = {}) {
    const { debug: overrideDebug = null, headers = {} } = options;
    const finalPath = this.resolvePath(path, overrideDebug);

    try {
      const response = await this.client.post(finalPath, data, { headers });
      return response.data;
    } catch (error) {
      this.handleError(error, finalPath);
    }
  }

  /**
   * Llama a un webhook por método GET
   * @param {string} path - Ruta del webhook
   * @param {Object} [params={}] - Query Parameters
   * @param {Object} [options] - Opciones adicionales
   * @param {boolean} [options.debug] - Permite forzar o anular el modo debug solo para esta llamada
   */
  async triggerGet(path, params = {}, options = {}) {
    const { debug: overrideDebug = null } = options;
    const finalPath = this.resolvePath(path, overrideDebug);

    try {
      const response = await this.client.get(finalPath, { params });
      return response.data;
    } catch (error) {
      this.handleError(error, finalPath);
    }
  }

  handleError(error, path) {
    if (error.response) {
      throw new Error(
        `Error en Webhook n8n [${path}] - Status: ${error.response.status} - ${JSON.stringify(error.response.data)}`
      );
    } else if (error.request) {
      throw new Error(`Sin respuesta del servidor de n8n al llamar a [${path}]`);
    } else {
      throw new Error(`Error en la petición hacia n8n: ${error.message}`);
    }
  }
}