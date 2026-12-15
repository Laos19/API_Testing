const express = require('express');
const path = require('node:path');
const store = require('./store');

const API_KEY = process.env.API_KEY || 'demo-key';
const VERSION = (process.env.RENDER_GIT_COMMIT || process.env.GIT_SHA || 'local').slice(0, 7);
const startedAt = Date.now();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// --- Utilidades -----------------------------------------------------------
function validateTask(body, { partial = false } = {}) {
  const errors = [];
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return ['El cuerpo debe ser un objeto JSON'];
  }
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 3) {
      errors.push('title es obligatorio y debe tener al menos 3 caracteres');
    } else if (body.title.trim().length > 120) {
      errors.push('title no puede superar 120 caracteres');
    }
  }
  if (body.priority !== undefined && !store.PRIORITIES.includes(body.priority)) {
    errors.push(`priority debe ser uno de: ${store.PRIORITIES.join(', ')}`);
  }
  if (body.done !== undefined && typeof body.done !== 'boolean') {
    errors.push('done debe ser booleano');
  }
  const allowed = ['title', 'priority', 'done'];
  const unknown = Object.keys(body).filter((k) => !allowed.includes(k));
  if (unknown.length) errors.push(`campos no permitidos: ${unknown.join(', ')}`);
  if (partial && Object.keys(body).length === 0) errors.push('envía al menos un campo para actualizar');
  return errors;
}

function requireApiKey(req, res, next) {
  if (req.get('x-api-key') !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Header x-api-key inválido o ausente' });
  }
  next();
}

// --- Rutas ----------------------------------------------------------------
app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: VERSION, uptime: Math.round((Date.now() - startedAt) / 1000) });
});

app.get('/api/tasks', (req, res) => {
  const { done, priority } = req.query;
  if (priority && !store.PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: 'Bad Request', message: 'priority inválida' });
  }
  const filters = { priority };
  if (done === 'true') filters.done = true;
  if (done === 'false') filters.done = false;
  const data = store.list(filters);
  res.json({ count: data.length, data });
});

app.get('/api/tasks/:id', (req, res) => {
  const task = store.get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not Found', message: 'La tarea no existe' });
  res.json(task);
});

app.post('/api/tasks', requireApiKey, (req, res) => {
  const errors = validateTask(req.body);
  if (errors.length) return res.status(400).json({ error: 'Bad Request', details: errors });
  if (store.isFull()) return res.status(429).json({ error: 'Too Many Requests', message: 'Límite de tareas alcanzado' });
  const task = store.create(req.body);
  res.status(201).location(`/api/tasks/${task.id}`).json(task);
});

app.patch('/api/tasks/:id', requireApiKey, (req, res) => {
  const errors = validateTask(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: 'Bad Request', details: errors });
  const task = store.update(req.params.id, req.body);
  if (!task) return res.status(404).json({ error: 'Not Found', message: 'La tarea no existe' });
  res.json(task);
});

app.delete('/api/tasks/:id', requireApiKey, (req, res) => {
  if (!store.remove(req.params.id)) {
    return res.status(404).json({ error: 'Not Found', message: 'La tarea no existe' });
  }
  res.status(204).end();
});

// JSON mal formado
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Bad Request', message: 'JSON mal formado' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.use((req, res) => res.status(404).json({ error: 'Not Found', message: `Ruta ${req.method} ${req.path} no existe` }));

store.seed();
module.exports = app;
