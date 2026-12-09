const FIRST_NAMES = [
  'Ana', 'Bruno', 'Carla', 'Daniel', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique',
  'Isabela', 'Joao', 'Larissa', 'Mateus', 'Natalia', 'Pedro', 'Rafael', 'Sofia',
];

const LAST_NAMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Rodrigues', 'Almeida',
  'Nascimento', 'Lima', 'Araujo', 'Fernandes', 'Carvalho', 'Gomes', 'Martins', 'Rocha',
];

function randomChars(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Generates guaranteed-unique user payload for POST /auth/register
 * combining VU id, iteration counter, high-res timestamp, and random suffix.
 */
export function generateUniqueUser(vu = __VU, iter = __ITER) {
  const firstName = FIRST_NAMES[(vu + iter) % FIRST_NAMES.length];
  const lastName = LAST_NAMES[(vu * 3 + iter) % LAST_NAMES.length];
  const uniqueTag = `vu${vu}_it${iter}_${Date.now()}_${randomChars(5)}`;

  return {
    name: `${firstName} ${lastName}`,
    email: `${firstName.toLowerCase()}.${uniqueTag}@perf.ecommerce.local`,
    password: `Perf#${randomChars(8)}`,
  };
}

/**
 * Generates unique product payload for POST /products.
 */
export function generateUniqueProduct(categoryId = 1, vu = __VU, iter = __ITER) {
  const uniqueTag = `${vu}-${iter}-${Date.now()}-${randomChars(4)}`;
  return {
    name: `PerfTest Item ${uniqueTag}`,
    description: `Produto criado dinamicamente durante teste de performance (${uniqueTag})`,
    categoryId,
    price: Number((99.9 + Math.random() * 900).toFixed(2)),
    stock: 50,
  };
}
