import { ENV } from '../src/config/env.js';
import { options as testOptions } from '../src/config/options.js';
import { massaUsuarios } from '../src/data/dataLoader.js';
import { consultarStatus } from '../src/requests/status.js';
import { fazerLogin } from '../src/requests/auth.js';
import { listarCategorias } from '../src/requests/categories.js';
import { listarProdutos } from '../src/requests/products.js';

export const options = testOptions;

export { cenarioModeloFechado } from '../src/scenarios/closedLoadJourney.js';
export { cenarioModeloAberto } from '../src/scenarios/openLoadThroughput.js';

export function setup() {
  const statusRes = consultarStatus();
  if (statusRes.status !== 200) {
    throw new Error(`API indisponível em ${ENV.BASE_URL} (HTTP ${statusRes.status})`);
  }

  const adminToken = fazerLogin(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  if (!adminToken) {
    throw new Error('Não foi possível autenticar o administrador no setup()');
  }

  const categorias = listarCategorias();
  const produtos = listarProdutos(1, 10);

  const tokensPreAutenticados = [];
  for (const usuario of massaUsuarios) {
    const token = fazerLogin(usuario.email, usuario.password);
    if (token) {
      tokensPreAutenticados.push(token);
    }
  }

  return {
    adminToken,
    categoriasIniciais: categorias.map((c) => c.id),
    produtosIniciais: produtos.map((p) => p.id),
    tokensPreAutenticados,
  };
}
