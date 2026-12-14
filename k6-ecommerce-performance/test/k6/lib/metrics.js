// Métricas customizadas do projeto.
import { Counter, Rate, Trend } from 'k6/metrics';

// Rate de ERROS DA APLICAÇÃO (somente HTTP 5xx). Erros 4xx causados pelo
// próprio teste (ex.: estoque insuficiente) não entram aqui, conforme o SLO.
// Cada amostra recebe a tag "endpoint", o que permite threshold por endpoint.
export const appErrors = new Rate('app_errors');

// Duração do fluxo completo de compra (carrinho + pedido), em ms.
export const checkoutDuration = new Trend('checkout_duration', true);

// Duração da autenticação (login), em ms.
export const loginDuration = new Trend('login_duration', true);

// Contadores de negócio
export const ordersCreated = new Counter('orders_created');
export const usersRegistered = new Counter('users_registered');
export const productsCreated = new Counter('products_created');

// Registra o resultado de uma resposta na métrica de erros da aplicação.
export function trackAppError(res, endpoint) {
  appErrors.add(res.status >= 500 || res.status === 0, { endpoint });
}
