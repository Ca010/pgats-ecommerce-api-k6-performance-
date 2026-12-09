import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../config/env.js';
import { customMetrics } from '../metrics/customMetrics.js';
import { jsonParams, recordSloObservations, safeJson } from '../utils/helpers.js';

export function registerUser(userPayload) {
  const res = http.post(
    `${ENV.BASE_URL}/auth/register`,
    JSON.stringify(userPayload),
    jsonParams(null, { endpoint: 'post_auth_register' })
  );

  recordSloObservations(res);
  const body = safeJson(res);

  const ok = check(res, {
    'POST /auth/register retornou 201': (r) => r.status === 201,
    'POST /auth/register retornou user.id': () => Boolean(body && body.user && body.user.id),
  });

  if (ok) {
    customMetrics.usersRegisteredTotal.add(1);
  }

  return { res, user: body?.user || null };
}

export function loginUser(email, password) {
  const res = http.post(
    `${ENV.BASE_URL}/auth/login`,
    JSON.stringify({ email, password }),
    jsonParams(null, { endpoint: 'post_auth_login' })
  );

  recordSloObservations(res);
  customMetrics.authLoginDuration.add(res.timings.duration);
  const body = safeJson(res);

  check(res, {
    'POST /auth/login retornou 200': (r) => r.status === 200,
    'POST /auth/login retornou token JWT': () => Boolean(body && body.token),
  });

  return { res, token: body?.token || null, user: body?.user || null };
}

export function getAuthMe(token) {
  const res = http.get(
    `${ENV.BASE_URL}/auth/me`,
    jsonParams(token, { endpoint: 'get_auth_me' })
  );

  recordSloObservations(res);
  const body = safeJson(res);

  check(res, {
    'GET /auth/me retornou 200': (r) => r.status === 200,
    'GET /auth/me retornou email': () => Boolean(body && body.user && body.user.email),
  });

  return res;
}
