# E-commerce Performance Lab — Testes de Performance com Grafana k6

Projeto modular de testes de performance automatizados com **Grafana k6** para a **E-commerce Performance Lab API** (`ecommerce_performance_lab_api-main`).

---

## Estrutura Modular do Projeto

```text
ecommerce-k6-performance-tests/
├── README.md
├── data/
│   ├── users.json                  # Massa de usuários pré-cadastrados (Data-Driven)
│   └── searchQueries.json          # Massa de filtros de busca de produtos (Data-Driven)
├── docs/
│   └── BONUS_SLO_EVIDENCE.md       # Relatório de investigação e evidências de violação de SLO
├── reports/
│   ├── k6-web-dashboard.html       # Relatório HTML do Web Dashboard do k6
│   └── summary.json                # Sumário estruturado da execução
├── src/
│   ├── config/
│   │   ├── env.js                  # Leitura de variáveis de ambiente (__ENV)
│   │   └── options.js              # Scenarios (fechado + aberto), stages e thresholds
│   ├── data/
│   │   └── dataLoader.js           # Carregamento via SharedArray
│   ├── metrics/
│   │   └── customMetrics.js        # Métricas customizadas (Trend, Rate, Counter, Gauge)
│   ├── requests/
│   │   ├── auth.js                 # POST /auth/register, POST /auth/login, GET /auth/me
│   │   ├── cart.js                 # GET /cart, POST /cart/items, DELETE /cart
│   │   ├── categories.js           # GET /categories, GET /categories/:id
│   │   ├── orders.js               # POST /orders, GET /orders, GET /orders/:id
│   │   ├── products.js             # GET /products, GET /search/products, GET /products/:id, stock
│   │   └── status.js               # GET /status
│   ├── scenarios/
│   │   ├── closedLoadJourney.js    # Cenário com modelo fechado (ramping-vus)
│   │   └── openLoadThroughput.js   # Cenário com modelo aberto (ramping-arrival-rate)
│   └── utils/
│       ├── dataGenerator.js        # Geração dinâmica de dados únicos
│       ├── helpers.js              # Think time (sleep), headers, coleta de SLO
│       └── summaryFormatter.js     # Formatação do resumo no terminal
└── tests/
    ├── main.test.js                # Suíte principal (setup, cenários fechado/aberto, teardown)
    └── smoke.test.js               # Smoke test rápido (1 VU, 1 iteração)
```

---

## Onde Cada Conceito Obrigatório Foi Aplicado

| Conceito | Onde foi aplicado no código | Explicação |
|---|---|---|
| **Ramp-up e Ramp-down (`stages`)** | `src/config/options.js` (`scenarios.closed_user_journey.stages` e `scenarios.open_throughput_load.stages`) | Define estágios progressivos de subida de carga (ramp-up), sustentação em platô e desaceleração gradual até zero (ramp-down). |
| **Think Time (`sleep`)** | `src/utils/helpers.js` (`thinkTime`) e `src/scenarios/closedLoadJourney.js` | Simula pausas humanas aleatórias entre etapas da jornada (login, navegação no catálogo e checkout) usando `sleep()` do módulo `k6`. |
| **Checks** | Todos os módulos em `src/requests/*.js` (`status.js`, `auth.js`, `categories.js`, `products.js`, `cart.js`, `orders.js`) | Utiliza `check(res, { ... })` para validar códigos de status HTTP e estrutura dos payloads JSON retornados sem abortar a execução. |
| **Thresholds** | `src/config/options.js` (`options.thresholds`) | Configura critérios objetivos de aprovação/reprovação (SLO global `avg<400` e `rate<0.01`, thresholds por tag `{endpoint:...}` e em métricas customizadas). |
| **Geração dinâmica de dados únicos** | `src/utils/dataGenerator.js` (`generateUniqueUser`, `generateUniqueProduct`) e `src/scenarios/closedLoadJourney.js` | Gera e-mails e nomes garantidamente únicos combinando `__VU`, `__ITER`, `Date.now()` e sufixo aleatório para cadastros em `POST /auth/register` sem colisão (`409`). |
| **Reaproveitamento de dados de outra request** | `src/scenarios/closedLoadJourney.js`, `src/scenarios/openLoadThroughput.js` e `tests/main.test.js` | Extrai o JWT retornado em `POST /auth/login` e envia no header `Authorization: Bearer <token>` nas rotas protegidas; reutiliza também `productId` obtido de `GET /products` em `GET /products/:id` e `POST /cart/items`, e `order.id` de `POST /orders` em `GET /orders/:id`. |
| **Variáveis de ambiente** | `src/config/env.js` (`__ENV.BASE_URL`, `__ENV.ADMIN_EMAIL`, `__ENV.SLO_AVG_MS`, etc.) | Permite sobrescrever URL base, credenciais, SLOs e parâmetros de carga via flag `-e CHAVE=VALOR` na linha de comando. |
| **Massa externa com `SharedArray` (Data-Driven)** | `data/users.json`, `data/searchQueries.json` e `src/data/dataLoader.js` | Carrega os arquivos JSON externos uma única vez na memória compartilhada entre todas as VUs usando `new SharedArray(...)` de `k6/data`. |
| **Uso da função `setup`** | `tests/main.test.js` (`export function setup()`) e `tests/smoke.test.js` | Executa antes das VUs iniciarem: valida `/status`, autentica admin e os usuários do `SharedArray`, consulta catálogo inicial e compartilha `data` com os cenários. |
| **Criação de métricas customizadas** | `src/metrics/customMetrics.js` + registros em `src/requests/*.js` e `src/utils/helpers.js` | Cria e alimenta métricas dos 4 tipos do k6: `Trend` (duração por endpoint e jornada de checkout), `Rate` (`application_error_rate`, `slo_latency_breach_rate`, taxas por endpoint), `Counter` (`users_registered_total`, `orders_created_total`, `server_5xx_errors_total`) e `Gauge` (`catalog_products_count`). |
| **Carga com modelo fechado** | `src/config/options.js` (`closed_user_journey` com `executor: 'ramping-vus'`) e `src/scenarios/closedLoadJourney.js` | Carga baseada em quantidade de Usuários Virtuais (VUs) executando a jornada completa com think time (0 → 12 VUs → 0). |
| **Carga com modelo aberto** | `src/config/options.js` (`open_throughput_load` com `executor: 'ramping-arrival-rate'`) e `src/scenarios/openLoadThroughput.js` | Carga baseada em taxa de chegada / throughput constante ou em rampa (`10 → 35 → 70 → 0` iterações/s) com `preAllocatedVUs` e `maxVUs`. |
| **Modularização de testes** | Todo o diretório `src/` (`config`, `data`, `metrics`, `requests`, `scenarios`, `utils`) importado por `tests/*.test.js` | Separação clara de responsabilidades usando ES Modules (`import` / `export`), facilitando manutenção e reuso entre suítes (`smoke.test.js` e `main.test.js`). |

---

## Pré-requisitos e Execução

### 1. Subir a API de E-commerce

Na pasta `../ecommerce_performance_lab_api-main`:

```bash
npm install
npm start
```

A API ficará disponível em `http://localhost:3000`.

### 2. Executar o Smoke Test (validação rápida)

```bash
k6 run tests/smoke.test.js
```

### 3. Executar a Suíte Principal e Gerar o Web Dashboard HTML

No **PowerShell** (Windows):

```powershell
$env:K6_WEB_DASHBOARD="true"
$env:K6_WEB_DASHBOARD_EXPORT="reports/k6-web-dashboard.html"
k6 run -e BASE_URL=http://localhost:3000 tests/main.test.js
```

No **Bash / Linux / macOS**:

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/k6-web-dashboard.html \
  k6 run -e BASE_URL=http://localhost:3000 tests/main.test.js
```

> **Observação:** Como a suíte principal eleva o throughput propositalmente para auditar os SLOs da API (média ≤ 400 ms e erros ≤ 1%), o k6 encerrará com código `99` quando os thresholds dos endpoints degradados forem violados, gerando normalmente os arquivos `reports/k6-web-dashboard.html` e `reports/summary.json`.

---

## Variáveis de Ambiente Disponíveis

| Variável | Padrão | Descrição |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | URL base da API alvo |
| `ADMIN_EMAIL` | `admin@ecommerce.local` | E-mail do administrador usado no `setup()` |
| `ADMIN_PASSWORD` | `123456` | Senha do administrador usada no `setup()` |
| `SLO_AVG_MS` | `400` | SLO máximo de duração média por endpoint (ms) |
| `SLO_ERROR_RATE` | `0.01` | SLO máximo de taxa de erro (0.01 = 1%) |
| `CLOSED_MAX_VUS` | `12` | VUs de pico no cenário fechado (`ramping-vus`) |
| `OPEN_PEAK_RATE` | `70` | Taxa de pico (iterações/s) no cenário aberto (`ramping-arrival-rate`) |
| `THINK_TIME_MIN` | `0.5` | Think time mínimo (segundos) |
| `THINK_TIME_MAX` | `1.5` | Think time máximo (segundos) |

---

## Bônus — Investigação de SLOs

Os detalhes completos dos endpoints que violaram os SLOs esperados (`avg > 400ms` e/ou `erros > 1%`), acompanhados das requisições enviadas, métricas coletadas e evidências, estão documentados em [`docs/BONUS_SLO_EVIDENCE.md`](./docs/BONUS_SLO_EVIDENCE.md).
