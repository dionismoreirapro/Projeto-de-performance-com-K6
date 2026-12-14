// Geração dinâmica de dados únicos (não podem se repetir entre VUs/iterações).
import exec from 'k6/execution';

// Combina: timestamp + id global do VU + iteração do VU + sufixo aleatório.
// exec.vu.idInTest é único no teste inteiro e iterationInInstance não se repete
// dentro do mesmo VU, então a combinação nunca colide.
export function uniqueId() {
  const vu = exec.vu.idInTest;
  const iter = exec.vu.iterationInInstance;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}${vu}${iter}${rand}`;
}

const firstNames = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eva', 'Felipe', 'Gabi', 'Hugo', 'Iris', 'Joao'];
const lastNames = ['Silva', 'Souza', 'Oliveira', 'Pereira', 'Lima', 'Costa', 'Ramos', 'Alves'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function newUser() {
  const id = uniqueId();
  return {
    name: `${pick(firstNames)} ${pick(lastNames)} ${id}`,
    email: `qa.perf.${id}@k6.test`,
    password: `Senha@${id.slice(-6)}`,
  };
}

export function newProduct(categoryId) {
  const id = uniqueId();
  return {
    name: `Produto K6 ${id}`,
    description: `Produto criado pelo teste de carga ${id}`,
    categoryId,
    price: Number((Math.random() * 4900 + 100).toFixed(2)),
    stock: Math.floor(Math.random() * 500) + 50,
  };
}

export const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
