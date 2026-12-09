import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../config/env.js';
import { jsonParams, recordSloObservations, safeJson } from '../utils/helpers.js';

export function getCategories() {
  const res = http.get(
    `${ENV.BASE_URL}/categories`,
    jsonParams(null, { endpoint: 'get_categories' })
  );

  recordSloObservations(res);
  const body = safeJson(res);

  check(res, {
    'GET /categories retornou 200': (r) => r.status === 200,
    'GET /categories retornou lista': () => Boolean(body && Array.isArray(body.items)),
  });

  return { res, categories: body?.items || [] };
}

export function getCategoryById(categoryId) {
  const res = http.get(
    `${ENV.BASE_URL}/categories/${categoryId}`,
    jsonParams(null, { endpoint: 'get_category_detail' })
  );

  recordSloObservations(res);
  check(res, {
    'GET /categories/:id retornou 200': (r) => r.status === 200,
  });

  return res;
}
