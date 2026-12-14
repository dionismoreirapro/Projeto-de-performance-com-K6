// Jornada de compra completa de um cliente NOVO.
// Demonstra: dados dinâmicos únicos, reaproveitamento do token e do id do
// pedido entre requests, think time, massa externa (SharedArray) e métrica custom.
import { group } from 'k6';
import { register, login } from '../requests/auth.requests.js';
import { listProducts, searchProducts, getProduct, getStock } from '../requests/catalog.requests.js';
import { addToCart } from '../requests/cart.requests.js';
import { createOrder, listOrders, getOrder } from '../requests/orders.requests.js';
import { newUser, randomInt } from '../lib/generators.js';
import { searchTerms, randomItem } from '../lib/data.js';
import { thinkTime } from '../lib/think-time.js';
import { checkoutDuration } from '../lib/metrics.js';
import { safeJson } from '../lib/http-client.js';

export function purchaseFlow() {
  let token;

  group('01. Cadastro e login', () => {
    const user = newUser(); // dados únicos a cada iteração
    register(user);
    token = login(user.email, user.password); // token gerado aqui...
  });
  if (!token) return;
  thinkTime();

  let productId;
  group('02. Navegação no catálogo', () => {
    const page = listProducts({ page: randomInt(1, 50) });
    searchProducts(randomItem(searchTerms)); // massa de dados externa (CSV)
    // reaproveita o id de um produto retornado pela listagem
    const items = safeJson(page, 'items') || [];
    productId = items.length ? randomItem(items).id : randomInt(1, 5000);
    getProduct(productId);
    getStock(productId);
  });
  thinkTime();

  group('03. Carrinho e pedido', () => {
    const start = Date.now();
    addToCart(token, productId, 1); // ...e reaproveitado aqui
    const order = createOrder(token);
    checkoutDuration.add(Date.now() - start);

    listOrders(token);
    const orderId = safeJson(order, 'id'); // id do pedido reaproveitado na consulta
    if (orderId) getOrder(token, orderId);
  });
  thinkTime();
}
