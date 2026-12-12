import { check } from 'k6';
import { metricasCustomizadas } from '../metrics/customMetrics.js';
import { enviarRequisicao } from '../utils/helpers.js';

export function cadastrarUsuario(usuario) {
  const { res, body } = enviarRequisicao('POST', '/auth/register', usuario, null, 'post_auth_register');

  const ok = check(res, {
    'POST /auth/register retornou 201': (r) => r.status === 201,
    'POST /auth/register retornou id': () => Boolean(body && body.user && body.user.id),
  });

  if (ok) {
    metricasCustomizadas.cadastrosRealizados.add(1);
  }

  return body?.user || null;
}

export function fazerLogin(email, password) {
  const { res, body } = enviarRequisicao('POST', '/auth/login', { email, password }, null, 'post_auth_login');

  check(res, {
    'POST /auth/login retornou 200': (r) => r.status === 200,
    'POST /auth/login retornou token': () => Boolean(body && body.token),
  });

  return body?.token || null;
}

export function consultarUsuarioLogado(token) {
  const { res, body } = enviarRequisicao('GET', '/auth/me', null, token, 'get_auth_me');

  check(res, {
    'GET /auth/me retornou 200': (r) => r.status === 200,
    'GET /auth/me retornou email': () => Boolean(body && body.user && body.user.email),
  });

  return res;
}
