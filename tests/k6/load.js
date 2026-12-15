// Prueba de carga: simula usuarios concurrentes usando la API.
// Ejecutar: k6 run tests/k6/load.js   (BASE_URL y API_KEY son opcionales)
import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const API_KEY = __ENV.API_KEY || 'demo-key';
const JSON_HEADERS = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };

export const options = {
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
  scenarios: {
    usuarios_concurrentes: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '15s', target: 20 }, // rampa de subida
        { duration: '30s', target: 20 }, // carga sostenida
        { duration: '10s', target: 0 }, // rampa de bajada
      ],
      gracefulRampDown: '5s',
    },
  },
  // Los thresholds convierten la prueba en un "quality gate": si fallan, k6 sale con código != 0 y el pipeline se detiene.
  thresholds: {
    http_req_failed: ['rate<0.01'], // < 1 % de errores
    http_req_duration: ['p(95)<300', 'p(99)<800'], // latencia
    'http_req_duration{endpoint:list}': ['p(95)<250'],
    'http_req_duration{endpoint:create}': ['p(95)<300'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  group('lectura', () => {
    const res = http.get(`${BASE_URL}/api/tasks`, { tags: { endpoint: 'list' } });
    check(res, {
      'list -> 200': (r) => r.status === 200,
      'list -> trae data[]': (r) => Array.isArray(r.json('data')),
    });
  });

  group('escritura (crear → actualizar → borrar)', () => {
    const payload = JSON.stringify({ title: `k6 VU ${__VU} iter ${__ITER}`, priority: 'low' });
    const created = http.post(`${BASE_URL}/api/tasks`, payload, { headers: JSON_HEADERS, tags: { endpoint: 'create' } });
    const ok = check(created, { 'create -> 201': (r) => r.status === 201 });
    if (!ok) return;

    const id = created.json('id');
    const patched = http.patch(`${BASE_URL}/api/tasks/${id}`, JSON.stringify({ done: true }), {
      headers: JSON_HEADERS,
      tags: { endpoint: 'update' },
    });
    check(patched, { 'update -> done=true': (r) => r.status === 200 && r.json('done') === true });

    const deleted = http.del(`${BASE_URL}/api/tasks/${id}`, null, { headers: JSON_HEADERS, tags: { endpoint: 'delete' } });
    check(deleted, { 'delete -> 204': (r) => r.status === 204 });
  });

  sleep(Math.random() * 0.5 + 0.5); // "think time" de 0.5–1 s
}
