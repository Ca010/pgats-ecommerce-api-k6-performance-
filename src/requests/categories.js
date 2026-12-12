import { check } from 'k6';
import { enviarRequisicao } from '../utils/helpers.js';

export function listarCategorias() {
  const { res, body } = enviarRequisicao('GET', '/categories', null, null, 'get_categories');

  check(res, {
    'GET /categories retornou 200': (r) => r.status === 200,
    'GET /categories retornou lista': () => Boolean(body && Array.isArray(body.items)),
  });

  return body?.items || [];
}

export function criarCategoria(token, categoria) {
  const { res, body } = enviarRequisicao('POST', '/categories', categoria, token, 'post_categories');

  check(res, {
    'POST /categories retornou 201': (r) => r.status === 201,
    'POST /categories retornou id': () => Boolean(body && body.id),
  });

  return body;
}

export function consultarCategoriaPorId(id) {
  const { res, body } = enviarRequisicao('GET', `/categories/${id}`, null, null, 'get_category_detail');

  check(res, {
    'GET /categories/:id retornou 200': (r) => r.status === 200,
    'GET /categories/:id retornou categoria': () => Boolean(body && body.id === id),
  });

  return body;
}
