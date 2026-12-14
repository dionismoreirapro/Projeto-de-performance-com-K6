// MODELO FECHADO: a carga é definida pela QUANTIDADE DE USUÁRIOS VIRTUAIS.
// Um novo ciclo só começa quando o VU termina o anterior (inclusive o think time),
// então se a API fica lenta, a vazão cai junto.
//
// Rampup e Rampdown via "stages":
//   0 -> TARGET_VUS em RAMP_UP (rampup), mantém por STEADY, TARGET_VUS -> 0 em RAMP_DOWN (rampdown)
//
// Rodar: k6 run test/k6/tests/closed-model.test.js
import { ENV } from '../config/env.js';
import { thresholds } from '../config/thresholds.js';
import { prepareTestData } from '../flows/setup.flow.js';
import { purchaseFlow } from '../flows/purchase.flow.js';
import { browseFlow } from '../flows/browse.flow.js';
import { adminFlow } from '../flows/admin.flow.js';
import { buildSummary } from '../lib/summary.js';

export const options = {
  stages: [
    { duration: ENV.RAMP_UP, target: ENV.TARGET_VUS }, // rampup
    { duration: ENV.STEADY, target: ENV.TARGET_VUS }, // carga sustentada
    { duration: ENV.RAMP_DOWN, target: 0 }, // rampdown
  ],
  thresholds,
};

export function setup() {
  return prepareTestData();
}

// Mix de jornadas: 60% compra, 30% navegação de cliente cadastrado, 10% admin
export default function (data) {
  const dice = Math.random();
  if (dice < 0.6) purchaseFlow();
  else if (dice < 0.9) browseFlow();
  else adminFlow(data);
}

export const handleSummary = buildSummary('closed-model');
