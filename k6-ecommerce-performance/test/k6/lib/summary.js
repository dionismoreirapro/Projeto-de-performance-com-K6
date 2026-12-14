// handleSummary: gera, ao fim da execução, um relatório de SLO por endpoint
// (Markdown + JSON) usado como evidência dos endpoints fora do esperado.
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';
import { ENV } from '../config/env.js';
import { ENDPOINTS } from '../config/thresholds.js';

const REPORT_DIR = __ENV.REPORT_DIR || 'reports';

function endpointRows(metrics) {
  return ENDPOINTS.map((endpoint) => {
    const duration = metrics[`http_req_duration{endpoint:${endpoint}}`];
    const errors = metrics[`app_errors{endpoint:${endpoint}}`];
    if (!duration || !errors) return null;
    const avg = duration.values.avg;
    const p95 = duration.values['p(95)'];
    const errorRate = errors.values.rate;
    const requests = errors.values.passes + errors.values.fails;
    const latencyOk = avg <= ENV.SLO_AVG_MS;
    const errorsOk = errorRate <= ENV.SLO_ERROR_RATE;
    return { endpoint, requests, avg, p95, errorRate, latencyOk, errorsOk };
  }).filter((row) => row && row.requests > 0);
}

function toMarkdown(rows, testName) {
  const fmt = (n) => n.toFixed(2);
  const lines = [
    `# Relatório de SLO por endpoint (${testName})`,
    '',
    `SLO: latência média <= ${ENV.SLO_AVG_MS} ms | erros da aplicação (5xx) <= ${ENV.SLO_ERROR_RATE * 100}%`,
    '',
    '| Endpoint | Requests | Média (ms) | p95 (ms) | Erros 5xx | Latência | Erros |',
    '|---|---:|---:|---:|---:|:---:|:---:|',
    ...rows.map((r) =>
      `| ${r.endpoint} | ${r.requests} | ${fmt(r.avg)} | ${fmt(r.p95)} | ${fmt(r.errorRate * 100)}% | ${r.latencyOk ? 'OK' : 'FORA DO SLO'} | ${r.errorsOk ? 'OK' : 'FORA DO SLO'} |`),
    '',
    `Endpoints fora do SLO: ${rows.filter((r) => !r.latencyOk || !r.errorsOk).map((r) => r.endpoint).join(', ') || 'nenhum'}`,
    '',
  ];
  return lines.join('\n');
}

export function buildSummary(testName) {
  return function handleSummary(data) {
    const rows = endpointRows(data.metrics);
    return {
      stdout: textSummary(data, { indent: ' ', enableColors: true }),
      [`${REPORT_DIR}/${testName}-summary.json`]: JSON.stringify(data, null, 2),
      [`${REPORT_DIR}/${testName}-slo-report.md`]: toMarkdown(rows, testName),
    };
  };
}
