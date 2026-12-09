import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../config/env.js';
import { jsonParams, recordSloObservations, safeJson } from '../utils/helpers.js';

export function getCart(token) {
  const res = http.get(
    `${ENV.BASE_URL}/cart`,
    jsonParams(token, { endpoint: 'get_cart' })
  );

  recordSloObservations(res);
  check(res, {
    'GET /cart retornou 200': (r) => r.status === 200,
  });

  return res;
}

export function addItemToCart(token, productId, quantity = 1) {
  const res = http.post(
    `${ENV.BASE_URL}/cart/items`,
    JSON.stringify({ productId, quantity }),
    jsonParams(token, { endpoint: 'post_cart_items' })
  );

  recordSloObservations(res);
  const body = safeJson(res);

  check(res, {
    'POST /cart/items retornou 201': (r) => r.status === 201,
    'POST /cart/items retornou itens no carrinho': () => Boolean(body && Array.isArray(body.items) && body.items.length > 0),
  });

  return res;
}

export function clearCart(token) {
  const res = http.del(
    `${ENV.BASE_URL}/cart`,
    null,
    jsonParams(token, { endpoint: 'delete_cart' })
  );

  recordSloObservations(res);
  check(res, {
    'DELETE /cart retornou 204': (r) => r.status === 204,
  });

  return res;
}
