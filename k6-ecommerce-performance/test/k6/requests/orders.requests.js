import { check } from 'k6';
import { request, safeJson } from '../lib/http-client.js';
import { ordersCreated } from '../lib/metrics.js';

export function createOrder(token) {
  const res = request('POST', 'POST /orders', '/orders', { token });
  const ok = check(res, {
    'order create: status 201': (r) => r.status === 201,
    'order create: status PENDING': (r) => safeJson(r, 'status') === 'PENDING',
  });
  if (ok) ordersCreated.add(1);
  return res;
}

export function listOrders(token) {
  const res = request('GET', 'GET /orders', '/orders', { token });
  check(res, {
    'orders list: status 200': (r) => r.status === 200,
    'orders list: retorna items': (r) => Array.isArray(safeJson(r, 'items')),
  });
  return res;
}

export function getOrder(token, id) {
  const res = request('GET', 'GET /orders/:id', `/orders/${id}`, { token });
  check(res, { 'order get: status 200': (r) => r.status === 200 });
  return res;
}
