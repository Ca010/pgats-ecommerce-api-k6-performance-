import { check } from 'k6';
import { metricasCustomizadas } from '../metrics/customMetrics.js';
import { enviarRequisicao } from '../utils/helpers.js';

export function criarPedido(token) {
  const { res, body } = enviarRequisicao('POST', '/orders', null, token, 'post_orders');

  const ok = check(res, {
    'POST /orders retornou 201': (r) => r.status === 201,
    'POST /orders retornou id': () => Boolean(body && body.id),
  });

  if (ok) {
    metricasCustomizadas.pedidosCriados.add(1);
  }

  return { res, order: body };
}

export function listarPedidos(token) {
  const { res, body } = enviarRequisicao('GET', '/orders', null, token, 'get_orders');

  check(res, {
    'GET /orders retornou 200': (r) => r.status === 200,
    'GET /orders retornou lista': () => Boolean(body && Array.isArray(body.items)),
  });

  return body?.items || [];
}

export function consultarPedidoPorId(token, id) {
  const { res, body } = enviarRequisicao('GET', `/orders/${id}`, null, token, 'get_order_detail');

  check(res, {
    'GET /orders/:id retornou 200': (r) => r.status === 200,
    'GET /orders/:id retornou pedido': () => Boolean(body && body.id === id),
  });

  return body;
}

export function atualizarStatusPedido(token, id, status = 'PAID') {
  const { res, body } = enviarRequisicao('PATCH', `/orders/${id}/status`, { status }, token, 'patch_order_status');

  check(res, {
    'PATCH /orders/:id/status retornou 200': (r) => r.status === 200,
    'PATCH /orders/:id/status atualizou status': () => Boolean(body && body.status === status),
  });

  return body;
}
