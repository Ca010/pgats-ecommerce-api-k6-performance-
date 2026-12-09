import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../config/env.js';
import { customMetrics } from '../metrics/customMetrics.js';
import { jsonParams, recordSloObservations, safeJson } from '../utils/helpers.js';

export function createOrder(token) {
  const res = http.post(
    `${ENV.BASE_URL}/orders`,
    null,
    jsonParams(token, { endpoint: 'post_orders' })
  );

  recordSloObservations(res);
  customMetrics.ordersCreateDuration.add(res.timings.duration);
  const isError = res.status !== 201;
  customMetrics.ordersCreateErrorRate.add(isError ? 1 : 0);

  const body = safeJson(res);
  const ok = check(res, {
    'POST /orders retornou 201': (r) => r.status === 201,
    'POST /orders retornou id do pedido': () => Boolean(body && body.id),
  });

  if (ok) {
    customMetrics.ordersCreatedTotal.add(1);
  }

  return { res, order: body };
}

export function listOrders(token) {
  const res = http.get(
    `${ENV.BASE_URL}/orders`,
    jsonParams(token, { endpoint: 'get_orders' })
  );

  recordSloObservations(res);
  customMetrics.ordersListDuration.add(res.timings.duration);
  const isError = res.status !== 200;
  customMetrics.ordersListErrorRate.add(isError ? 1 : 0);

  const body = safeJson(res);
  check(res, {
    'GET /orders retornou 200': (r) => r.status === 200,
    'GET /orders retornou lista': () => Boolean(body && Array.isArray(body.items)),
  });

  return { res, items: body?.items || [] };
}

export function getOrderById(token, orderId) {
  const res = http.get(
    `${ENV.BASE_URL}/orders/${orderId}`,
    jsonParams(token, { endpoint: 'get_order_detail' })
  );

  recordSloObservations(res);
  check(res, {
    'GET /orders/:id retornou 200': (r) => r.status === 200,
  });

  return res;
}
