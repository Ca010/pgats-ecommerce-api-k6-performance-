import { sleep } from 'k6';
import { ENV } from '../config/env.js';
import { customMetrics } from '../metrics/customMetrics.js';

/**
 * Builds standard JSON request params, optionally with Bearer JWT and k6 tags.
 */
export function jsonParams(token = null, tags = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return { headers, tags };
}

/**
 * Simulates realistic User Think Time using randomized sleep between min and max seconds.
 */
export function thinkTime(min = ENV.THINK_TIME_MIN, max = ENV.THINK_TIME_MAX) {
  const duration = min + Math.random() * (max - min);
  sleep(duration);
}

/**
 * Records global application error rate (HTTP 5xx or network failures) and SLO latency breach.
 */
export function recordSloObservations(response) {
  const isServerError = response.status === 0 || response.status >= 500;
  customMetrics.applicationErrorRate.add(isServerError ? 1 : 0);
  if (isServerError) {
    customMetrics.server5xxErrorsTotal.add(1);
  }
  customMetrics.sloLatencyBreachRate.add(response.timings.duration > ENV.SLO_AVG_MS ? 1 : 0);
}

/**
 * Safely parses JSON response body without throwing on non-JSON error payloads.
 */
export function safeJson(response) {
  try {
    return response.json();
  } catch (_) {
    return null;
  }
}
