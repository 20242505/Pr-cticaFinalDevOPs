const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const counter = document.getElementById('counter');
const form = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const message = document.getElementById('message');
const health = document.getElementById('health');
const staticMode = window.location.hostname.endsWith('.github.io');
if (staticMode) document.getElementById('observability-links').hidden = true;

function staticApi(path, options = {}) {
  const tasks = JSON.parse(localStorage.getItem('devtasks') || '[]');
  const method = options.method || 'GET';
  if (path === '/health') return { estado: 'demo' };
  if (path === '/api/tareas' && method === 'GET') return tasks;
  if (path === '/api/tareas' && method === 'POST') {
    const title = JSON.parse(options.body).titulo.trim();
    const task = { id: Date.now(), titulo: title, completada: false };
    localStorage.setItem('devtasks', JSON.stringify([task, ...tasks]));
    return task;
  }
  const id = Number(path.split('/').pop());
  if (method === 'PATCH') {
    const updated = tasks.map(task => task.id === id ? { ...task, completada: !task.completada } : task);
    localStorage.setItem('devtasks', JSON.stringify(updated));
    return updated.find(task => task.id === id);
  }
  if (method === 'DELETE') {
    localStorage.setItem('devtasks', JSON.stringify(tasks.filter(task => task.id !== id)));
    return null;
  }
  throw new Error('Operación no disponible en la vista estática');
}

async function api(path, options) {
  if (staticMode) return staticApi(path, options);
  const response = await fetch(path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'No se pudo completar la operación');
  }
  return response.status === 204 ? null : response.json();
}

function taskItem(task) {
  const item = document.createElement('li');
  item.className = `task${task.completada ? ' completed' : ''}`;

  const toggle = document.createElement('button');
  toggle.className = 'task-toggle';
  toggle.type = 'button';
  toggle.textContent = task.completada ? '●' : '○';
  toggle.setAttribute('aria-label', task.completada ? `Marcar ${task.titulo} como pendiente` : `Completar ${task.titulo}`);
  toggle.addEventListener('click', async () => {
    await api(`/api/tareas/${task.id}`, { method: 'PATCH' });
    await loadTasks();
  });

  const title = document.createElement('span');
  title.className = 'task-title';
  title.textContent = task.titulo;

  const remove = document.createElement('button');
  remove.className = 'task-delete';
  remove.type = 'button';
  remove.textContent = '×';
  remove.setAttribute('aria-label', `Eliminar ${task.titulo}`);
  remove.addEventListener('click', async () => {
    await api(`/api/tareas/${task.id}`, { method: 'DELETE' });
    await loadTasks();
  });

  item.append(toggle, title, remove);
  return item;
}

async function loadTasks() {
  try {
    const tasks = await api('/api/tareas');
    taskList.replaceChildren(...tasks.map(taskItem));
    emptyState.hidden = tasks.length > 0;
    counter.textContent = `${tasks.length} ${tasks.length === 1 ? 'tarea' : 'tareas'}`;
    message.textContent = '';
  } catch (error) {
    message.textContent = error.message;
  }
}

async function checkHealth() {
  try {
    await api('/health');
    health.className = 'health ok';
    health.lastElementChild.textContent = staticMode ? 'Demo estática · localStorage' : 'Servicio operativo';
  } catch {
    health.className = 'health error';
    health.lastElementChild.textContent = 'Servicio no disponible';
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await api('/api/tareas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: titleInput.value })
    });
    form.reset();
    titleInput.focus();
    await loadTasks();
  } catch (error) {
    message.textContent = error.message;
  }
});

checkHealth();
loadTasks();
