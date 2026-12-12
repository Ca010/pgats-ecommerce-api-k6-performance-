import http from 'k6/http';
import { sleep } from 'k6';
import { ENV } from '../config/env.js';
import { metricasCustomizadas } from '../metrics/customMetrics.js';

export function enviarRequisicao(method, path, payload = null, token = null, endpointTag = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const bodyEnvio = payload !== null ? JSON.stringify(payload) : null;
  const params = {
    headers,
    tags: endpointTag ? { endpoint: endpointTag } : {},
  };

  const res = http.request(method, `${ENV.BASE_URL}${path}`, bodyEnvio, params);

  // Contabiliza apenas falhas da aplicação (5xx ou erro de conexão)
  const erroServidor = res.status === 0 || res.status >= 500;
  metricasCustomizadas.taxaErroAplicacao.add(erroServidor ? 1 : 0);

  let body = null;
  try {
    body = res.json();
  } catch (_) {
    body = null;
  }

  return { res, body };
}

export function thinkTime(minSegundos = 0.5, maxSegundos = 1.5) {
  const tempo = minSegundos + Math.random() * (maxSegundos - minSegundos);
  sleep(tempo);
}
