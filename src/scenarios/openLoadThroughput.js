import { group } from 'k6';
import exec from 'k6/execution';
import { massaBuscas } from '../data/dataLoader.js';
import { gerarUsuarioUnico } from '../utils/dataGenerator.js';
import { cadastrarUsuario, fazerLogin } from '../requests/auth.js';
import { listarCategorias } from '../requests/categories.js';
import { listarProdutos, buscarProdutos, consultarProdutoPorId, consultarEstoqueProduto } from '../requests/products.js';
import { adicionarItemCarrinho } from '../requests/cart.js';
import { criarPedido, listarPedidos } from '../requests/orders.js';

let vuToken = null;

function obterTokenExclusivoVu(data) {
  if (vuToken) {
    return vuToken;
  }

  if (__VU <= data.tokensPreAutenticados.length) {
    vuToken = data.tokensPreAutenticados[__VU - 1];
    return vuToken;
  }

  const usuario = gerarUsuarioUnico();
  cadastrarUsuario(usuario);
  vuToken = fazerLogin(usuario.email, usuario.password);
  return vuToken;
}

export function cenarioModeloAberto(data) {
  const iter = exec.scenario.iterationInTest;
  const token = obterTokenExclusivoVu(data);
  const produtoId = ((iter * 17) % 4500) + 1;
  const faixa = iter % 10;

  if (faixa <= 2) {
    group('Modelo Aberto - Listagem de Produtos', () => {
      listarProdutos((iter % 10) + 1, 10);
    });
  } else if (faixa <= 4) {
    group('Modelo Aberto - Busca de Produtos', () => {
      buscarProdutos(massaBuscas[iter % massaBuscas.length]);
    });
  } else if (faixa <= 6) {
    group('Modelo Aberto - Criacao de Pedido', () => {
      if (token) {
        const resAdd = adicionarItemCarrinho(token, produtoId, 1);
        if (resAdd.status === 201) {
          criarPedido(token);
        }
      }
    });
  } else if (faixa <= 8) {
    group('Modelo Aberto - Listagem de Pedidos', () => {
      if (token) {
        listarPedidos(token);
      }
    });
  } else {
    group('Modelo Aberto - Endpoints de Referencia', () => {
      listarCategorias();
      consultarProdutoPorId(produtoId);
      consultarEstoqueProduto(produtoId);
    });
  }
}
