// Lógica executada UMA única vez pela função setup() antes da carga começar.
// O retorno é entregue como parâmetro "data" para todos os VUs.
import { check, fail } from 'k6';
import http from 'k6/http';
import { ENV } from '../config/env.js';
import { login } from '../requests/auth.requests.js';
import { listCategories } from '../requests/catalog.requests.js';
import { safeJson } from '../lib/http-client.js';

export function prepareTestData() {
  const health = http.get(`${ENV.BASE_URL}/status`, { tags: { endpoint: 'GET /status' } });
  if (!check(health, { 'setup: API disponível': (r) => r.status === 200 })) {
    fail(`API indisponível em ${ENV.BASE_URL}. Suba a API antes de rodar o teste.`);
  }

  const adminToken = login(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  if (!adminToken) fail('Não foi possível autenticar o usuário administrador no setup.');

  const categories = safeJson(listCategories(), 'items') || [];
  const categoryIds = categories.slice(0, 10).map((c) => c.id);

  return { adminToken, categoryIds };
}
