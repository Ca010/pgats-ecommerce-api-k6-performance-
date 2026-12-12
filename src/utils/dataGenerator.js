function sufixoUnico() {
  return `${__VU}_${__ITER}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function gerarUsuarioUnico() {
  const tag = sufixoUnico();
  return {
    name: `Usuario Teste ${tag}`,
    email: `usuario.${tag}@teste.local`,
    password: `Senha@${Math.random().toString(36).slice(2, 8)}`,
  };
}

export function gerarCategoriaUnica() {
  return {
    name: `Categoria ${sufixoUnico()}`,
  };
}

export function gerarProdutoUnico(categoryId = 1) {
  const tag = sufixoUnico();
  return {
    name: `Produto Teste ${tag}`,
    description: `Produto criado no teste de performance (${tag})`,
    categoryId,
    price: Number((50 + Math.random() * 500).toFixed(2)),
    stock: 30,
  };
}
