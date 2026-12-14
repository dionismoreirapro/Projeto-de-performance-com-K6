# Relatório de SLO por endpoint (full-load)

SLO: latência média <= 400 ms | erros da aplicação (5xx) <= 1%

| Endpoint | Requests | Média (ms) | p95 (ms) | Erros 5xx | Latência | Erros |
|---|---:|---:|---:|---:|:---:|:---:|
| POST /auth/register | 18 | 23.19 | 25.38 | 0.00% | OK | OK |
| POST /auth/login | 73 | 8.38 | 23.82 | 0.00% | OK | OK |
| GET /categories | 55 | 0.85 | 0.63 | 0.00% | OK | OK |
| GET /products | 72 | 51.22 | 51.66 | 0.00% | OK | OK |
| GET /search/products | 72 | 51.14 | 51.71 | 0.00% | OK | OK |
| GET /products/:id | 111 | 0.94 | 1.31 | 0.00% | OK | OK |
| GET /products/:id/stock | 18 | 0.44 | 0.77 | 0.00% | OK | OK |
| POST /products | 39 | 2.74 | 17.13 | 0.00% | OK | OK |
| POST /cart/items | 18 | 1.77 | 4.15 | 0.00% | OK | OK |
| POST /orders | 18 | 51.56 | 53.00 | 50.00% | OK | FORA DO SLO |
| GET /orders | 72 | 51.20 | 51.88 | 0.00% | OK | OK |
| GET /orders/:id | 9 | 0.74 | 0.91 | 0.00% | OK | OK |

Endpoints fora do SLO: POST /orders
