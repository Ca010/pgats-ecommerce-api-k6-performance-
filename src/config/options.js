import { ENV } from './env.js';

/**
 * k6 execution options combining:
 * 1. Closed workload model (ramping-vus with stages for ramp-up and ramp-down)
 * 2. Open workload model (ramping-arrival-rate based on throughput/iterations per second)
 * 3. SLO-aligned thresholds (global, per-endpoint tags, and custom metrics)
 */
export const options = {
  scenarios: {
    // Modelo Fechado (Closed Model): carga baseada na quantidade de Usuários Virtuais (VUs)
    closed_user_journey: {
      executor: 'ramping-vus',
      exec: 'closedLoadScenario',
      startVUs: 0,
      stages: [
        { duration: '10s', target: ENV.CLOSED_MAX_VUS }, // Ramp-up
        { duration: '20s', target: ENV.CLOSED_MAX_VUS }, // Carga sustentada
        { duration: '10s', target: 0 },                  // Ramp-down
      ],
      gracefulRampDown: '5s',
      tags: { workload_model: 'closed' },
    },

    // Modelo Aberto (Open Model): carga baseada em throughput (taxa de chegada por segundo)
    open_throughput_load: {
      executor: 'ramping-arrival-rate',
      exec: 'openLoadScenario',
      startTime: '42s',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 95,
      stages: [
        { duration: '15s', target: 35 },                 // Ramp-up gradual (ultrapassa 10 e 30 RPS)
        { duration: '25s', target: ENV.OPEN_PEAK_RATE }, // Pico de throughput (~90 RPS total na API)
        { duration: '10s', target: 0 },                  // Ramp-down
      ],
      gracefulStop: '10s',
      tags: { workload_model: 'open' },
    },
  },

  thresholds: {
    // SLO Global
    http_req_duration: [`avg<${ENV.SLO_AVG_MS}`],
    http_req_failed: [`rate<${ENV.SLO_ERROR_RATE}`],

    // SLOs por endpoint (permite provar exatamente quais endpoints violam o SLO)
    'http_req_duration{endpoint:get_status}': [`avg<${ENV.SLO_AVG_MS}`],
    'http_req_failed{endpoint:get_status}': [`rate<${ENV.SLO_ERROR_RATE}`],

    'http_req_duration{endpoint:get_categories}': [`avg<${ENV.SLO_AVG_MS}`],
    'http_req_failed{endpoint:get_categories}': [`rate<${ENV.SLO_ERROR_RATE}`],

    'http_req_duration{endpoint:get_product_detail}': [`avg<${ENV.SLO_AVG_MS}`],
    'http_req_failed{endpoint:get_product_detail}': [`rate<${ENV.SLO_ERROR_RATE}`],

    'http_req_duration{endpoint:get_products}': [`avg<${ENV.SLO_AVG_MS}`],
    'http_req_failed{endpoint:get_products}': [`rate<${ENV.SLO_ERROR_RATE}`],

    'http_req_duration{endpoint:search_products}': [`avg<${ENV.SLO_AVG_MS}`],
    'http_req_failed{endpoint:search_products}': [`rate<${ENV.SLO_ERROR_RATE}`],

    'http_req_duration{endpoint:post_orders}': [`avg<${ENV.SLO_AVG_MS}`],
    'http_req_failed{endpoint:post_orders}': [`rate<${ENV.SLO_ERROR_RATE}`],

    'http_req_duration{endpoint:get_orders}': [`avg<${ENV.SLO_AVG_MS}`],
    'http_req_failed{endpoint:get_orders}': [`rate<${ENV.SLO_ERROR_RATE}`],

    // Métricas customizadas
    application_error_rate: [`rate<${ENV.SLO_ERROR_RATE}`],
    slo_latency_breach_rate: ['rate<0.05'],
    checkout_journey_duration: ['p(95)<2000'],
    checks: ['rate>0.85'],
  },

  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'count'],
};
