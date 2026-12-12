# Testes de Performance com k6 — E-commerce API

Projeto de testes de performance automatizados usando **Grafana k6** para avaliar a **E-commerce Performance Lab API** (`ecommerce_performance_lab_api-main`).

---

## Estrutura do Projeto

```text
ecommerce-k6-performance-tests/
├── data/
│   ├── users.json                  # Usuários pré-cadastrados (Data-Driven)
│   └── searchQueries.json          # Termos e filtros de busca (Data-Driven)
├── docs/
│   └── BONUS_SLO_EVIDENCE.md       # Relatório detalhado das violações de SLO
├── reports/
│   ├── k6-web-dashboard.html       # Web Dashboard HTML gerado pelo k6
│   └── summary.json                # Resumo completo das métricas em JSON
├── src/
│   ├── config/
│   │   ├── env.js                  # Variáveis de ambiente (__ENV)
│   │   └── options.js              # Scenarios (fechado/aberto), stages e thresholds
│   ├── data/
│   │   └── dataLoader.js           # Leitura dos JSONs com SharedArray
│   ├── metrics/
│   │   └── customMetrics.js        # Métricas customizadas (Trend, Rate, Counter, Gauge)
│   ├── requests/
│   │   ├── auth.js                 # /auth/register, /auth/login, /auth/me
│   │   ├── cart.js                 # /cart, /cart/items, /cart/items/:productId
│   │   ├── categories.js           # /categories, /categories/:id
│   │   ├── orders.js               # /orders, /orders/:id, /orders/:id/status
│   │   ├── products.js             # /products, /products/:id, /products/:id/stock, /search/products
│   │   ├── status.js               # /status
│   │   └── users.js                # /users/me
│   ├── scenarios/
│   │   ├── closedLoadJourney.js    # Fluxo completo com modelo fechado (ramping-vus)
│   │   └── openLoadThroughput.js   # Carga por vazão com modelo aberto (ramping-arrival-rate)
│   └── utils/
│       ├── dataGenerator.js        # Geração de dados únicos (usuário, categoria e produto)
│       └── helpers.js              # Envio de requisições HTTP e think time (sleep)
└── tests/
    └── main.test.js                # Arquivo principal com setup e execução dos cenários
```

---

## Como Instalar e Executar

### 1. Pré-requisitos
- **Node.js 18+** e **npm** (para rodar a API)
- **Grafana k6** instalado (`winget install k6 --source winget` no Windows ou conforme [documentação oficial](https://k6.io/docs/get-started/installation/))

### 2. Subir a API de E-commerce

Na pasta `ecommerce_performance_lab_api-main`:

```bash
npm install
npm start
```

A API sobe em `http://localhost:3000` (ou `http://127.0.0.1:3000`).

### 3. Rodar o Teste de Performance com k6

Na pasta `ecommerce-k6-performance-tests`:

**Execução padrão:**
```bash
k6 run tests/main.test.js
```

**Passando variáveis de ambiente via `-e`:**
```bash
k6 run -e BASE_URL=http://127.0.0.1:3000 -e ADMIN_EMAIL=admin@ecommerce.local -e ADMIN_PASSWORD=123456 -e VUS=12 -e THROUGHPUT=70 tests/main.test.js
```

**Gerando o Web Dashboard HTML e o JSON de métricas (PowerShell):**
```powershell
$env:K6_WEB_DASHBOARD="true"
$env:K6_WEB_DASHBOARD_EXPORT="reports/k6-web-dashboard.html"
k6 run -e BASE_URL=http://127.0.0.1:3000 --summary-export=reports/summary.json tests/main.test.js
```

**No Linux/macOS (Bash):**
```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/k6-web-dashboard.html \
  k6 run -e BASE_URL=http://127.0.0.1:3000 --summary-export=reports/summary.json tests/main.test.js
```

> **Obs.:** Como o teste força carga suficiente para auditar os SLOs da API, o k6 encerra com código `99` quando os thresholds dos endpoints com degradação são violados, gerando o arquivo `reports/k6-web-dashboard.html` normalmente.

### Variáveis de Ambiente

| Variável | Valor padrão | O que configura |
|---|---|---|
| `BASE_URL` | `http://127.0.0.1:3000` | URL base da API |
| `ADMIN_EMAIL` | `admin@ecommerce.local` | E-mail do admin usado no `setup()` |
| `ADMIN_PASSWORD` | `123456` | Senha do admin usada no `setup()` |
| `VUS` | `12` | Quantidade máxima de VUs no cenário de modelo fechado |
| `THROUGHPUT` | `70` | Taxa de pico (iterações/s) no cenário de modelo aberto |

---

## Onde Cada Conceito Obrigatório Foi Aplicado

1. **Ramp-up e ramp-down com `stages`**
   - **Onde:** `src/config/options.js` (`scenarios.carga_fechada_usuarios.stages` e `scenarios.carga_aberta_throughput.stages`).
   - **Como:** Os dois cenários sobem a carga gradualmente, mantêm um platô de sustentação e reduzem até `target: 0`.

2. **Think time com `sleep()`**
   - **Onde:** `src/utils/helpers.js` (função `thinkTime`) e `src/scenarios/closedLoadJourney.js` (chamadas entre os blocos de autenticação, catálogo e checkout).
   - **Como:** Pausa aleatória com `sleep()` entre ações do usuário para simular tempo de navegação real.

3. **Checks**
   - **Onde:** Todos os arquivos de `src/requests/` (`auth.js`, `users.js`, `categories.js`, `products.js`, `cart.js`, `orders.js`, `status.js`).
   - **Como:** Uso de `check(res, { ... })` para validar os status HTTP esperados (`200`, `201`, `204`) e os campos principais do JSON de resposta.

4. **Thresholds**
   - **Onde:** `src/config/options.js` (objeto `thresholds`).
   - **Como:** Define critérios globais (`http_req_duration: ['avg<400']`, `http_req_failed: ['rate<0.01']`), critérios por tag `{endpoint:...}` para cada um dos 25 endpoints e thresholds para métricas customizadas (`taxa_erro_aplicacao` e `tempo_fluxo_checkout`).

5. **Dados dinâmicos e únicos nos cadastros**
   - **Onde:** `src/utils/dataGenerator.js` (funções `gerarUsuarioUnico`, `gerarCategoriaUnica` e `gerarProdutoUnico`) e `src/scenarios/closedLoadJourney.js`.
   - **Como:** Combina `__VU`, `__ITER`, `Date.now()` e texto aleatório para garantir e-mails e nomes únicos em `POST /auth/register`, `POST /categories` e `POST /products`.

6. **Reaproveitamento de dados entre requests**
   - **Onde:** `src/scenarios/closedLoadJourney.js`, `src/scenarios/openLoadThroughput.js` e `tests/main.test.js`.
   - **Como:** O token JWT retornado em `fazerLogin()` (`POST /auth/login`) é enviado no header `Authorization: Bearer` das rotas autenticadas; o `id` retornado em `listarProdutos()` é reutilizado em `consultarProdutoPorId()`, `consultarEstoqueProduto()` e `adicionarItemCarrinho()`; o `order.id` de `criarPedido()` é usado em `consultarPedidoPorId()` e `atualizarStatusPedido()`; e o `id` criado em `criarProduto()` é atualizado e removido em `atualizarProduto()` e `removerProduto()`.

7. **Variáveis de ambiente com `__ENV`**
   - **Onde:** `src/config/env.js` (objeto `ENV`).
   - **Como:** Lê `__ENV.BASE_URL`, `__ENV.ADMIN_EMAIL`, `__ENV.ADMIN_PASSWORD`, `__ENV.VUS` e `__ENV.THROUGHPUT`, com valores padrão caso não sejam passados via `-e`.

8. **Massa de dados externa com `SharedArray` (Data-Driven)**
   - **Onde:** `data/users.json`, `data/searchQueries.json` e `src/data/dataLoader.js` (`massaUsuarios` e `massaBuscas`).
   - **Como:** Carrega os dois arquivos JSON com `new SharedArray(...)` usando `open()` para compartilhar os dados entre todas as VUs.

9. **Função `setup()`**
   - **Onde:** `tests/main.test.js` (`export function setup()`).
   - **Como:** Verifica `GET /status`, autentica o usuário admin e os usuários do `SharedArray` (`users.json`), busca categorias e produtos iniciais e repassa o objeto `data` aos cenários.

10. **Métricas customizadas (`Trend`, `Counter`, `Rate`, `Gauge`)**
    - **Onde:** `src/metrics/customMetrics.js` (`metricasCustomizadas`), alimentadas em `src/utils/helpers.js`, `src/requests/auth.js`, `src/requests/orders.js`, `src/requests/products.js` e `src/scenarios/closedLoadJourney.js`.
    - **Como:** `tempo_fluxo_checkout` (`Trend`), `taxa_erro_aplicacao` (`Rate` para erros `5xx`), `cadastros_realizados` e `pedidos_criados` (`Counter`), e `total_produtos_catalogo` (`Gauge`).

11. **Modelo fechado (baseado em VUs)**
    - **Onde:** `src/config/options.js` (cenário `carga_fechada_usuarios` com `executor: 'ramping-vus'`) e `src/scenarios/closedLoadJourney.js`.
    - **Como:** Sobe até 12 VUs simultâneos percorrendo o fluxo completo de cadastro, navegação, gestão admin e checkout.

12. **Modelo aberto (baseado em vazão / throughput)**
    - **Onde:** `src/config/options.js` (cenário `carga_aberta_throughput` com `executor: 'ramping-arrival-rate'`) e `src/scenarios/openLoadThroughput.js`.
    - **Como:** Controla a taxa de chegada de iterações por segundo (`10 -> 35 -> 70 -> 0 iters/s`) com `preAllocatedVUs: 50` e `maxVUs: 95`.

13. **Modularização**
    - **Onde:** Separação em `src/config/` (configurações), `src/data/` (leitura de massa), `src/metrics/` (métricas), `src/requests/` (chamadas por recurso da API), `src/scenarios/` (cenários de carga), `src/utils/` (helpers) e `tests/main.test.js` (orquestração).

---

## Bônus — Análise de SLO por Endpoint

**SLO esperado para toda a API:**
- Latência média (`avg`) de até **400 ms**
- Taxa de erros da aplicação de até **1%** (sem considerar erros 4xx causados por requisições inválidas)

Todos os **25 endpoints** da API foram executados em uma única rodada (`5.330` requisições HTTP, `57.75 req/s`, `2.096` iterações completas, `0` iterações descartadas). Todas as `564` falhas registradas ocorreram com código `HTTP 503` (confirmado por `taxa_erro_aplicacao = 10.58%`, idêntico a `http_req_failed = 10.58%`), sem nenhum erro 4xx de cliente.

### Endpoints que violaram o SLO

| Endpoint | Requisições | Latência média (`avg`) | `p(95)` | Taxa de erro | Motivo da violação |
|---|---:|---:|---:|---:|---|
| **`GET /products`** | 698 | **619.06 ms** | 820.75 ms | 0.00% | Latência média acima de 400 ms |
| **`GET /search/products`** | 497 | **1.25 s (1250 ms)** | 2.02 s | 0.00% | Latência média acima de 400 ms |
| **`POST /orders`** | 497 | 62.42 ms | 74.27 ms | **86.92%** (432/497) | Taxa de erros da aplicação acima de 1% |
| **`GET /orders`** | 497 | 63.05 ms | 74.88 ms | **26.55%** (132/497) | Taxa de erros da aplicação acima de 1% |

### Demais endpoints testados (dentro do SLO)

Todos os outros 21 endpoints passaram nos thresholds de latência (`avg < 400ms`) e taxa de erro (`rate < 0.01`) durante a mesma execução:

- `GET /status` (`98` reqs): `avg = 9.73 ms`, `erro = 0.00%`
- `POST /auth/register` (`131` reqs): `avg = 30.52 ms`, `erro = 0.00%`
- `POST /auth/login` (`152` reqs): `avg = 23.97 ms`, `erro = 0.00%`
- `GET /auth/me` (`97` reqs): `avg = 6.15 ms`, `erro = 0.00%`
- `GET /users/me` (`97` reqs): `avg = 6.42 ms`, `erro = 0.00%`
- `PATCH /users/me` (`97` reqs): `avg = 5.54 ms`, `erro = 0.00%`
- `GET /categories` (`297` reqs): `avg = 9.26 ms`, `erro = 0.00%`
- `POST /categories` (`97` reqs): `avg = 9.39 ms`, `erro = 0.00%`
- `GET /categories/:id` (`97` reqs): `avg = 7.81 ms`, `erro = 0.00%`
- `POST /products` (`97` reqs): `avg = 7.77 ms`, `erro = 0.00%`
- `GET /products/:id` (`296` reqs): `avg = 6.11 ms`, `erro = 0.00%`
- `PATCH /products/:id` (`97` reqs): `avg = 5.03 ms`, `erro = 0.00%`
- `DELETE /products/:id` (`97` reqs): `avg = 3.92 ms`, `erro = 0.00%`
- `GET /products/:id/stock` (`296` reqs): `avg = 4.94 ms`, `erro = 0.00%`
- `GET /cart` (`97` reqs): `avg = 5.36 ms`, `erro = 0.00%`
- `POST /cart/items` (`691` reqs): `avg = 10.77 ms`, `erro = 0.00%`
- `PATCH /cart/items/:productId` (`97` reqs): `avg = 5.39 ms`, `erro = 0.00%`
- `DELETE /cart/items/:productId` (`97` reqs): `avg = 2.91 ms`, `erro = 0.00%`
- `DELETE /cart` (`97` reqs): `avg = 2.65 ms`, `erro = 0.00%`
- `GET /orders/:id` (`8` reqs): `avg = 8.35 ms`, `erro = 0.00%`
- `PATCH /orders/:id/status` (`8` reqs): `avg = 7.00 ms`, `erro = 0.00%`

As evidências detalhadas, trechos de código, requisições realizadas e análise de causa raiz estão em [`docs/BONUS_SLO_EVIDENCE.md`](./docs/BONUS_SLO_EVIDENCE.md) e no dashboard HTML [`reports/k6-web-dashboard.html`](./reports/k6-web-dashboard.html).
