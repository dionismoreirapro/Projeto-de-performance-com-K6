// Thresholds = critérios de aprovação do teste, baseados no SLO do desafio:
//   - latência média de até 400 ms em TODOS os endpoints
//   - até 1% de erros da aplicação (HTTP 5xx)
// Os thresholds por endpoint usam a tag "endpoint" adicionada em lib/http-client.js,
// e mostram no resumo final exatamente QUAL endpoint violou o SLO.
import { ENV } from './env.js';

export const ENDPOINTS = [
  'POST /auth/register',
  'POST /auth/login',
  'GET /categories',
  'GET /products',
  'GET /search/products',
  'GET /products/:id',
  'GET /products/:id/stock',
  'POST /products',
  'POST /cart/items',
  'POST /orders',
  'GET /orders',
  'GET /orders/:id',
];

const avg = `avg<${ENV.SLO_AVG_MS}`;
const errorRate = `rate<${ENV.SLO_ERROR_RATE}`;

const perEndpoint = ENDPOINTS.reduce((acc, endpoint) => {
  acc[`http_req_duration{endpoint:${endpoint}}`] = [avg];
  acc[`app_errors{endpoint:${endpoint}}`] = [errorRate];
  return acc;
}, {});

export const thresholds = {
  // Globais
  http_req_duration: [avg, 'p(95)<1000'],
  app_errors: [errorRate],
  checks: ['rate>0.95'],
  // Métricas customizadas
  login_duration: ['avg<400'],
  checkout_duration: ['p(95)<2000'],
  // Por endpoint
  ...perEndpoint,
};
