import { check } from 'k6';
import { enviarRequisicao } from '../utils/helpers.js';

export function consultarPerfil(token) {
  const { res, body } = enviarRequisicao('GET', '/users/me', null, token, 'get_users_me');

  check(res, {
    'GET /users/me retornou 200': (r) => r.status === 200,
    'GET /users/me retornou id': () => Boolean(body && body.id),
  });

  return body;
}

export function atualizarPerfil(token, dados) {
  const { res, body } = enviarRequisicao('PATCH', '/users/me', dados, token, 'patch_users_me');

  check(res, {
    'PATCH /users/me retornou 200': (r) => r.status === 200,
    'PATCH /users/me atualizou nome': () => Boolean(body && body.name === dados.name),
  });

  return body;
}
