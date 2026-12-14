// TESTE COMPLETO: combina modelo fechado + modelo aberto em cenários paralelos.
// É o teste usado para gerar o web dashboard entregue e o relatório de SLO.
//
// Rodar (gerando o dashboard HTML):
//   K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html \
//   k6 run test/k6/tests/full-load.test.js
import { ENV } from '../config/env.js';
import { thresholds } from '../config/thresholds.js';
import { prepareTestData } from '../flows/setup.flow.js';
import { purchaseFlow } from '../flows/purchase.flow.js';
import { browseFlow } from '../flows/browse.flow.js';
import { adminFlow } from '../flows/admin.flow.js';
import { buildSummary } from '../lib/summary.js';

export const options = {
  scenarios: {
    // Modelo FECHADO: compradores novos (quantidade de VUs com rampup/rampdown)
    compradores_modelo_fechado: {
      executor: 'ramping-vus',
      exec: 'compradores',
      startVUs: 0,
      stages: [
        { duration: ENV.RAMP_UP, target: ENV.TARGET_VUS },
        { duration: ENV.STEADY, target: ENV.TARGET_VUS },
        { duration: ENV.RAMP_DOWN, target: 0 },
      ],
      gracefulRampDown: '10s',
    },
    // Modelo ABERTO: clientes cadastrados chegando a uma taxa (throughput)
    navegacao_modelo_aberto: {
      executor: 'ramping-arrival-rate',
      exec: 'navegacao',
      startRate: ENV.START_RATE,
      timeUnit: '1s',
      preAllocatedVUs: ENV.PRE_ALLOCATED_VUS,
      maxVUs: ENV.MAX_VUS,
      stages: [
        { duration: ENV.RAMP_UP, target: ENV.TARGET_RATE },
        { duration: ENV.STEADY, target: ENV.TARGET_RATE },
        { duration: ENV.RAMP_DOWN, target: 0 },
      ],
    },
    // Modelo FECHADO simples: poucos administradores cadastrando produtos
    administradores: {
      executor: 'constant-vus',
      exec: 'administradores',
      vus: 2,
      duration: ENV.STEADY,
      startTime: ENV.RAMP_UP,
    },
  },
  thresholds,
};

export function setup() {
  return prepareTestData();
}

export function compradores() {
  purchaseFlow();
}

export function navegacao() {
  browseFlow({ withThinkTime: false });
}

export function administradores(data) {
  adminFlow(data);
}

export const handleSummary = buildSummary('full-load');
