// Jornada de um cliente JÁ CADASTRADO (massa de dados externa via SharedArray).
// Cada VU pega um cliente diferente do arquivo customers.json.
import { group } from 'k6';
import exec from 'k6/execution';
import { login } from '../requests/auth.requests.js';
import { listCategories, listProducts, searchProducts, getProduct } from '../requests/catalog.requests.js';
import { listOrders } from '../requests/orders.requests.js';
import { customers, searchTerms, randomItem } from '../lib/data.js';
import { randomInt } from '../lib/generators.js';
import { thinkTime } from '../lib/think-time.js';

export function browseFlow({ withThinkTime = true } = {}) {
  // Distribui os clientes do arquivo entre as iterações de forma circular
  const customer = customers[exec.scenario.iterationInTest % customers.length];
  const term = randomItem(searchTerms);

  group('Cliente cadastrado - navegação', () => {
    const token = login(customer.email, customer.password);
    listCategories();
    listProducts({ category: term.category, page: 1 });
    searchProducts(term);
    getProduct(randomInt(1, 5000));
    if (token) listOrders(token);
  });
  if (withThinkTime) thinkTime();
}
