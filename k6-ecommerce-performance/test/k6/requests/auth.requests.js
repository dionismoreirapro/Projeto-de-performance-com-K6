import { check } from 'k6';
import { request, safeJson } from '../lib/http-client.js';
import { loginDuration, usersRegistered } from '../lib/metrics.js';

export function register(user) {
  const res = request('POST', 'POST /auth/register', '/auth/register', { body: user });
  const ok = check(res, {
    'register: status 201': (r) => r.status === 201,
    'register: retorna o e-mail cadastrado': (r) => safeJson(r, 'user.email') === user.email.toLowerCase(),
  });
  if (ok) usersRegistered.add(1);
  return res;
}

// Retorna o token JWT para ser reaproveitado nas próximas requests.
export function login(email, password) {
  const res = request('POST', 'POST /auth/login', '/auth/login', { body: { email, password } });
  loginDuration.add(res.timings.duration);
  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: token presente': (r) => typeof safeJson(r, 'token') === 'string',
  });
  return safeJson(res, 'token');
}

export function me(token) {
  const res = request('GET', 'GET /auth/me', '/auth/me', { token });
  check(res, { 'me: status 200': (r) => r.status === 200 });
  return res;
}
