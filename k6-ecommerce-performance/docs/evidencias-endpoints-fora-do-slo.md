# Evidências: endpoints da API de eCommerce fora do SLO

**Projeto:** k6-ecommerce-performance
**API testada:** E-commerce Performance Lab API (`http://localhost:3000`)
**Data da execução:** 13/12/2026, 23:19 (UTC-3)
**Ferramenta:** k6 v1.3.0, script `test/k6/tests/full-load.test.js`

## 1. Resumo executivo

Durante o teste de carga, **4 endpoints** violaram o SLO definido para a API:

| # | Endpoint | Problema | Valor medido | SLO |
|---|---|---|---|---|
| 1 | `GET /products` | Latência | média **2.353 ms** (p95 2.524 ms) | média ≤ 400 ms |
| 2 | `GET /search/products` | Latência | média **1.966 ms** (p95 2.024 ms) | média ≤ 400 ms |
| 3 | `POST /orders` | Erros da aplicação | **88,60%** de HTTP 503 | ≤ 1% |
| 4 | `GET /orders` | Erros da aplicação | **73,14%** de HTTP 503 | ≤ 1% |

Os outros 8 endpoints exercitados no mesmo teste ficaram dentro do SLO (média entre 2 e 55 ms, 0% de erros). Isso mostra que o problema está nesses 4 endpoints e não no ambiente ou no gerador de carga.

![Comparativo carga leve x carga de teste](img/02-comparativo-slo.png)

## 2. Como o teste foi executado

```bash
# API
cd ecommerce_performance_lab_api && npm install && npm start

# Teste de carga (gera o web dashboard)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html \
  k6 run test/k6/tests/full-load.test.js

# Linha de base com carga leve, para comparação
k6 run -e TARGET_VUS=2 -e START_RATE=1 -e TARGET_RATE=1 -e RAMP_UP=10s -e STEADY=40s \
  -e RAMP_DOWN=10s -e REPORT_DIR=reports/baseline test/k6/tests/full-load.test.js
```

Perfil de carga da execução principal (1m54s):

| Cenário | Modelo | Carga |
|---|---|---|
| `compradores_modelo_fechado` | Fechado (`ramping-vus`) | 0 → 50 VUs em 30s, 50 VUs por 1 min, 50 → 0 em 20s |
| `navegacao_modelo_aberto` | Aberto (`ramping-arrival-rate`) | 5 → 30 iterações/s, 30 it/s por 1 min, 30 → 0 |
| `administradores` | Fechado (`constant-vus`) | 2 VUs por 1 min |

Volume total: **19.234 requests** (~169 req/s), 3.017 iterações, pico de 193 VUs.

## 3. Como as métricas foram isoladas por endpoint

Toda request passa por `lib/http-client.js`, que adiciona a tag `endpoint` e registra a métrica customizada `app_errors`. Essa métrica conta **somente HTTP 5xx**, para separar erros da aplicação de erros provocados pelo teste (4xx):

```js
// test/k6/lib/http-client.js
function params(endpoint, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { headers, tags: { endpoint, name: endpoint } };
}

export function request(method, endpoint, path, { body, token } = {}) {
  const url = `${ENV.BASE_URL}${path}`;
  const payload = body === undefined ? null : JSON.stringify(body);
  const res = http.request(method, url, payload, params(endpoint, token));
  trackAppError(res, endpoint);
  return res;
}

// test/k6/lib/metrics.js
export const appErrors = new Rate('app_errors');
export function trackAppError(res, endpoint) {
  appErrors.add(res.status >= 500 || res.status === 0, { endpoint });
}
```

Os thresholds do SLO são criados para cada endpoint (`config/thresholds.js`):

```js
acc[`http_req_duration{endpoint:${endpoint}}`] = ['avg<400'];
acc[`app_errors{endpoint:${endpoint}}`] = ['rate<0.01'];
```

**Prova de que os erros são da aplicação:** no resumo do dashboard, `http_req_failed` (13,2%) é **igual** a `app_errors` (13,2%). Todas as requests que falharam retornaram 5xx; nenhuma falha veio de payload inválido enviado pelo teste.

Saída do k6 ao final da execução (thresholds violados):

```
level=error msg="thresholds on metrics 'app_errors, app_errors{endpoint:GET /orders},
app_errors{endpoint:POST /orders}, checks, http_req_duration,
http_req_duration{endpoint:GET /products}, http_req_duration{endpoint:GET /search/products}'
have been crossed"
```

## 4. Evidências por endpoint

### 4.1 `GET /products`: latência acima do SLO

**Request realizada** (`requests/catalog.requests.js`, chamada nas jornadas de compra e navegação):

```js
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
```

Exemplo: `GET http://localhost:3000/products?page=1&limit=20&category=Gaming`

| Métrica | Carga leve | Carga de teste | SLO |
|---|---:|---:|---:|
| Média | 51,22 ms | **2.353,40 ms** | ≤ 400 ms |
| p95 | 51,66 ms | 2.523,98 ms | |
| Erros 5xx | 0% | 0% | ≤ 1% |
| Requests | 72 | 2.963 | |

**Leitura:** a latência sobe **46 vezes** com o aumento de carga. Responde corretamente (200), só que lenta demais. A degradação é **gradual**: o tempo cresce em degraus conforme a taxa de requisições sobe.

### 4.2 `GET /search/products`: latência acima do SLO

**Request realizada** (massa de dados externa `data/search-terms.csv`):

```js
export function searchProducts({ q, category, minPrice, maxPrice }) {
  const qs = `q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&minPrice=${minPrice}&maxPrice=${maxPrice}&limit=10`;
  const res = request('GET', 'GET /search/products', `/search/products?${qs}`);
  ...
}
```

Exemplo: `GET http://localhost:3000/search/products?q=notebook&category=Electronics&minPrice=100&maxPrice=5000&limit=10`

| Métrica | Carga leve | Carga de teste | SLO |
|---|---:|---:|---:|
| Média | 51,14 ms | **1.966,05 ms** | ≤ 400 ms |
| p95 | 51,71 ms | 2.024,20 ms | |
| Erros 5xx | 0% | 0% | ≤ 1% |
| Requests | 72 | 2.963 | |

**Leitura:** a degradação é **abrupta**. Com carga leve o tempo fica estável em ~51 ms; acima de um certo throughput, praticamente todas as requests passam para ~2 s (p95 e média quase iguais).

### 4.3 `POST /orders`: taxa de erro acima do SLO

**Request realizada** (jornada de compra, reaproveitando o token do login e o carrinho preenchido antes):

```js
// flows/purchase.flow.js
addToCart(token, productId, 1);
const order = createOrder(token);

// requests/orders.requests.js
export function createOrder(token) {
  const res = request('POST', 'POST /orders', '/orders', { token });
  check(res, {
    'order create: status 201': (r) => r.status === 201,
    'order create: status PENDING': (r) => safeJson(r, 'status') === 'PENDING',
  });
  ...
}
```

Exemplo: `POST http://localhost:3000/orders` com header `Authorization: Bearer <token do login>`

Resposta com falha:

```http
HTTP/1.1 503 Service Unavailable
{"error":"Falha temporária ao processar a solicitação"}
```

| Métrica | Carga leve | Carga de teste | SLO |
|---|---:|---:|---:|
| Erros 5xx | 50,00% | **88,60%** | ≤ 1% |
| Média | 51,56 ms | 55,06 ms | ≤ 400 ms |
| Requests | 18 | 430 | |
| Pedidos criados (`orders_created`) | 9 | **49** | |

**Leitura:** é o endpoint mais crítico, porque é a **conversão de venda**. Já falha com carga leve (50%) e, sob carga, de 430 tentativas de compra só 49 viraram pedido. O carrinho foi preenchido com sucesso antes (`POST /cart/items` com 0% de erro), então a falha está no fechamento do pedido e não nos dados enviados.

### 4.4 `GET /orders`: taxa de erro acima do SLO

**Request realizada** (token do cliente reaproveitado):

```js
export function listOrders(token) {
  const res = request('GET', 'GET /orders', '/orders', { token });
  ...
}
```

Exemplo: `GET http://localhost:3000/orders` com header `Authorization: Bearer <token>`

| Métrica | Carga leve | Carga de teste | SLO |
|---|---:|---:|---:|
| Erros 5xx | 0,00% | **73,14%** | ≤ 1% |
| Média | 51,20 ms | 54,95 ms | ≤ 400 ms |
| Requests | 72 | 2.963 | |

**Leitura:** com carga leve responde 100% com sucesso; sob carga, 3 de cada 4 consultas retornam 503. O tempo de resposta não muda: a API "falha rápido".

## 5. Dashboard do k6

Visão geral da execução: a taxa de requests sobe até ~220 req/s, a duração p95 vai para ~2,5 s e a taxa de falhas se estabiliza em ~13-15% durante a carga sustentada.

![Dashboard - visão geral](img/01-dashboard-overview.png)

Resumo agregado: `app_errors` e `http_req_failed` em 13,2%, `checks` em 86,6%, `orders_created` = 49.

![Dashboard - resumo](img/03-dashboard-summary.png)

O HTML completo está em `reports/dashboard.html`.

## 6. Causa raiz (confirmada no código da API)

Os 4 endpoints chamam `applyProfile()`, que injeta atraso e erro conforme as **requisições por segundo recebidas por toda a API** (`src/utils/performance.js`):

```js
if (profile === 'gradual-latency') delay = rate <= 30 ? 50 : rate <= 60 ? 200 : rate <= 100 ? 800 : 2500;
if (profile === 'abrupt-latency')  delay = rate <= 60 ? 50 : 2000;
if (profile === 'gradual-errors') { errorChance = rate <= 30 ? 0 : rate <= 60 ? .15 : rate <= 100 ? .30 : .80; }
if (profile === 'abrupt-errors')  { errorChance = rate <= 10 ? 0 : .90; }
```

| Endpoint | Perfil | Comportamento esperado | Observado no teste |
|---|---|---|---|
| `GET /products` | `gradual-latency` | 50 → 200 → 800 → 2.500 ms | média 2.353 ms |
| `GET /search/products` | `abrupt-latency` | 50 ms até 60 req/s, depois 2.000 ms | média 1.966 ms |
| `POST /orders` | `abrupt-errors` | 90% de 503 acima de 10 req/s | 88,6% de 503 |
| `GET /orders` | `gradual-errors` | até 80% de 503 acima de 100 req/s | 73,1% de 503 |

Os valores medidos pelo k6 batem com o comportamento programado. O log da API registrou **2.563** ocorrências de `Error: Falha temporária ao processar a solicitação` durante a execução.

## 7. Conclusão

| Endpoint | Status | Impacto no negócio |
|---|---|---|
| `POST /orders` | Reprovado (erros) | Crítico: perda de ~89% das vendas sob carga |
| `GET /orders` | Reprovado (erros) | Alto: cliente não consegue acompanhar o pedido |
| `GET /products` | Reprovado (latência) | Alto: vitrine lenta, risco de abandono |
| `GET /search/products` | Reprovado (latência) | Alto: busca lenta, risco de abandono |

**Recomendação:** priorizar `POST /orders` (falha já com ~10 req/s), depois tratar a listagem e a busca de produtos (cache e paginação no banco) e, por fim, a estabilidade de `GET /orders`. Rodar o mesmo teste após cada correção para validar o SLO.
