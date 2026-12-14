import { check } from 'k6';
import { request, safeJson } from '../lib/http-client.js';

export function addToCart(token, productId, quantity = 1) {
  const res = request('POST', 'POST /cart/items', '/cart/items', { body: { productId, quantity }, token });
  check(res, {
    'cart add: status 201': (r) => r.status === 201,
    'cart add: item no carrinho': (r) => (safeJson(r, 'items') || []).some((i) => i.productId === productId),
  });
  return res;
}

export function getCart(token) {
  const res = request('GET', 'GET /cart', '/cart', { token });
  check(res, { 'cart get: status 200': (r) => r.status === 200 });
  return res;
}
