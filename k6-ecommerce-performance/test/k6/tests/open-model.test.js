// MODELO ABERTO: a carga é definida pelo THROUGHPUT (iterações iniciadas por segundo),
// independente de quanto tempo a API leva para responder. O k6 aloca VUs conforme
// necessário (até MAX_VUS) para manter a taxa. É o modelo que mais se aproxima de
// tráfego real de internet, onde novos usuários chegam mesmo com o sistema lento.
//
// Executor ramping-arrival-rate com rampup e rampdown da TAXA:
//   START_RATE -> TARGET_RATE it/s, mantém, e volta para 0.
//
// Rodar: k6 run -e TARGET_RATE=30 test/k6/tests/open-model.test.js
import { ENV } from '../config/env.js';
import { thresholds } from '../config/thresholds.js';
import { prepareTestData } from '../flows/setup.flow.js';
import { browseFlow } from '../flows/browse.flow.js';
import { buildSummary } from '../lib/summary.js';

export const options = {
  scenarios: {
    open_model_browse: {
      executor: 'ramping-arrival-rate',
      startRate: ENV.START_RATE,
      timeUnit: '1s',
      preAllocatedVUs: ENV.PRE_ALLOCATED_VUS,
      maxVUs: ENV.MAX_VUS,
      stages: [
        { duration: ENV.RAMP_UP, target: ENV.TARGET_RATE }, // rampup da taxa
        { duration: ENV.STEADY, target: ENV.TARGET_RATE }, // taxa constante
        { duration: ENV.RAMP_DOWN, target: 0 }, // rampdown da taxa
      ],
    },
  },
  thresholds,
};

export function setup() {
  return prepareTestData();
}

// No modelo aberto o ritmo é ditado pelo executor; por isso o think time é
// desligado aqui (ele só "seguraria" VUs sem mudar a taxa de chegada).
export default function () {
  browseFlow({ withThinkTime: false });
}

export const handleSummary = buildSummary('open-model');
