import { Trend, Rate, Counter, Gauge } from 'k6/metrics';

/**
 * Custom metrics for fine-grained SLO analysis and business KPIs.
 */
export const customMetrics = {
  // Duration Trends per key endpoint & journey
  productsListDuration: new Trend('endpoint_products_duration', true),
  searchProductsDuration: new Trend('endpoint_search_products_duration', true),
  ordersCreateDuration: new Trend('endpoint_orders_create_duration', true),
  ordersListDuration: new Trend('endpoint_orders_list_duration', true),
  authLoginDuration: new Trend('endpoint_auth_login_duration', true),
  checkoutJourneyDuration: new Trend('checkout_journey_duration', true),

  // Error & SLO breach rates
  applicationErrorRate: new Rate('application_error_rate'),
  ordersCreateErrorRate: new Rate('endpoint_orders_create_error_rate'),
  ordersListErrorRate: new Rate('endpoint_orders_list_error_rate'),
  sloLatencyBreachRate: new Rate('slo_latency_breach_rate'),

  // Business & diagnostic counters
  usersRegisteredTotal: new Counter('users_registered_total'),
  ordersCreatedTotal: new Counter('orders_created_total'),
  server5xxErrorsTotal: new Counter('server_5xx_errors_total'),

  // Last observed catalog count gauge
  catalogProductsCount: new Gauge('catalog_products_count'),
};
