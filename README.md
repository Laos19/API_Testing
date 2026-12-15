# 🧪 API Testing · Tasks API con Newman + k6 + CI/CD

[![CI/CD](https://github.com/Laos19/API_Testing/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/Laos19/API_Testing/actions/workflows/ci-cd.yml)

API REST de tareas (Node.js + Express) creada para demostrar **API testing automatizado de punta a punta**:

| Capa | Herramienta | Qué valida |
|---|---|---|
| Pruebas funcionales | **Postman + Newman** | CRUD, contrato (JSON Schema), validaciones, autenticación, códigos 4xx |
| Pruebas de carga | **k6** | 20 usuarios virtuales, p95 < 300 ms, < 1 % de errores (quality gate) |
| Integración continua | **GitHub Actions** | Ejecuta todo en cada push / pull request |
| Despliegue continuo | **Render** (Deploy Hook) | Solo despliega si las pruebas pasan |
| Verificación post-deploy | Newman + k6 smoke | Mismas pruebas contra producción |
| Artefactos públicos | **GHCR** + **GitHub Pages** | Imagen Docker y reportes HTML |

- 🔗 **API en producción:** https://api-testing-tasks.onrender.com
- 📊 **Reportes de pruebas:** https://laos19.github.io/API_Testing/
- 📝 **Artículo:** [API Testing de punta a punta en Dev.to](https://dev.to/laos19/api-testing-de-punta-a-punta-newman-k6-github-actions-con-despliegue-automatico-y-gratuito-en-12f6)
- 🎬 **Video (2 min):** https://youtu.be/3AEWXHWv6Ls

[![Video: API Testing de punta a punta](https://img.youtube.com/vi/3AEWXHWv6Ls/hqdefault.jpg)](https://youtu.be/3AEWXHWv6Ls)

## Arquitectura del pipeline

```
push a main
   │
   ├─► 🧪 Newman (funcionales) ──► ⚡ k6 (carga) ──┬─► 🐳 Imagen Docker → GHCR
   │                                              └─► 🚀 Deploy Hook → Render
   │                                                         │
   │                                                         ▼
   │                                          🔥 Smoke tests en producción
   └─────────────────────────────────────────► 📊 Reportes → GitHub Pages
```

## Endpoints

| Método | Ruta | Auth |
|---|---|---|
| GET | `/health` | — |
| GET | `/api/tasks?done=true&priority=high` | — |
| GET | `/api/tasks/:id` | — |
| POST | `/api/tasks` | `x-api-key` |
| PATCH | `/api/tasks/:id` | `x-api-key` |
| DELETE | `/api/tasks/:id` | `x-api-key` |

La API key de demostración es `demo-key` (configurable con la variable `API_KEY`).

## Ejecutar en local

```bash
npm install
npm start                 # http://localhost:3000
npm run test:api          # Newman → reports/newman.html
k6 run tests/k6/load.js   # requiere k6 instalado (https://grafana.com/docs/k6/latest/set-up/install-k6/)
```

O con Docker:

```bash
docker run -p 3000:3000 ghcr.io/laos19/api_testing:latest
```

## Estructura

```
├── src/                      # API (Express)
├── public/                   # Página de inicio con documentación y "pruébala en vivo"
├── tests/
│   ├── postman/              # Colección + environment de Postman (Newman)
│   └── k6/                   # load.js (carga) y smoke.js (post-deploy)
├── .github/workflows/ci-cd.yml
├── render.yaml               # Infraestructura como código para Render
└── Dockerfile
```

## Configurar el despliegue (una sola vez)

1. En [Render](https://render.com) → **New → Blueprint** → seleccionar este repositorio (usa `render.yaml`).
2. En el servicio → **Settings → Deploy Hook** → copiar la URL.
3. En GitHub → **Settings → Secrets and variables → Actions**:
   - Secreto `RENDER_DEPLOY_HOOK` = URL del deploy hook.
   - Variable `APP_URL` = URL pública del servicio (si es distinta de la por defecto).
4. En GitHub → **Settings → Pages** → Source: **GitHub Actions**.

Desde ese momento cada push a `main` prueba, despliega y verifica la API automáticamente.

## Licencia

MIT
