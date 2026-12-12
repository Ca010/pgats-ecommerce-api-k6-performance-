export const ENV = {
  BASE_URL: __ENV.BASE_URL || 'http://127.0.0.1:3000',
  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',
  VUS: Number(__ENV.VUS || 12),
  THROUGHPUT: Number(__ENV.THROUGHPUT || 70),
};
