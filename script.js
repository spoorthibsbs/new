const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');
const taskMessage = document.getElementById('task-message');
const filterButtons = document.querySelectorAll('.filter-btn');
const themeToggle = document.getElementById('theme-toggle');

const STORAGE_KEY = 'taskManagerTasks';
const THEME_KEY = 'taskManagerTheme';
const THEMES = {
  light: 'light',
  dark: 'dark',
};

let tasks = [];
let currentFilter = 'all';
let currentTheme = THEMES.light;

const FILTER_PREDICATES = {
  all: () => true,
  completed: task => task.completed,
  pending: task => !task.completed,
};

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  const stored = localStorage.getItem(STORAGE_KEY);
  tasks = stored ? JSON.parse(stored) : [];
}

function updateTaskCount(visibleCount = tasks.length) {
  const totalCount = tasks.length;
  const label = totalCount === 1 ? 'task' : 'tasks';

  if (currentFilter === 'all' || visibleCount === totalCount) {
    taskCount.textContent = `${totalCount} ${label}`;
  } else {
    taskCount.textContent = `${visibleCount} of ${totalCount} ${label}`;
  }
}

function showMessage(text, type = 'info') {
  taskMessage.textContent = text;
  taskMessage.className = `task-message ${type}`;
}

function saveTheme() {
  localStorage.setItem(THEME_KEY, currentTheme);
}

function applyTheme() {
  document.body.classList.toggle('dark-mode', currentTheme === THEMES.dark);

  if (themeToggle) {
    themeToggle.textContent = currentTheme === THEMES.dark ? 'Light mode' : 'Dark mode';
    themeToggle.setAttribute('aria-pressed', (currentTheme === THEMES.dark).toString());
  }
}

function loadTheme() {
  const storedTheme = localStorage.getItem(THEME_KEY);
  currentTheme = storedTheme === THEMES.dark ? THEMES.dark : THEMES.light;
  applyTheme();
}

function toggleTheme() {
  currentTheme = currentTheme === THEMES.dark ? THEMES.light : THEMES.dark;
  saveTheme();
  applyTheme();
}

function validateTaskInput() {
  const trimmed = taskInput.value.trim();
  if (!trimmed) {
    taskInput.setCustomValidity('Task cannot be empty.');
    taskInput.reportValidity();
    return false;
  }

  taskInput.setCustomValidity('');
  return true;
}

function getFilteredTasks() {
  return tasks.filter(FILTER_PREDICATES[currentFilter]);
}

function createTaskElement(task) {
  const listItem = document.createElement('li');
  listItem.className = `task-item${task.completed ? ' completed' : ''}`;
  listItem.dataset.id = task.id;

  const taskLabel = document.createElement('label');
  taskLabel.htmlFor = `task-checkbox-${task.id}`;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.id = `task-checkbox-${task.id}`;
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `${task.completed ? 'Mark' : 'Mark'} task ${task.description} as ${task.completed ? 'pending' : 'completed'}`);
  checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));

  const text = document.createElement('span');
  text.className = 'task-text';
  text.textContent = task.description;

  taskLabel.appendChild(checkbox);
  taskLabel.appendChild(text);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const completeButton = document.createElement('button');
  completeButton.type = 'button';
  completeButton.className = 'btn btn-secondary';
  completeButton.textContent = task.completed ? 'Undo' : 'Complete';
  completeButton.addEventListener('click', () => toggleTaskCompletion(task.id));

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'btn btn-danger';
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', () => removeTask(task.id));

  actions.appendChild(completeButton);
  actions.appendChild(deleteButton);

  listItem.appendChild(taskLabel);
  listItem.appendChild(actions);

  return listItem;
}

function renderTasks() {
  taskList.innerHTML = '';
  const visibleTasks = getFilteredTasks();

  if (tasks.length === 0) {
    const emptyMessage = document.createElement('div');
    emptyMessage.className = 'empty-state';
    emptyMessage.textContent = 'No tasks yet. Add one to get started.';
    taskList.appendChild(emptyMessage);
    updateTaskCount(0);
    return;
  }

  if (visibleTasks.length === 0) {
    const emptyMessage = document.createElement('div');
    emptyMessage.className = 'empty-state';
    emptyMessage.textContent = currentFilter === 'all'
      ? 'No tasks yet. Add one to get started.'
      : `No ${currentFilter} tasks. Try another filter or add a new task.`;
    taskList.appendChild(emptyMessage);
    updateTaskCount(0);
    return;
  }

  const fragment = document.createDocumentFragment();
  visibleTasks.forEach(task => fragment.appendChild(createTaskElement(task)));
  taskList.appendChild(fragment);
  updateTaskCount(visibleTasks.length);
}

function setFilter(filter) {
  if (!FILTER_PREDICATES[filter]) return;
  currentFilter = filter;
  updateFilterButtons();
  renderTasks();
  showMessage(`Showing ${filter} tasks.`, 'success');
}

function updateFilterButtons() {
  filterButtons.forEach(button => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', isActive.toString());
  });
}

function addTask(description) {
  const trimmed = description.trim();
  if (!trimmed) {
    showMessage('Please enter a task before adding.', 'error');
    return;
  }

  const newTask = {
    id: Date.now().toString(),
    description: trimmed,
    completed: false,
  };

  tasks.unshift(newTask);
  saveTasks();
  renderTasks();
  showMessage('Task added successfully.', 'success');
  taskInput.value = '';
  taskInput.focus();
}

function toggleTaskCompletion(taskId) {
  tasks = tasks.map(task =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  renderTasks();
  showMessage('Task updated.', 'success');
}

function removeTask(taskId) {
  tasks = tasks.filter(task => task.id !== taskId);
  saveTasks();
  renderTasks();
  showMessage('Task deleted.', 'success');
}

function handleFormSubmit(event) {
  event.preventDefault();

  if (!validateTaskInput()) {
    showMessage('Please enter a task before adding.', 'error');
    return;
  }

  addTask(taskInput.value);
}

function init() {
  loadTheme();
  loadTasks();
  updateFilterButtons();
  renderTasks();

  taskForm.addEventListener('submit', handleFormSubmit);
  filterButtons.forEach(button => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
  });

  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  taskInput.addEventListener('input', () => {
    if (taskMessage.textContent) {
      taskMessage.textContent = '';
      taskMessage.className = 'task-message';
    }
  });
}

init();
