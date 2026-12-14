// Jornada administrativa: usa o token do admin gerado na função setup()
// (reaproveitamento de dado de outra request) para cadastrar produtos únicos.
import { group } from 'k6';
import { createProduct, getProduct } from '../requests/catalog.requests.js';
import { newProduct } from '../lib/generators.js';
import { randomItem } from '../lib/data.js';
import { safeJson } from '../lib/http-client.js';
import { thinkTime } from '../lib/think-time.js';

export function adminFlow(data) {
  group('Admin - cadastro de produto', () => {
    const product = newProduct(randomItem(data.categoryIds));
    const res = createProduct(product, data.adminToken);
    const id = safeJson(res, 'id');
    if (id) getProduct(id);
  });
  thinkTime();
}
