import { check } from 'k6';
import { enviarRequisicao } from '../utils/helpers.js';

export function consultarStatus() {
  const { res, body } = enviarRequisicao('GET', '/status', null, null, 'get_status');

  check(res, {
    'GET /status retornou 200': (r) => r.status === 200,
    'GET /status retornou ok': () => Boolean(body && body.status === 'ok'),
  });

  return res;
}
