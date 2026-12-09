import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../config/env.js';
import { jsonParams, recordSloObservations, safeJson } from '../utils/helpers.js';

export function getStatus() {
  const res = http.get(
    `${ENV.BASE_URL}/status`,
    jsonParams(null, { endpoint: 'get_status' })
  );

  recordSloObservations(res);
  const body = safeJson(res);

  check(res, {
    'GET /status retornou 200': (r) => r.status === 200,
    'GET /status possui status ok': () => body && body.status === 'ok',
  });

  return res;
}
