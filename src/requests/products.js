import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../config/env.js';
import { customMetrics } from '../metrics/customMetrics.js';
import { jsonParams, recordSloObservations, safeJson } from '../utils/helpers.js';

export function listProducts({ page = 1, limit = 10, category = '' } = {}) {
  const queryParts = [`page=${page}`, `limit=${limit}`];
  if (category) {
    queryParts.push(`category=${encodeURIComponent(category)}`);
  }

  const res = http.get(
    `${ENV.BASE_URL}/products?${queryParts.join('&')}`,
    jsonParams(null, { endpoint: 'get_products' })
  );

  recordSloObservations(res);
  customMetrics.productsListDuration.add(res.timings.duration);
  const body = safeJson(res);

  if (body && typeof body.total === 'number') {
    customMetrics.catalogProductsCount.add(body.total);
  }

  check(res, {
    'GET /products retornou 200': (r) => r.status === 200,
    'GET /products retornou itens': () => Boolean(body && Array.isArray(body.items)),
  });

  return { res, items: body?.items || [], total: body?.total || 0 };
}

export function searchProducts({ q, category = '', minPrice = 0, maxPrice = 10000, page = 1, limit = 10 }) {
  const queryParts = [
    `q=${encodeURIComponent(q)}`,
    `minPrice=${minPrice}`,
    `maxPrice=${maxPrice}`,
    `page=${page}`,
    `limit=${limit}`,
  ];
  if (category) {
    queryParts.push(`category=${encodeURIComponent(category)}`);
  }

  const res = http.get(
    `${ENV.BASE_URL}/search/products?${queryParts.join('&')}`,
    jsonParams(null, { endpoint: 'search_products' })
  );

  recordSloObservations(res);
  customMetrics.searchProductsDuration.add(res.timings.duration);
  const body = safeJson(res);

  check(res, {
    'GET /search/products retornou 200': (r) => r.status === 200,
    'GET /search/products retornou estrutura paginada': () => Boolean(body && Array.isArray(body.items)),
  });

  return { res, items: body?.items || [] };
}

export function getProductById(productId) {
  const res = http.get(
    `${ENV.BASE_URL}/products/${productId}`,
    jsonParams(null, { endpoint: 'get_product_detail' })
  );

  recordSloObservations(res);
  const body = safeJson(res);

  check(res, {
    'GET /products/:id retornou 200': (r) => r.status === 200,
    'GET /products/:id retornou id válido': () => Boolean(body && body.id === productId),
  });

  return { res, product: body };
}

export function getProductStock(productId) {
  const res = http.get(
    `${ENV.BASE_URL}/products/${productId}/stock`,
    jsonParams(null, { endpoint: 'get_product_stock' })
  );

  recordSloObservations(res);
  check(res, {
    'GET /products/:id/stock retornou 200': (r) => r.status === 200,
  });

  return res;
}
