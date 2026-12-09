import { group } from 'k6';
import exec from 'k6/execution';
import { searchQueriesData } from '../data/dataLoader.js';
import { getCategories } from '../requests/categories.js';
import { listProducts, searchProducts, getProductById, getProductStock } from '../requests/products.js';
import { addItemToCart } from '../requests/cart.js';
import { createOrder, listOrders } from '../requests/orders.js';

/**
 * Open-model scenario (ramping-arrival-rate):
 * Applies controlled request throughput (iterations/s) using pre-authenticated
 * SharedArray users from setup() to reveal latency and error degradation under load.
 */
export function openLoadScenario(data) {
  const iter = exec.scenario.iterationInTest;
  const userSession = data.preAuthUsers[(__VU - 1) % data.preAuthUsers.length];
  const token = userSession.token;
  const productId = ((iter * 17) % 4500) + 1;
  const slot = iter % 10;

  if (slot <= 2) {
    // 30%: Listagem paginada de produtos (perfil gradual-latency na API)
    group('Open Load - Listagem de Produtos', () => {
      const page = (iter % 10) + 1;
      listProducts({ page, limit: 10 });
    });
  } else if (slot <= 4) {
    // 20%: Busca data-driven de produtos (perfil abrupt-latency na API)
    group('Open Load - Busca de Produtos', () => {
      const queryItem = searchQueriesData[iter % searchQueriesData.length];
      searchProducts(queryItem);
    });
  } else if (slot <= 6) {
    // 20%: Adição ao carrinho + criação de pedido (perfil abrupt-errors na API)
    group('Open Load - Criação de Pedido', () => {
      const addRes = addItemToCart(token, productId, 1);
      if (addRes.status === 201) {
        createOrder(token);
      }
    });
  } else if (slot <= 8) {
    // 20%: Listagem de pedidos (perfil gradual-errors na API)
    group('Open Load - Listagem de Pedidos', () => {
      listOrders(token);
    });
  } else {
    // 10%: Endpoints de referência saudáveis (categorias e detalhe/estoque de produto)
    group('Open Load - Endpoints Saudáveis de Referência', () => {
      getCategories();
      getProductById(productId);
      getProductStock(productId);
    });
  }
}
