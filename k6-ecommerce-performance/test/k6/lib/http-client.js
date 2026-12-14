// Cliente HTTP central: aplica headers, token Bearer, tag "endpoint" e
// registra erros da aplicação em toda chamada. Todas as requests passam por aqui.
import http from 'k6/http';
import { ENV } from '../config/env.js';
import { trackAppError } from './metrics.js';

function params(endpoint, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  // A tag "endpoint" agrupa URLs dinâmicas (/products/123) num nome único,
  // permitindo thresholds e análise por endpoint no dashboard.
  return { headers, tags: { endpoint, name: endpoint } };
}

export function request(method, endpoint, path, { body, token } = {}) {
  const url = `${ENV.BASE_URL}${path}`;
  const payload = body === undefined ? null : JSON.stringify(body);
  const res = http.request(method, url, payload, params(endpoint, token));
  trackAppError(res, endpoint);
  return res;
}

// Faz o parse do JSON com segurança (respostas 5xx/204 podem não ter JSON).
export function safeJson(res, selector) {
  try {
    return res.json(selector);
  } catch (e) {
    return undefined;
  }
}
