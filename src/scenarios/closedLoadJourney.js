import { group } from 'k6';
import { customMetrics } from '../metrics/customMetrics.js';
import { searchQueriesData } from '../data/dataLoader.js';
import { generateUniqueUser } from '../utils/dataGenerator.js';
import { thinkTime } from '../utils/helpers.js';
import { getStatus } from '../requests/status.js';
import { registerUser, loginUser, getAuthMe } from '../requests/auth.js';
import { getCategories } from '../requests/categories.js';
import { listProducts, searchProducts, getProductById } from '../requests/products.js';
import { addItemToCart, getCart } from '../requests/cart.js';
import { createOrder, listOrders, getOrderById } from '../requests/orders.js';

/**
 * Closed-model scenario (ramping-vus):
 * Simulates complete end-to-end e-commerce user journeys with realistic think times,
 * unique user registration, JWT token reuse, and data-driven catalog search.
 */
export function closedLoadScenario(data) {
  let token = null;
  let selectedProductId = data.sampleProductIds[__ITER % data.sampleProductIds.length] || 1;

  group('01 - Health & Cadastro Dinâmico de Usuário', () => {
    getStatus();

    // Geração dinâmica de dados únicos (nunca colide e-mail)
    const uniqueUser = generateUniqueUser(__VU, __ITER);
    registerUser(uniqueUser);

    // Reaproveitamento das credenciais criadas para obter o JWT
    const loginResult = loginUser(uniqueUser.email, uniqueUser.password);
    token = loginResult.token;

    if (token) {
      getAuthMe(token);
    }
  });

  thinkTime(0.4, 0.9);

  group('02 - Navegação e Busca Data-Driven no Catálogo', () => {
    getCategories();

    const page = (__ITER % 5) + 1;
    const { items } = listProducts({ page, limit: 10 });
    if (items.length > 0) {
      selectedProductId = items[__ITER % items.length].id;
    }

    // Reaproveitamento do ID do produto obtido na listagem
    getProductById(selectedProductId);

    // Massa de dados externa via SharedArray (Data-Driven Testing)
    const queryItem = searchQueriesData[__ITER % searchQueriesData.length];
    searchProducts(queryItem);
  });

  thinkTime(0.5, 1.2);

  if (token) {
    group('03 - Carrinho e Finalização de Pedido (Checkout)', () => {
      const journeyStart = Date.now();

      const cartAddRes = addItemToCart(token, selectedProductId, 1);
      getCart(token);

      if (cartAddRes.status === 201) {
        const { res: orderRes, order } = createOrder(token);
        if (orderRes.status === 201 && order && order.id) {
          // Reaproveitamento do ID do pedido recém-criado
          getOrderById(token, order.id);
        }
      }

      listOrders(token);
      customMetrics.checkoutJourneyDuration.add(Date.now() - journeyStart);
    });
  }

  thinkTime(0.4, 0.8);
}
