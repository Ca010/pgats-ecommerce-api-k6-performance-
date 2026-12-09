/**
 * Formats an offline-safe console summary highlighting global metrics,
 * checks, custom metrics, and per-endpoint SLO compliance.
 */
export function formatConsoleSummary(data) {
  const lines = [];
  const metrics = data.metrics || {};

  lines.push('====================================================================');
  lines.push(' RESUMO DA EXECUÇÃO DE PERFORMANCE - E-COMMERCE API (K6)');
  lines.push('====================================================================');

  if (metrics.http_reqs) {
    lines.push(
      `Total de Requisições HTTP : ${metrics.http_reqs.values.count} (${metrics.http_reqs.values.rate.toFixed(2)} req/s)`
    );
  }
  if (metrics.http_req_duration) {
    const d = metrics.http_req_duration.values;
    lines.push(
      `Duração Global (ms)       : avg=${d.avg.toFixed(2)} | med=${d.med.toFixed(2)} | p(90)=${d['p(90)'].toFixed(2)} | p(95)=${d['p(95)'].toFixed(2)} | max=${d.max.toFixed(2)}`
    );
  }
  if (metrics.http_req_failed) {
    const f = metrics.http_req_failed.values;
    lines.push(
      `Taxa de Falha HTTP Global : ${(f.rate * 100).toFixed(2)}% (${f.passes} falhas / ${f.passes + f.fails} reqs)`
    );
  }
  if (metrics.checks) {
    const c = metrics.checks.values;
    lines.push(
      `Checks                    : ${(c.rate * 100).toFixed(2)}% aprovados (${c.passes} ok / ${c.fails} falhas)`
    );
  }

  lines.push('--------------------------------------------------------------------');
  lines.push(' MÉTRICAS POR ENDPOINT (SLO: avg <= 400ms | erros <= 1%)');
  lines.push('--------------------------------------------------------------------');

  const endpointKeys = [
    'get_status',
    'get_categories',
    'get_product_detail',
    'get_products',
    'search_products',
    'post_orders',
    'get_orders',
  ];

  for (const ep of endpointKeys) {
    const durMetric = metrics[`http_req_duration{endpoint:${ep}}`];
    const failMetric = metrics[`http_req_failed{endpoint:${ep}}`];
    if (!durMetric && !failMetric) continue;

    const avg = durMetric ? durMetric.values.avg : 0;
    const p95 = durMetric ? durMetric.values['p(95)'] : 0;
    const count = durMetric ? durMetric.values.count : 0;
    const errRate = failMetric ? failMetric.values.rate * 100 : 0;
    const sloStatus = avg > 400 || errRate > 1 ? 'VIOLA SLO' : 'OK';

    lines.push(
      `[${sloStatus.padEnd(9)}] ${ep.padEnd(20)} | count=${String(count).padStart(5)} | avg=${avg.toFixed(2).padStart(8)} ms | p95=${p95.toFixed(2).padStart(8)} ms | err=${errRate.toFixed(2).padStart(6)}%`
    );
  }

  lines.push('====================================================================');
  return `${lines.join('\n')}\n`;
}
