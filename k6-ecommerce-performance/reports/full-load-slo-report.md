# Relatório de SLO por endpoint (full-load)

SLO: latência média <= 400 ms | erros da aplicação (5xx) <= 1%

| Endpoint | Requests | Média (ms) | p95 (ms) | Erros 5xx | Latência | Erros |
|---|---:|---:|---:|---:|:---:|:---:|
| POST /auth/register | 430 | 30.39 | 60.82 | 0.00% | OK | OK |
| POST /auth/login | 2964 | 8.88 | 28.21 | 0.00% | OK | OK |
| GET /categories | 2534 | 2.33 | 22.01 | 0.00% | OK | OK |
| GET /products | 2963 | 2353.40 | 2523.98 | 0.00% | FORA DO SLO | OK |
| GET /search/products | 2963 | 1966.05 | 2024.20 | 0.00% | FORA DO SLO | OK |
| GET /products/:id | 3020 | 2.06 | 7.11 | 0.00% | OK | OK |
| GET /products/:id/stock | 430 | 1.87 | 20.92 | 0.00% | OK | OK |
| POST /products | 57 | 6.87 | 28.88 | 0.00% | OK | OK |
| POST /cart/items | 430 | 3.91 | 21.23 | 0.00% | OK | OK |
| POST /orders | 430 | 55.06 | 73.94 | 88.60% | OK | FORA DO SLO |
| GET /orders | 2963 | 54.95 | 74.26 | 73.14% | OK | FORA DO SLO |
| GET /orders/:id | 49 | 2.41 | 15.01 | 0.00% | OK | OK |

Endpoints fora do SLO: GET /products, GET /search/products, POST /orders, GET /orders
