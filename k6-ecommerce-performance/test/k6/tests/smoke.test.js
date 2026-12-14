// SMOKE TEST: 1 VU por poucas iterações, só para validar que o script e a API
// estão funcionando antes de aplicar carga de verdade.
// Rodar: k6 run test/k6/tests/smoke.test.js
import { prepareTestData } from '../flows/setup.flow.js';
import { purchaseFlow } from '../flows/purchase.flow.js';
import { browseFlow } from '../flows/browse.flow.js';
import { adminFlow } from '../flows/admin.flow.js';

export const options = {
  vus: 1,
  iterations: 3,
  thresholds: {
    checks: ['rate>0.9'],
  },
};

export function setup() {
  return prepareTestData();
}

export default function (data) {
  purchaseFlow();
  browseFlow();
  adminFlow(data);
}
