import { check } from 'k6';
import { request, safeJson } from '../lib/http-client.js';
import { productsCreated } from '../lib/metrics.js';

export function listCategories() {
  const res = request('GET', 'GET /categories', '/categories');
  check(res, {
    'categories: status 200': (r) => r.status === 200,
    'categories: lista não vazia': (r) => (safeJson(r, 'items') || []).length > 0,
  });
  return res;
}

export function listProducts({ category, page = 1, limit = 20 } = {}) {
  const qs = [`page=${page}`, `limit=${limit}`];
  if (category) qs.push(`category=${encodeURIComponent(category)}`);
  const res = request('GET', 'GET /products', `/products?${qs.join('&')}`);
  check(res, {
    'products: status 200': (r) => r.status === 200,
    'products: possui paginação': (r) => safeJson(r, 'page') === page,
  });
  return res;
}

export function searchProducts({ q, category, minPrice, maxPrice }) {
  const qs = `q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&minPrice=${minPrice}&maxPrice=${maxPrice}&limit=10`;
  const res = request('GET', 'GET /search/products', `/search/products?${qs}`);
  check(res, {
    'search: status 200': (r) => r.status === 200,
    'search: retorna items': (r) => Array.isArray(safeJson(r, 'items')),
  });
  return res;
}

export function getProduct(id) {
  const res = request('GET', 'GET /products/:id', `/products/${id}`);
  check(res, {
    'product: status 200': (r) => r.status === 200,
    'product: id correto': (r) => safeJson(r, 'id') === id,
  });
  return res;
}

export function getStock(id) {
  const res = request('GET', 'GET /products/:id/stock', `/products/${id}/stock`);
  check(res, { 'stock: status 200': (r) => r.status === 200 });
  return res;
}

export function createProduct(product, token) {
  const res = request('POST', 'POST /products', '/products', { body: product, token });
  const ok = check(res, {
    'create product: status 201': (r) => r.status === 201,
    'create product: nome único gravado': (r) => safeJson(r, 'name') === product.name,
  });
  if (ok) productsCreated.add(1);
  return res;
}
