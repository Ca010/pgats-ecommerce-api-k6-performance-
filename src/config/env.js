/**
 * Centralized environment configuration using k6 __ENV variables with defaults.
 * Variables can be overridden via CLI: k6 run -e BASE_URL=http://localhost:3000 ...
 */
export const ENV = {
  BASE_URL: __ENV.BASE_URL || 'http://127.0.0.1:3000',
  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',
  SLO_AVG_MS: Number(__ENV.SLO_AVG_MS || 400),
  SLO_ERROR_RATE: Number(__ENV.SLO_ERROR_RATE || 0.01),
  THINK_TIME_MIN: Number(__ENV.THINK_TIME_MIN || 0.5),
  THINK_TIME_MAX: Number(__ENV.THINK_TIME_MAX || 1.5),
  CLOSED_MAX_VUS: Number(__ENV.CLOSED_MAX_VUS || 12),
  OPEN_PEAK_RATE: Number(__ENV.OPEN_PEAK_RATE || 70),
};
