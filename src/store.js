// Almacenamiento en memoria: suficiente para una demo y para pruebas repetibles.
const { randomUUID } = require('node:crypto');

const PRIORITIES = ['low', 'medium', 'high'];
const MAX_TASKS = Number(process.env.MAX_TASKS) || 1000; // protege la memoria de la demo pública
let tasks = new Map();

function seed() {
  tasks = new Map();
  [
    { title: 'Escribir el artículo de API testing', priority: 'high' },
    { title: 'Grabar el video de la demo', priority: 'medium' },
    { title: 'Compartir los links en Telegram', priority: 'low' },
  ].forEach((t) => create(t));
}

function list({ done, priority } = {}) {
  let result = [...tasks.values()];
  if (done !== undefined) result = result.filter((t) => t.done === done);
  if (priority) result = result.filter((t) => t.priority === priority);
  return result;
}

function get(id) {
  return tasks.get(id) || null;
}

function create({ title, priority = 'medium', done = false }) {
  const now = new Date().toISOString();
  const task = { id: randomUUID(), title: title.trim(), priority, done, createdAt: now, updatedAt: now };
  tasks.set(task.id, task);
  return task;
}

function update(id, changes) {
  const current = tasks.get(id);
  if (!current) return null;
  const next = { ...current, ...changes, id, updatedAt: new Date().toISOString() };
  if (typeof next.title === 'string') next.title = next.title.trim();
  tasks.set(id, next);
  return next;
}

function remove(id) {
  return tasks.delete(id);
}

function isFull() {
  return tasks.size >= MAX_TASKS;
}

module.exports = { PRIORITIES, isFull, seed, list, get, create, update, remove };
