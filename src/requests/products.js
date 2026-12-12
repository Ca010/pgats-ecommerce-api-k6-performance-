import { check } from 'k6';
import { metricasCustomizadas } from '../metrics/customMetrics.js';
import { enviarRequisicao } from '../utils/helpers.js';

export function listarProdutos(page = 1, limit = 10) {
  const { res, body } = enviarRequisicao('GET', `/products?page=${page}&limit=${limit}`, null, null, 'get_products');

  if (body && typeof body.total === 'number') {
    metricasCustomizadas.totalProdutosCatalogo.add(body.total);
  }

  check(res, {
    'GET /products retornou 200': (r) => r.status === 200,
    'GET /products retornou itens': () => Boolean(body && Array.isArray(body.items)),
  });

  return body?.items || [];
}

export function buscarProdutos({ q, category = '', minPrice = 0, maxPrice = 10000, page = 1, limit = 10 }) {
  let path = `/search/products?q=${encodeURIComponent(q)}&minPrice=${minPrice}&maxPrice=${maxPrice}&page=${page}&limit=${limit}`;
  if (category) {
    path += `&category=${encodeURIComponent(category)}`;
  }

  const { res, body } = enviarRequisicao('GET', path, null, null, 'search_products');

  check(res, {
    'GET /search/products retornou 200': (r) => r.status === 200,
    'GET /search/products retornou itens': () => Boolean(body && Array.isArray(body.items)),
  });

  return body?.items || [];
}

export function consultarProdutoPorId(id) {
  const { res, body } = enviarRequisicao('GET', `/products/${id}`, null, null, 'get_product_detail');

  check(res, {
    'GET /products/:id retornou 200': (r) => r.status === 200,
    'GET /products/:id retornou id valido': () => Boolean(body && body.id === id),
  });

  return body;
}

export function consultarEstoqueProduto(id) {
  const { res, body } = enviarRequisicao('GET', `/products/${id}/stock`, null, null, 'get_product_stock');

  check(res, {
    'GET /products/:id/stock retornou 200': (r) => r.status === 200,
    'GET /products/:id/stock retornou estoque': () => Boolean(body && typeof body.stock === 'number'),
  });

  return body;
}

export function criarProduto(token, produto) {
  const { res, body } = enviarRequisicao('POST', '/products', produto, token, 'post_products');

  check(res, {
    'POST /products retornou 201': (r) => r.status === 201,
    'POST /products retornou id': () => Boolean(body && body.id),
  });

  return body;
}

export function atualizarProduto(token, id, dados) {
  const { res, body } = enviarRequisicao('PATCH', `/products/${id}`, dados, token, 'patch_products');

  check(res, {
    'PATCH /products/:id retornou 200': (r) => r.status === 200,
  });

  return body;
}

export function removerProduto(token, id) {
  const { res } = enviarRequisicao('DELETE', `/products/${id}`, null, token, 'delete_products');

  check(res, {
    'DELETE /products/:id retornou 204': (r) => r.status === 204,
  });

  return res;
}
