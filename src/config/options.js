import { ENV } from './env.js';

const endpoints = [
  'get_status',
  'post_auth_register',
  'post_auth_login',
  'get_auth_me',
  'get_users_me',
  'patch_users_me',
  'get_categories',
  'post_categories',
  'get_category_detail',
  'get_products',
  'post_products',
  'get_product_detail',
  'patch_products',
  'delete_products',
  'get_product_stock',
  'search_products',
  'get_cart',
  'post_cart_items',
  'patch_cart_item',
  'delete_cart_item',
  'delete_cart',
  'post_orders',
  'get_orders',
  'get_order_detail',
  'patch_order_status',
];

const thresholds = {
  http_req_duration: ['avg<400'],
  http_req_failed: ['rate<0.01'],
  taxa_erro_aplicacao: ['rate<0.01'],
  tempo_fluxo_checkout: ['p(95)<2000'],
};

for (const endpoint of endpoints) {
  thresholds[`http_req_duration{endpoint:${endpoint}}`] = ['avg<400'];
  thresholds[`http_req_failed{endpoint:${endpoint}}`] = ['rate<0.01'];
}

export const options = {
  scenarios: {
    // Modelo fechado: carga baseada em quantidade de usuários virtuais (VUs)
    carga_fechada_usuarios: {
      executor: 'ramping-vus',
      exec: 'cenarioModeloFechado',
      startVUs: 0,
      stages: [
        { duration: '10s', target: ENV.VUS },
        { duration: '20s', target: ENV.VUS },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },

    // Modelo aberto: carga baseada em throughput (taxa de requisições por segundo)
    carga_aberta_throughput: {
      executor: 'ramping-arrival-rate',
      exec: 'cenarioModeloAberto',
      startTime: '42s',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 95,
      stages: [
        { duration: '15s', target: 35 },
        { duration: '25s', target: ENV.THROUGHPUT },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '10s',
    },
  },
  thresholds,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'count'],
};
