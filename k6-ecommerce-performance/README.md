# Desafio de Testes de Performance com K6: API de eCommerce

Projeto de testes de carga com [Grafana k6](https://k6.io) sobre a
[E-commerce Performance Lab API](https://github.com/tiagotaq/ecommerce_performance_lab_api).

O teste simula três perfis de uso simultâneos:

- **Compradores novos:** cadastro com dados únicos, login, navegação no catálogo, carrinho e pedido
- **Clientes já cadastrados:** login com massa de dados externa, busca e listagem de produtos e pedidos
- **Administradores:** cadastro de produtos únicos usando o token gerado no `setup()`

---

## 1. Pré-requisitos

- Node.js 18+ (para rodar a API)
- k6 v0.49+ (o web dashboard já vem embutido): https://grafana.com/docs/k6/latest/set-up/install-k6/

## 2. Subindo a API

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start          # http://localhost:3000
```

## 3. Executando os testes

Todos os comandos são executados **na raiz deste repositório** (os relatórios são gravados em `reports/`).

```bash
# Teste completo (modelo fechado + modelo aberto em paralelo), gerando o web dashboard HTML
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html \
  k6 run test/k6/tests/full-load.test.js

# Somente modelo fechado (quantidade de VUs com stages)
k6 run test/k6/tests/closed-model.test.js

# Somente modelo aberto (throughput)
k6 run test/k6/tests/open-model.test.js
```

No Windows (PowerShell):

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard.html"
k6 run test/k6/tests/full-load.test.js
```

Também dá pra usar os atalhos do `package.json`: `npm run test:full`, `npm run test:closed`, `npm run test:open`, `npm run test:smoke`.

### Variáveis de ambiente aceitas

| Variável | Padrão | Uso |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | URL da API |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` | Login do admin no `setup()` |
| `THINK_TIME_MIN` / `THINK_TIME_MAX` | `1` / `3` | Intervalo (s) do think time |
| `TARGET_VUS` | `50` | Pico de VUs no modelo fechado |
| `RAMP_UP` / `STEADY` / `RAMP_DOWN` | `30s` / `1m` / `20s` | Duração das etapas |
| `START_RATE` / `TARGET_RATE` | `5` / `30` | Iterações por segundo no modelo aberto |
| `PRE_ALLOCATED_VUS` / `MAX_VUS` | `50` / `300` | VUs disponíveis para o modelo aberto |
| `SLO_AVG_MS` / `SLO_ERROR_RATE` | `400` / `0.01` | Limites do SLO usados nos thresholds |

Exemplo: `k6 run -e TARGET_VUS=80 -e TARGET_RATE=40 -e STEADY=2m test/k6/tests/full-load.test.js`

### Relatórios gerados em `reports/`

- `dashboard.html`: web dashboard do k6 (quando `K6_WEB_DASHBOARD_EXPORT` é informado)
- `<teste>-slo-report.md`: tabela por endpoint com média, p95, taxa de erros 5xx e veredito do SLO
- `<teste>-summary.json`: resumo completo da execução (saída do `handleSummary`)

---

## 4. Estrutura do projeto (modularização)

```
test/k6/
├── config/
│   ├── env.js              # leitura das variáveis de ambiente (__ENV)
│   └── thresholds.js       # thresholds globais e por endpoint (SLO)
├── data/
│   ├── customers.json      # massa de clientes já cadastrados (Data Driven)
│   └── search-terms.csv    # massa de termos de busca (Data Driven)
├── lib/
│   ├── http-client.js      # cliente HTTP central (headers, token, tags, erros)
│   ├── data.js             # SharedArray com a massa externa
│   ├── generators.js       # geração de dados únicos (usuário e produto)
│   ├── metrics.js          # métricas customizadas
│   ├── think-time.js       # think time com sleep aleatório
│   └── summary.js          # handleSummary: relatório de SLO por endpoint
├── requests/               # uma função por endpoint, com seus checks
│   ├── auth.requests.js
│   ├── catalog.requests.js
│   ├── cart.requests.js
│   └── orders.requests.js
├── flows/                  # jornadas de usuário compostas pelas requests
│   ├── setup.flow.js
│   ├── purchase.flow.js
│   ├── browse.flow.js
│   └── admin.flow.js
└── tests/                  # scripts executáveis (cenários e opções de carga)
    ├── smoke.test.js
    ├── closed-model.test.js
    ├── open-model.test.js
    └── full-load.test.js
```

---

## 5. Onde cada conceito foi aplicado

### 5.1 Rampup e Rampdown (stages)

- **`tests/closed-model.test.js`**: `options.stages` sobe de 0 até `TARGET_VUS` em `RAMP_UP` (rampup), mantém por `STEADY` e desce até 0 em `RAMP_DOWN` (rampdown).
- **`tests/open-model.test.js`**: o executor `ramping-arrival-rate` também usa `stages`, só que o rampup/rampdown é da **taxa de chegada** (`START_RATE` → `TARGET_RATE` → 0).
- **`tests/full-load.test.js`**: os dois cenários (`compradores_modelo_fechado` e `navegacao_modelo_aberto`) têm seus próprios `stages`, e o fechado usa `gracefulRampDown: '10s'` para encerrar as iterações em andamento.

### 5.2 Think Time (sleep)

- **`lib/think-time.js`**: função `thinkTime()` que executa `sleep()` com um tempo aleatório entre `THINK_TIME_MIN` e `THINK_TIME_MAX`. Valores aleatórios evitam que todos os VUs disparem requests sincronizados.
- Chamada em **`flows/purchase.flow.js`** entre cada etapa da jornada (após login, após navegação, após o pedido), em **`flows/admin.flow.js`** e em **`flows/browse.flow.js`**.
- No modelo aberto o think time é desligado de propósito (`browseFlow({ withThinkTime: false })`), porque ali o ritmo é ditado pela taxa de chegada do executor e o sleep só seguraria VUs sem mudar o throughput.

### 5.3 Checks

- Ficam em **`requests/*.requests.js`**, junto de cada request. Validam status code e conteúdo da resposta, por exemplo:
  - `register: retorna o e-mail cadastrado` (`auth.requests.js`)
  - `login: token presente` (`auth.requests.js`)
  - `products: possui paginação` e `product: id correto` (`catalog.requests.js`)
  - `cart add: item no carrinho` (`cart.requests.js`)
  - `order create: status PENDING` (`orders.requests.js`)
- `flows/setup.flow.js` tem o check `setup: API disponível`, que aborta o teste com `fail()` se a API estiver fora do ar.

### 5.4 Thresholds

Definidos em **`config/thresholds.js`** e importados em todos os testes (`options.thresholds`):

- Globais: `http_req_duration: avg<400, p(95)<1000`, `app_errors: rate<0.01` e `checks: rate>0.95`
- Métricas customizadas: `login_duration: avg<400` e `checkout_duration: p(95)<2000`
- **Por endpoint**: para cada endpoint da lista `ENDPOINTS` é criado `http_req_duration{endpoint:<nome>}: avg<400` e `app_errors{endpoint:<nome>}: rate<0.01`. Isso aplica o SLO do desafio individualmente e mostra no resumo **qual** endpoint violou o SLO.

### 5.5 Geração dinâmica de dados únicos

- **`lib/generators.js`**: `uniqueId()` combina `Date.now()`, `exec.vu.idInTest` (único no teste inteiro), `exec.vu.iterationInInstance` (único dentro do VU) e um sufixo aleatório. A combinação nunca se repete, mesmo com centenas de VUs em paralelo.
  - `newUser()` gera nome, e-mail (`qa.perf.<id>@k6.test`) e senha únicos. Usado em `flows/purchase.flow.js` no `POST /auth/register`, que rejeita e-mail repetido com 409.
  - `newProduct()` gera nome, descrição, preço e estoque. Usado em `flows/admin.flow.js` no `POST /products`.

### 5.6 Reaproveitamento de dados de outra request

- **Token JWT** (`flows/purchase.flow.js`): o `token` retornado por `login()` (que lê `token` do JSON de `POST /auth/login`) é reaproveitado no header `Authorization: Bearer` de `POST /cart/items`, `POST /orders`, `GET /orders` e `GET /orders/:id`.
- **Token do admin gerado no `setup()`** (`flows/admin.flow.js`): `data.adminToken` é reaproveitado por todos os VUs no `POST /products`.
- **ID do produto**: o id vem da resposta de `GET /products` e é reutilizado em `GET /products/:id`, `GET /products/:id/stock` e `POST /cart/items`.
- **ID do pedido**: o `id` da resposta de `POST /orders` é reutilizado em `GET /orders/:id`.
- **ID das categorias**: lidos de `GET /categories` no `setup()` e usados para cadastrar produtos.

### 5.7 Variáveis de ambiente

- **`config/env.js`** centraliza a leitura de `__ENV` (URL, credenciais, think time, VUs, taxas, durações e limites do SLO), sempre com valor padrão. Exemplo: `k6 run -e BASE_URL=http://localhost:3000 -e TARGET_VUS=80 ...`.
- **`lib/summary.js`** lê `__ENV.REPORT_DIR` para definir a pasta dos relatórios.
- As variáveis `K6_WEB_DASHBOARD` e `K6_WEB_DASHBOARD_EXPORT` controlam o web dashboard do k6.

### 5.8 Massa de dados externa com SharedArray (Data Driven Test)

- **`lib/data.js`** carrega dois arquivos com `SharedArray` (lidos uma única vez e compartilhados em modo somente leitura entre todos os VUs):
  - `data/customers.json`: 99 clientes pré-cadastrados na API. Usado em `flows/browse.flow.js`, onde cada iteração pega um cliente diferente (`customers[exec.scenario.iterationInTest % customers.length]`) para fazer login.
  - `data/search-terms.csv`: termos de busca, categoria e faixa de preço. Convertido para objetos por um parser CSV próprio (sem depender de bibliotecas externas) e usado em `searchProducts()` nas jornadas de compra e navegação.

### 5.9 Uso da função `setup`

- Cada teste em `tests/` exporta `setup()`, que chama `prepareTestData()` em **`flows/setup.flow.js`**. Ela roda uma única vez, antes da carga:
  1. verifica a saúde da API (`GET /status`) e aborta com `fail()` se estiver fora;
  2. autentica o administrador e obtém o token;
  3. busca as categorias.
- O retorno `{ adminToken, categoryIds }` chega como parâmetro `data` na função de cada VU (`adminFlow(data)`).

### 5.10 Métricas customizadas

Definidas em **`lib/metrics.js`**:

| Métrica | Tipo | Onde é alimentada | Para quê |
|---|---|---|---|
| `app_errors` | Rate | `lib/http-client.js` (toda request) | Taxa de erros **da aplicação** (somente 5xx), com tag `endpoint`. Separa erros da API de erros provocados pelo teste (4xx), como pede o SLO |
| `login_duration` | Trend | `requests/auth.requests.js` | Tempo de autenticação |
| `checkout_duration` | Trend | `flows/purchase.flow.js` | Tempo do carrinho + criação do pedido |
| `orders_created` | Counter | `requests/orders.requests.js` | Pedidos criados com sucesso |
| `users_registered` | Counter | `requests/auth.requests.js` | Usuários cadastrados |
| `products_created` | Counter | `requests/catalog.requests.js` | Produtos cadastrados |

### 5.11 Carga com modelo fechado (usuários virtuais)

- **`tests/closed-model.test.js`**: `options.stages` (executor padrão `ramping-vus`). A carga é a **quantidade de VUs**. Cada VU só começa uma nova iteração quando termina a anterior, incluindo o think time; então, se a API fica lenta, a vazão cai junto.
- **`tests/full-load.test.js`**: cenários `compradores_modelo_fechado` (`ramping-vus`) e `administradores` (`constant-vus`).

### 5.12 Carga com modelo aberto (throughput)

- **`tests/open-model.test.js`**: executor `ramping-arrival-rate`, com `timeUnit: '1s'`. A carga é a **taxa de iterações iniciadas por segundo** (`START_RATE` → `TARGET_RATE`), independente do tempo de resposta. O k6 aloca VUs sob demanda (`preAllocatedVUs` / `maxVUs`) para manter a taxa.
- **`tests/full-load.test.js`**: cenário `navegacao_modelo_aberto`, executado em paralelo ao modelo fechado.

### 5.13 Modularização

- Separação em camadas: `config` (configuração) → `requests` (um endpoint por função, com checks) → `flows` (jornadas) → `tests` (opções de carga e cenários). `lib` concentra utilitários reaproveitáveis.
- Todas as requests passam por `lib/http-client.js`, que aplica headers, token, a tag `endpoint` e o registro de erros num único lugar.
- O mesmo fluxo é reutilizado por scripts diferentes: `purchaseFlow` no modelo fechado e no teste completo, `browseFlow` nos três.
- No `full-load.test.js`, cada cenário aponta para sua função exportada com `exec`.

---

## 6. Bônus: endpoints fora do SLO

Na execução de referência (50 VUs + 30 it/s, ~169 req/s, 19.234 requests), **4 endpoints** violaram o SLO:

| Endpoint | Violação | Medido |
|---|---|---|
| `GET /products` | Latência média | 2.353 ms |
| `GET /search/products` | Latência média | 1.966 ms |
| `POST /orders` | Erros 5xx | 88,60% |
| `GET /orders` | Erros 5xx | 73,14% |

A análise completa (requests, métricas, prints, comparação com carga leve e trechos de código) está em
[`docs/evidencias-endpoints-fora-do-slo.md`](docs/evidencias-endpoints-fora-do-slo.md) (também em PDF na mesma pasta).

Artefatos da execução de referência versionados em `reports/`:

- `reports/dashboard.html`: web dashboard do k6
- `reports/full-load-slo-report.md`: SLO por endpoint sob carga
- `reports/baseline/full-load-slo-report.md`: SLO por endpoint com carga leve (linha de base)

O relatório de SLO é regerado automaticamente a cada execução.
