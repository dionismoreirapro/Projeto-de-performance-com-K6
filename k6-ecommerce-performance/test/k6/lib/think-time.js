// Think time: pausa que simula o tempo que um usuário real leva entre ações.
import { sleep } from 'k6';
import { ENV } from '../config/env.js';

export function thinkTime(min = ENV.THINK_TIME_MIN, max = ENV.THINK_TIME_MAX) {
  sleep(min + Math.random() * (max - min));
}
