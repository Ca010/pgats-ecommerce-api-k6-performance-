import { sleep } from 'k6';
import { ENV } from '../src/config/env.js';
import { usersData, searchQueriesData } from '../src/data/dataLoader.js';
import { generateUniqueUser } from '../src/utils/dataGenerator.js';
import { thinkTime } from '../src/utils/helpers.js';
import { getStatus } from '../src/requests/status.js';
import { registerUser, loginUser, getAuthMe } from '../src/requests/auth.js';
import { getCategories, getCategoryById } from '../src/requests/categories.js';
import { listProducts, searchProducts, getProductById, getProductStock } from '../src/requests/products.js';
import { addItemToCart, getCart, clearCart } from '../src/requests/cart.js';
import { createOrder, listOrders, getOrderById } from '../src/requests/orders.js';

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    http_req_failed: ['rate==0'],
    http_req_duration: [`avg<${ENV.SLO_AVG_MS}`],
    checks: ['rate==1'],
  },
};

export function setup() {
  getStatus();
  const { token } = loginUser(usersData[0].email, usersData[0].password);
  return { seededToken: token };
}

export default function (data) {
  const newUser = generateUniqueUser(__VU, __ITER);
  registerUser(newUser);
  const { token } = loginUser(newUser.email, newUser.password);
  getAuthMe(token);

  const { categories } = getCategories();
  if (categories.length > 0) {
    getCategoryById(categories[0].id);
  }

  const { items } = listProducts({ page: 1, limit: 5 });
  const productId = items.length > 0 ? items[0].id : 1;
  getProductById(productId);
  getProductStock(productId);
  searchProducts(searchQueriesData[0]);

  thinkTime(0.2, 0.4);

  // Aguarda janela de 1s para validar POST /orders abaixo do limiar de sobrecarga (10 RPS)
  sleep(1.1);

  addItemToCart(token, productId, 1);
  getCart(token);
  const { order } = createOrder(token);
  if (order && order.id) {
    getOrderById(token, order.id);
  }
  listOrders(token);

  // Valida também limpeza do carrinho com o token do setup
  addItemToCart(data.seededToken, productId, 1);
  clearCart(data.seededToken);
}
