# Evidência de Violação de SLOs em Teste de Carga (Bônus)

## 1. Resumo da Execução

Este documento reúne as evidências coletadas durante a execução de `tests/main.test.js` contra a **E-commerce Performance Lab API** (`http://127.0.0.1:3000`), utilizando **Grafana k6**.

### SLOs Esperados
- **Latência média (`avg`)**: até **400 ms**
- **Taxa de erros da aplicação**: até **1%** (apenas erros da aplicação `5xx`, sem contar `4xx` causados por requisições inválidas)

### Números Gerais da Execução
- **Duração total**: `1m32.3s` (`2.096` iterações completas, `0` descartadas, pico de `47` VUs ativos)
- **Total de requisições HTTP**: `5.330` (`57.75 req/s`)
- **Duração média global**: `215.07 ms` | `p(90) = 810.02 ms` | `p(95) = 2.00 s`
- **Taxa de falha HTTP (`http_req_failed`)**: `10.58%` (`564` falhas em `5.330` requisições)
- **Taxa de erro da aplicação (`taxa_erro_aplicacao`)**: `10.58%` (`564` erros `5xx` em `5.330` requisições) — confirmando que **100% das falhas foram erros `503` do servidor**, com **0 erros `4xx`** originados pelo script de teste.

---

## 2. Endpoints que Violaram o SLO

| Endpoint | Tag no k6 | Requisições | Média (`avg`) | `p(95)` | Taxa de Erro | Threshold Reprovado |
|---|---|---:|---:|---:|---:|---|
| **`GET /products`** | `get_products` | 698 | **619.06 ms** | 820.75 ms | 0.00% | `http_req_duration{endpoint:get_products}` (`avg<400`) |
| **`GET /search/products`** | `search_products` | 497 | **1.25 s** | 2.02 s | 0.00% | `http_req_duration{endpoint:search_products}` (`avg<400`) |
| **`POST /orders`** | `post_orders` | 497 | 62.42 ms | 74.27 ms | **86.92%** (432/497) | `http_req_failed{endpoint:post_orders}` (`rate<0.01`) |
| **`GET /orders`** | `get_orders` | 497 | 63.05 ms | 74.88 ms | **26.55%** (132/497) | `http_req_failed{endpoint:get_orders}` (`rate<0.01`) |

Os demais 21 endpoints da API mantiveram `0.00%` de erro e média abaixo de `31 ms` na mesma execução.

---

## 3. Detalhamento por Endpoint Problemático

### 3.1. `GET /products` — Latência média de `619.06 ms` (SLO ≤ 400 ms)

- **Request realizada**:
  ```http
  GET http://127.0.0.1:3000/products?page=1&limit=10
  Content-Type: application/json
  ```
- **Trecho do teste (`src/requests/products.js`)**:
  ```javascript
  export function listarProdutos(page = 1, limit = 10) {
    const { res, body } = enviarRequisicao('GET', `/products?page=${page}&limit=${limit}`, null, null, 'get_products');
    ...
  ```
- **Saída do k6**:
  ```text
  { endpoint:get_products } : avg=619.06ms min=58.09ms med=807.52ms max=2.51s p(90)=817.92ms p(95)=820.75ms count=698
  ✗ 'avg<400' avg=619.06ms
  ```
- **Análise**: Sob carga baixa responde em `58.09 ms`, mas quando o cenário aberto (`ramping-arrival-rate`) eleva o throughput acima de 60 req/s, a latência sobe para a faixa de `800 ms` a `2.51 s` (perfil `gradual-latency` em `src/utils/performance.js` da API).

---

### 3.2. `GET /search/products` — Latência média de `1.25 s` (SLO ≤ 400 ms)

- **Request realizada** (usando a massa de `data/searchQueries.json`):
  ```http
  GET http://127.0.0.1:3000/search/products?q=notebook&minPrice=100&maxPrice=5000&page=1&limit=10&category=Computers
  Content-Type: application/json
  ```
- **Trecho do teste (`src/requests/products.js`)**:
  ```javascript
  export function buscarProdutos({ q, category = '', minPrice = 0, maxPrice = 10000, page = 1, limit = 10 }) {
    let path = `/search/products?q=${encodeURIComponent(q)}&minPrice=${minPrice}&maxPrice=${maxPrice}&page=${page}&limit=${limit}`;
    if (category) {
      path += `&category=${encodeURIComponent(category)}`;
    }
    const { res, body } = enviarRequisicao('GET', path, null, null, 'search_products');
    ...
  ```
- **Saída do k6**:
  ```text
  { endpoint:search_products } : avg=1.25s min=54.74ms med=2s max=2.03s p(90)=2.02s p(95)=2.02s count=497
  ✗ 'avg<400' avg=1.25s
  ```
- **Análise**: Responde em `54.74 ms` em baixa carga e salta bruscamente para `2.00 s` assim que a taxa da API ultrapassa 60 req/s (perfil `abrupt-latency` em `src/utils/performance.js`).

---

### 3.3. `POST /orders` — Taxa de erro de `86.92%` (SLO ≤ 1%)

- **Request realizada** (sempre após `POST /cart/items` retornar `201`):
  ```http
  POST http://127.0.0.1:3000/orders
  Authorization: Bearer <TOKEN_JWT>
  Content-Type: application/json
  ```
- **Trecho do teste (`src/scenarios/openLoadThroughput.js` e `src/requests/orders.js`)**:
  ```javascript
  const resAdd = adicionarItemCarrinho(token, produtoId, 1);
  if (resAdd.status === 201) {
    criarPedido(token);
  }
  ```
- **Saída do k6**:
  ```text
  ✗ POST /orders retornou 201 -> 13% — ✓ 65 / ✗ 432
  { endpoint:post_orders } : 86.92% 432 out of 497
  ✗ 'rate<0.01' rate=86.92%
  ```
- **Análise**: Das `497` tentativas válidas de criação de pedido, `432` falharam com `HTTP 503` (perfil `abrupt-errors` da API, que passa a falhar 90% das chamadas quando `rate > 10 req/s`).

---

### 3.4. `GET /orders` — Taxa de erro de `26.55%` (SLO ≤ 1%)

- **Request realizada**:
  ```http
  GET http://127.0.0.1:3000/orders
  Authorization: Bearer <TOKEN_JWT>
  Content-Type: application/json
  ```
- **Trecho do teste (`src/requests/orders.js`)**:
  ```javascript
  export function listarPedidos(token) {
    const { res, body } = enviarRequisicao('GET', '/orders', null, token, 'get_orders');
    ...
  ```
- **Saída do k6**:
  ```text
  ✗ GET /orders retornou 200 -> 73% — ✓ 365 / ✗ 132
  { endpoint:get_orders } : 26.55% 132 out of 497
  ✗ 'rate<0.01' rate=26.55%
  ```
- **Análise**: Das `497` consultas ao histórico de pedidos, `132` retornaram `HTTP 503` conforme o aumento do throughput (perfil `gradual-errors` da API acima de 30 req/s).

---

## 4. Prints do Web Dashboard (Evidência Visual)

### Visão Geral e Curvas de Carga / Degradação

![Visão geral do Web Dashboard do k6](./prints/dashboard-overview.png)

### Tabela de Resumo Global (`Summary`)

![Resumo de métricas no Web Dashboard do k6](./prints/dashboard-summary.png)

---

## 5. Saída dos Thresholds no Terminal do k6

```text
  █ THRESHOLDS

    http_req_duration
    ✓ 'avg<400' avg=215.07ms
      {endpoint:get_products}   ✗ 'avg<400' avg=619.06ms
      {endpoint:search_products} ✗ 'avg<400' avg=1.25s

    http_req_failed
    ✗ 'rate<0.01' rate=10.58%
      {endpoint:get_orders}     ✗ 'rate<0.01' rate=26.55%
      {endpoint:post_orders}    ✗ 'rate<0.01' rate=86.92%

    taxa_erro_aplicacao
    ✗ 'rate<0.01' rate=10.58%

    tempo_fluxo_checkout
    ✓ 'p(95)<2000' p(95)=222ms

time="2026-12-12T16:57:03-03:00" level=error msg="thresholds on metrics 'http_req_duration{endpoint:get_products}, http_req_duration{endpoint:search_products}, http_req_failed, http_req_failed{endpoint:get_orders}, http_req_failed{endpoint:post_orders}, taxa_erro_aplicacao' have been crossed"
```

Os arquivos completos da execução estão em [`reports/k6-web-dashboard.html`](../reports/k6-web-dashboard.html) e [`reports/summary.json`](../reports/summary.json).
