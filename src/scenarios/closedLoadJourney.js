import { group } from 'k6';
import { metricasCustomizadas } from '../metrics/customMetrics.js';
import { massaBuscas } from '../data/dataLoader.js';
import { gerarUsuarioUnico, gerarCategoriaUnica, gerarProdutoUnico } from '../utils/dataGenerator.js';
import { thinkTime } from '../utils/helpers.js';
import { consultarStatus } from '../requests/status.js';
import { cadastrarUsuario, fazerLogin, consultarUsuarioLogado } from '../requests/auth.js';
import { consultarPerfil, atualizarPerfil } from '../requests/users.js';
import { listarCategorias, criarCategoria, consultarCategoriaPorId } from '../requests/categories.js';
import {
  listarProdutos,
  buscarProdutos,
  consultarProdutoPorId,
  consultarEstoqueProduto,
  criarProduto,
  atualizarProduto,
  removerProduto,
} from '../requests/products.js';
import {
  consultarCarrinho,
  adicionarItemCarrinho,
  atualizarItemCarrinho,
  removerItemCarrinho,
  esvaziarCarrinho,
} from '../requests/cart.js';
import { criarPedido, listarPedidos, consultarPedidoPorId, atualizarStatusPedido } from '../requests/orders.js';

export function cenarioModeloFechado(data) {
  let token = null;
  let produtoIdA = data.produtosIniciais[0] || 1;
  let produtoIdB = data.produtosIniciais[1] || 2;
  let categoriaId = data.categoriasIniciais[0] || 1;

  group('01 - Autenticação e Perfil do Usuário', () => {
    consultarStatus();

    const novoUsuario = gerarUsuarioUnico();
    cadastrarUsuario(novoUsuario);

    token = fazerLogin(novoUsuario.email, novoUsuario.password);
    if (token) {
      consultarUsuarioLogado(token);
      consultarPerfil(token);
      atualizarPerfil(token, { name: `${novoUsuario.name} Atualizado` });
    }
  });

  thinkTime(0.4, 0.8);

  group('02 - Catálogo, Busca Data-Driven e Gestão Admin', () => {
    const categorias = listarCategorias();
    if (categorias.length > 0) {
      categoriaId = categorias[__ITER % categorias.length].id;
      consultarCategoriaPorId(categoriaId);
    }

    const pagina = ((__ITER + __VU) % 50) + 1;
    const produtos = listarProdutos(pagina, 10);
    if (produtos.length >= 2) {
      const idx = __VU % produtos.length;
      produtoIdA = produtos[idx].id;
      produtoIdB = produtos[(idx + 1) % produtos.length].id;
    }

    consultarProdutoPorId(produtoIdA);
    consultarEstoqueProduto(produtoIdA);

    const filtroBusca = massaBuscas[__ITER % massaBuscas.length];
    buscarProdutos(filtroBusca);

    if (data.adminToken) {
      const novaCat = criarCategoria(data.adminToken, gerarCategoriaUnica());
      const catParaProduto = novaCat?.id || categoriaId;
      const novoProd = criarProduto(data.adminToken, gerarProdutoUnico(catParaProduto));
      if (novoProd?.id) {
        atualizarProduto(data.adminToken, novoProd.id, { price: 199.9 });
        removerProduto(data.adminToken, novoProd.id);
      }
    }
  });

  thinkTime(0.4, 0.9);

  if (token) {
    group('03 - Carrinho e Checkout', () => {
      const inicio = Date.now();

      adicionarItemCarrinho(token, produtoIdA, 1);
      adicionarItemCarrinho(token, produtoIdB, 1);
      consultarCarrinho(token);
      atualizarItemCarrinho(token, produtoIdA, 2);
      removerItemCarrinho(token, produtoIdB);
      esvaziarCarrinho(token);

      const addFinal = adicionarItemCarrinho(token, produtoIdA, 1);
      if (addFinal.status === 201) {
        const { res: resPedido, order } = criarPedido(token);
        if (resPedido.status === 201 && order?.id) {
          consultarPedidoPorId(token, order.id);
          atualizarStatusPedido(token, order.id, 'PAID');
        }
      }

      listarPedidos(token);
      metricasCustomizadas.tempoFluxoCheckout.add(Date.now() - inicio);
    });
  }

  thinkTime(0.4, 0.8);
}
