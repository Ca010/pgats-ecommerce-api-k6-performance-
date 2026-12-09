# Evidência de Violação de SLOs em Teste de Carga (Bônus)

## 1. Resumo Executivo

Este relatório apresenta as evidências técnicas coletadas durante a execução da suíte de performance com **Grafana k6** (`tests/main.test.js`) contra a **E-commerce Performance Lab API** (`http://127.0.0.1:3000`).

### SLOs Definidos para Todos os Endpoints da API
- **Latência / Duração média (`avg`)**: até **400 ms**
- **Taxa de erros da aplicação**: até **1%** (erros reais do servidor `5xx`, sem contabilizar erros `4xx` induzidos por requisições inválidas)

### Resultado Geral da Execução (`tests/main.test.js`)
- **Duração total da execução**: `1m32.9s` (`2.131` iterações completas, `0` iterações descartadas)
- **Cenários combinados**:
  - `closed_user_journey` (`ramping-vus`): até 12 VUs por 40s
  - `open_throughput_load` (`ramping-arrival-rate`): rampa de 10 → 35 → 70 iterações/s por 50s (`vus_max = 54`)
- **Total de requisições HTTP**: `4.498` (`48.40 req/s`)
- **Duração média global**: `230.04 ms` | `p(90) = 810.56 ms` | `p(95) = 2007.30 ms`
- **Taxa de falha HTTP global**: `12.98%` (`584` falhas em `4.498` requisições)
- **Total de erros `5xx` do servidor (`server_5xx_errors_total`)**: `584` (`100%` das falhas registradas foram erros de aplicação HTTP `503`, comprovando **zero** falhas `4xx` causadas por massa ou payload inválido).

Foram **identificados e comprovados 4 endpoints** que violam os SLOs sob carga (2 por latência média acima de 400 ms e 2 por taxa de erro acima de 1%).

---

## 2. Quadro Comparativo de Métricas por Endpoint

| Endpoint | Requisições (`count`) | Média (`avg`) | Mediana (`med`) | `p(95)` | Máximo (`max`) | Taxa de Erro | Status SLO |
|---|---:|---:|---:|---:|---:|---:|---|
| `GET /status` | 133 | 11.10 ms | 7.39 ms | 31.09 ms | 58.39 ms | 0.00% | **OK** |
| `GET /categories` | 332 | 8.27 ms | 7.09 ms | 15.35 ms | 59.97 ms | 0.00% | **OK** |
| `GET /products/:id` | 331 | 6.96 ms | 6.27 ms | 9.72 ms | 31.89 ms | 0.00% | **OK** |
| `POST /auth/login` | 232 | 24.06 ms | 26.23 ms | 55.10 ms | 92.52 ms | 0.00% | **OK** |
| **`GET /products`** | **733** | **540.73 ms** | 806.99 ms | 819.00 ms | 844.25 ms | 0.00% | **VIOLA SLO (Latência > 400 ms)** |
| **`GET /search/products`** | **532** | **1023.72 ms** | 94.20 ms | 2017.56 ms | 2028.41 ms | 0.00% | **VIOLA SLO (Latência > 400 ms)** |
| **`POST /orders`** | **532** | 63.24 ms | 61.25 ms | 76.05 ms | 112.55 ms | **90.04%** (479/532) | **VIOLA SLO (Erros > 1%)** |
| **`GET /orders`** | **532** | 63.09 ms | 61.95 ms | 72.51 ms | 112.20 ms | **19.74%** (105/532) | **VIOLA SLO (Erros > 1%)** |

> **Observação importante:** Os endpoints `GET /status`, `GET /categories`, `GET /products/:id` e `POST /auth/login` permaneceram abaixo de `25 ms` de média e com `0.00%` de erros durante a mesma execução, isolando o problema especificamente nos 4 endpoints degradados.

---

## 3. Evidências Detalhadas dos Endpoints com Violação de SLO

### 3.1. Endpoint 1: `GET /products` — Latência Média de `540.73 ms` (SLO: `<= 400 ms`)

- **Requisição HTTP realizada pelo teste**:
  ```http
  GET http://127.0.0.1:3000/products?page=1&limit=10 HTTP/1.1
  Content-Type: application/json
  ```
- **Trecho do código fonte do teste** (`src/requests/products.js`):
  ```javascript
  export function listProducts({ page = 1, limit = 10, category = '' } = {}) {
    const queryParts = [`page=${page}`, `limit=${limit}`];
    if (category) {
      queryParts.push(`category=${encodeURIComponent(category)}`);
    }

    const res = http.get(
      `${ENV.BASE_URL}/products?${queryParts.join('&')}`,
      jsonParams(null, { endpoint: 'get_products' })
    );

    recordSloObservations(res);
    customMetrics.productsListDuration.add(res.timings.duration);
    ...
  }
  ```
- **Threshold configurado** (`src/config/options.js`):
  ```javascript
  'http_req_duration{endpoint:get_products}': [`avg<${ENV.SLO_AVG_MS}`], // avg < 400
  ```
- **Métricas registradas no `reports/summary.json`**:
  ```json
  "http_req_duration{endpoint:get_products}": {
    "values": {
      "avg": 540.7274590723055,
      "min": 55.4807,
      "med": 806.9912,
      "max": 844.2538,
      "p(90)": 815.83992,
      "p(95)": 819.00082,
      "count": 733
    },
    "thresholds": {
      "avg<400": { "ok": false }
    }
  }
  ```
- **Comportamento observado / Causa raiz**: Enquanto a taxa de requisições estava baixa (início do cenário fechado, `min = 55.48 ms`), o endpoint respondia dentro do esperado. Quando o cenário aberto elevou a carga acima de `60 req/s`, a mediana saltou para `806.99 ms` e `p(95)` para `819.00 ms`, elevando a média geral para **`540.73 ms`** (+35% acima do SLO). Na API (`src/app.js` linha 39 e `src/utils/performance.js` linha 5), o endpoint aplica o perfil `gradual-latency`, adicionando `800 ms` entre `61..100 req/s` e `2500 ms` acima de `100 req/s`.

---

### 3.2. Endpoint 2: `GET /search/products` — Latência Média de `1023.72 ms` (SLO: `<= 400 ms`)

- **Requisição HTTP realizada pelo teste** (com massa externa de `data/searchQueries.json`):
  ```http
  GET http://127.0.0.1:3000/search/products?q=notebook&minPrice=100&maxPrice=5000&page=1&limit=10&category=Computers HTTP/1.1
  Content-Type: application/json
  ```
- **Trecho do código fonte do teste** (`src/requests/products.js`):
  ```javascript
  export function searchProducts({ q, category = '', minPrice = 0, maxPrice = 10000, page = 1, limit = 10 }) {
    const queryParts = [
      `q=${encodeURIComponent(q)}`,
      `minPrice=${minPrice}`,
      `maxPrice=${maxPrice}`,
      `page=${page}`,
      `limit=${limit}`,
    ];
    if (category) {
      queryParts.push(`category=${encodeURIComponent(category)}`);
    }

    const res = http.get(
      `${ENV.BASE_URL}/search/products?${queryParts.join('&')}`,
      jsonParams(null, { endpoint: 'search_products' })
    );

    recordSloObservations(res);
    customMetrics.searchProductsDuration.add(res.timings.duration);
    ...
  }
  ```
- **Métricas registradas no `reports/summary.json`**:
  ```json
  "http_req_duration{endpoint:search_products}": {
    "values": {
      "avg": 1023.717790789473,
      "min": 55.1344,
      "med": 94.2005,
      "max": 2028.4062,
      "p(90)": 2014.75309,
      "p(95)": 2017.561985,
      "count": 532
    },
    "thresholds": {
      "avg<400": { "ok": false }
    }
  }
  ```
- **Comportamento observado / Causa raiz**: Sob carga baixa, o endpoint respondeu em `55.13 ms` (mínimo). Assim que a taxa total da API ultrapassou `60 req/s` no cenário aberto, o tempo de resposta disparou abruptamente para **`~2015 ms`** (`p(90) = 2014.75 ms`, `p(95) = 2017.56 ms`), levando a média para **`1023.72 ms`** (2,56x acima do SLO de 400 ms). Na API (`src/app.js` linha 45 e `src/utils/performance.js` linha 6), o endpoint utiliza o perfil `abrupt-latency` (`2000 ms` quando `rate > 60`).

---

### 3.3. Endpoint 3: `POST /orders` — Taxa de Erro de `90.04%` (SLO: `<= 1%`)

- **Requisição HTTP realizada pelo teste**:
  ```http
  POST http://127.0.0.1:3000/orders HTTP/1.1
  Authorization: Bearer <JWT_VALIDO_DO_USUARIO>
  Content-Type: application/json
  ```
  *(Sempre executada imediatamente após `POST /cart/items` retornar `HTTP 201`, garantindo carrinho não vazio e estoque válido).*
- **Trecho do código fonte do teste** (`src/scenarios/openLoadThroughput.js` e `src/requests/orders.js`):
  ```javascript
  // src/scenarios/openLoadThroughput.js
  const addRes = addItemToCart(token, productId, 1);
  if (addRes.status === 201) {
    createOrder(token);
  }

  // src/requests/orders.js
  export function createOrder(token) {
    const res = http.post(
      `${ENV.BASE_URL}/orders`,
      null,
      jsonParams(token, { endpoint: 'post_orders' })
    );

    recordSloObservations(res);
    customMetrics.ordersCreateDuration.add(res.timings.duration);
    const isError = res.status !== 201;
    customMetrics.ordersCreateErrorRate.add(isError ? 1 : 0);
    ...
  }
  ```
- **Métricas registradas no `reports/summary.json`**:
  ```json
  "http_req_failed{endpoint:post_orders}": {
    "values": {
      "passes": 479,
      "fails": 53,
      "rate": 0.900375939849624
    },
    "thresholds": {
      "rate<0.01": { "ok": false }
    }
  }
  ```
- **Comportamento observado / Causa raiz**: Das `532` requisições válidas de criação de pedido, **`479` retornaram erro de aplicação (`HTTP 503 - Falha temporária ao processar a solicitação`)**, resultando em **`90.04%` de falha** — 90x acima do SLO máximo de 1%. Como cada VU utiliza seu próprio usuário pré-autenticado e sempre adiciona um item com estoque disponível antes do `POST /orders`, não houve nenhum erro `400` ou `409`. Na API (`src/app.js` linha 51 e `src/utils/performance.js` linha 8), o endpoint aplica `abrupt-errors` com 90% de probabilidade de erro `503` assim que `rate > 10 req/s`.

---

### 3.4. Endpoint 4: `GET /orders` — Taxa de Erro de `19.74%` (SLO: `<= 1%`)

- **Requisição HTTP realizada pelo teste**:
  ```http
  GET http://127.0.0.1:3000/orders HTTP/1.1
  Authorization: Bearer <JWT_VALIDO_DO_USUARIO>
  Content-Type: application/json
  ```
- **Trecho do código fonte do teste** (`src/requests/orders.js`):
  ```javascript
  export function listOrders(token) {
    const res = http.get(
      `${ENV.BASE_URL}/orders`,
      jsonParams(token, { endpoint: 'get_orders' })
    );

    recordSloObservations(res);
    customMetrics.ordersListDuration.add(res.timings.duration);
    const isError = res.status !== 200;
    customMetrics.ordersListErrorRate.add(isError ? 1 : 0);
    ...
  }
  ```
- **Métricas registradas no `reports/summary.json`**:
  ```json
  "http_req_failed{endpoint:get_orders}": {
    "values": {
      "passes": 105,
      "fails": 427,
      "rate": 0.19736842105263158
    },
    "thresholds": {
      "rate<0.01": { "ok": false }
    }
  }
  ```
- **Comportamento observado / Causa raiz**: Das `532` consultas válidas ao histórico de pedidos, **`105` falharam com `HTTP 503`**, totalizando **`19.74%` de taxa de erro** (~20x acima do SLO de 1%). Na API (`src/app.js` linha 52 e `src/utils/performance.js` linha 7), o endpoint aplica `gradual-errors`, introduzindo 15% de erro acima de `30 req/s`, 30% acima de `60 req/s` e 80% acima de `100 req/s`.

---

## 4. Evidência Bruta da Execução (Log do Terminal k6)

Saída impressa diretamente pelo k6 ao final da execução de `tests/main.test.js`:

```text
====================================================================
 RESUMO DA EXECUÇÃO DE PERFORMANCE - E-COMMERCE API (K6)
====================================================================
Total de Requisições HTTP : 4498 (48.40 req/s)
Duração Global (ms)       : avg=230.04 | med=57.04 | p(90)=810.56 | p(95)=2007.30 | max=2028.41
Taxa de Falha HTTP Global : 12.98% (584 falhas / 4498 reqs)
Checks                    : 86.50% aprovados (7483 ok / 1168 falhas)
--------------------------------------------------------------------
 MÉTRICAS POR ENDPOINT (SLO: avg <= 400ms | erros <= 1%)
--------------------------------------------------------------------
[OK       ] get_status           | count=  133 | avg=   11.10 ms | p95=   31.09 ms | err=  0.00%
[OK       ] get_categories       | count=  332 | avg=    8.27 ms | p95=   15.35 ms | err=  0.00%
[OK       ] get_product_detail   | count=  331 | avg=    6.96 ms | p95=    9.72 ms | err=  0.00%
[VIOLA SLO] get_products         | count=  733 | avg=  540.73 ms | p95=  819.00 ms | err=  0.00%
[VIOLA SLO] search_products      | count=  532 | avg= 1023.72 ms | p95= 2017.56 ms | err=  0.00%
[VIOLA SLO] post_orders          | count=  532 | avg=   63.24 ms | p95=   76.05 ms | err= 90.04%
[VIOLA SLO] get_orders           | count=  532 | avg=   63.09 ms | p95=   72.51 ms | err= 19.74%
====================================================================

time="2026-12-08T21:07:47-03:00" level=error msg="thresholds on metrics 'application_error_rate, http_req_duration{endpoint:get_products}, http_req_duration{endpoint:search_products}, http_req_failed, http_req_failed{endpoint:get_orders}, http_req_failed{endpoint:post_orders}, slo_latency_breach_rate' have been crossed"
```

### Artefatos Complementares no Repositório
- **Web Dashboard HTML da execução**: [`reports/k6-web-dashboard.html`](../reports/k6-web-dashboard.html)
- **Métricas completas em JSON**: [`reports/summary.json`](../reports/summary.json)
