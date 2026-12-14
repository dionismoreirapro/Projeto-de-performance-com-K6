// Variáveis de ambiente: todo valor configurável do teste vem de __ENV,
// com um valor padrão para rodar localmente sem precisar informar nada.
// Exemplo: k6 run -e BASE_URL=http://localhost:3000 -e TARGET_VUS=80 test/k6/tests/closed-model.test.js

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const ENV = {
  BASE_URL: __ENV.BASE_URL || 'http://localhost:3000',

  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',

  // Think time (segundos) sorteado entre MIN e MAX
  THINK_TIME_MIN: num(__ENV.THINK_TIME_MIN, 1),
  THINK_TIME_MAX: num(__ENV.THINK_TIME_MAX, 3),

  // Modelo fechado (usuários virtuais)
  TARGET_VUS: num(__ENV.TARGET_VUS, 50),
  RAMP_UP: __ENV.RAMP_UP || '30s',
  STEADY: __ENV.STEADY || '1m',
  RAMP_DOWN: __ENV.RAMP_DOWN || '20s',

  // Modelo aberto (taxa de chegada = iterações por segundo)
  START_RATE: num(__ENV.START_RATE, 5),
  TARGET_RATE: num(__ENV.TARGET_RATE, 30),
  PRE_ALLOCATED_VUS: num(__ENV.PRE_ALLOCATED_VUS, 50),
  MAX_VUS: num(__ENV.MAX_VUS, 300),

  // SLO definido no desafio
  SLO_AVG_MS: num(__ENV.SLO_AVG_MS, 400),
  SLO_ERROR_RATE: num(__ENV.SLO_ERROR_RATE, 0.01),
};
