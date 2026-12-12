import { check } from 'k6';
import { enviarRequisicao } from '../utils/helpers.js';

export function consultarCarrinho(token) {
  const { res, body } = enviarRequisicao('GET', '/cart', null, token, 'get_cart');

  check(res, {
    'GET /cart retornou 200': (r) => r.status === 200,
    'GET /cart retornou itens': () => Boolean(body && Array.isArray(body.items)),
  });

  return body;
}

export function adicionarItemCarrinho(token, productId, quantity = 1) {
  const { res, body } = enviarRequisicao('POST', '/cart/items', { productId, quantity }, token, 'post_cart_items');

  check(res, {
    'POST /cart/items retornou 201': (r) => r.status === 201,
    'POST /cart/items retornou carrinho': () => Boolean(body && Array.isArray(body.items)),
  });

  return res;
}

export function atualizarItemCarrinho(token, productId, quantity) {
  const { res } = enviarRequisicao('PATCH', `/cart/items/${productId}`, { quantity }, token, 'patch_cart_item');

  check(res, {
    'PATCH /cart/items/:productId retornou 200': (r) => r.status === 200,
  });

  return res;
}

export function removerItemCarrinho(token, productId) {
  const { res } = enviarRequisicao('DELETE', `/cart/items/${productId}`, null, token, 'delete_cart_item');

  check(res, {
    'DELETE /cart/items/:productId retornou 204': (r) => r.status === 204,
  });

  return res;
}

export function esvaziarCarrinho(token) {
  const { res } = enviarRequisicao('DELETE', '/cart', null, token, 'delete_cart');

  check(res, {
    'DELETE /cart retornou 204': (r) => r.status === 204,
  });

  return res;
}
