// Massa de dados externa carregada com SharedArray (Data Driven Test).
// O SharedArray lê o arquivo UMA vez no init context e compartilha a mesma
// cópia (somente leitura) entre todos os VUs, economizando memória.
import { SharedArray } from 'k6/data';

// open() resolve o caminho relativo a ESTE arquivo (lib/), por isso "../data".
export const customers = new SharedArray('customers', () =>
  JSON.parse(open('../data/customers.json')),
);

// CSV simples (cabeçalho + linhas) convertido para objetos sem dependências externas.
function parseCsv(content) {
  const [header, ...lines] = content.trim().split(/\r?\n/);
  const keys = header.split(',').map((k) => k.trim());
  return lines.map((line) => {
    const values = line.split(',');
    return keys.reduce((obj, key, i) => ({ ...obj, [key]: (values[i] || '').trim() }), {});
  });
}

export const searchTerms = new SharedArray('searchTerms', () =>
  parseCsv(open('../data/search-terms.csv')),
);

export const randomItem = (list) => list[Math.floor(Math.random() * list.length)];
