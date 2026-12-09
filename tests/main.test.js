import { ENV } from '../src/config/env.js';
import { options as testOptions } from '../src/config/options.js';
import { usersData } from '../src/data/dataLoader.js';
import { getStatus } from '../src/requests/status.js';
import { loginUser } from '../src/requests/auth.js';
import { getCategories } from '../src/requests/categories.js';
import { listProducts } from '../src/requests/products.js';
import { formatConsoleSummary } from '../src/utils/summaryFormatter.js';

export const options = testOptions;

export { closedLoadScenario } from '../src/scenarios/closedLoadJourney.js';
export { openLoadScenario } from '../src/scenarios/openLoadThroughput.js';

/**
 * Setup phase: executes once before VUs start.
 * Validates API availability, authenticates admin and SharedArray users,
 * and collects initial catalog IDs to share with all scenarios.
 */
export function setup() {
  const statusRes = getStatus();
  if (statusRes.status !== 200) {
    throw new Error(`API indisponível em ${ENV.BASE_URL}/status (HTTP ${statusRes.status})`);
  }

  const adminLogin = loginUser(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  if (!adminLogin.token) {
    throw new Error('Falha ao autenticar usuário administrador no setup()');
  }

  const { categories } = getCategories();
  const { items: initialProducts } = listProducts({ page: 1, limit: 20 });

  // Pré-autentica usuários do SharedArray para o cenário aberto de alto throughput
  const preAuthUsers = [];
  for (let i = 0; i < usersData.length; i++) {
    const u = usersData[i];
    const login = loginUser(u.email, u.password);
    if (login.token) {
      preAuthUsers.push({ email: u.email, token: login.token });
    }
  }

  if (preAuthUsers.length === 0) {
    throw new Error('Nenhum usuário do SharedArray pôde ser autenticado no setup()');
  }

  return {
    baseUrl: ENV.BASE_URL,
    adminToken: adminLogin.token,
    categoryIds: categories.map((c) => c.id),
    sampleProductIds: initialProducts.map((p) => p.id),
    preAuthUsers,
  };
}

export function teardown(data) {
  console.log(
    `[teardown] Execução finalizada para ${data.baseUrl} | Usuários pré-autenticados: ${data.preAuthUsers.length} | Categorias: ${data.categoryIds.length}`
  );
}

/**
 * Exports structured JSON summary alongside stdout and k6 Web Dashboard HTML.
 */
export function handleSummary(data) {
  return {
    stdout: formatConsoleSummary(data),
    'reports/summary.json': JSON.stringify(data, null, 2),
  };
}
