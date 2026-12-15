// Smoke test post-deploy: carga mínima contra el entorno publicado.
// Ejecutar: k6 run -e BASE_URL=https://tu-app.onrender.com tests/k6/smoke.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  vus: 3,
  duration: '20s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'], // margen para la latencia de Internet
    checks: ['rate==1.0'],
  },
};

export default function () {
  const health = http.get(`${BASE_URL}/health`, { tags: { endpoint: 'health' } });
  check(health, { 'health -> ok': (r) => r.status === 200 && r.json('status') === 'ok' });

  const list = http.get(`${BASE_URL}/api/tasks`, { tags: { endpoint: 'list' } });
  check(list, { 'list -> 200': (r) => r.status === 200 });

  sleep(1);
}
