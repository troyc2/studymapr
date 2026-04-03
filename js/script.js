document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initPlanner();
  initTimer();
  initAccordion();
  loadWeather();
});

function initNavigation() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.site-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}

async function loadWeather() {
  const weatherText = document.getElementById('weatherText');
  if (!weatherText) return;

  try {
    const response = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=53.3498&longitude=-6.2603&current=temperature_2m,weather_code'
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    const temp = Math.round(data.current.temperature_2m);
    const code = data.current.weather_code;

    const condition = getWeatherCondition(code);
    const message = getStudyMessage(code, temp);

    weatherText.textContent = `${temp}°C, ${condition} — ${message}`;
  } catch (error) {
    console.error('Weather failed to load:', error);
    weatherText.textContent = 'Weather unavailable right now.';
  }
}

function getWeatherCondition(code) {
  if (code === 0) return 'Sunny';
  if ([1, 2, 3].includes(code)) return 'Cloudy';
  if ([45, 48].includes(code)) return 'Foggy';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rainy';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snowy';
  if ([95, 96, 99].includes(code)) return 'Stormy';
  return 'Mixed weather';
}

function getStudyMessage(code, temp) {
  if (code === 0 && temp >= 18) {
    return 'Make sure you catch the sun on your breaks!';
  }

  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return 'Good day for a study session.';
  }

  if ([95, 96, 99].includes(code)) {
    return 'Perfect excuse to stay in and focus.';
  }

  if (temp <= 5) {
    return 'Wrap up warm and settle into a deep work session.';
  }

  if (temp >= 22) {
    return 'Try a shorter study block and take cool breaks.';
  }

  return 'A solid day to make progress.';

}

function initPlanner() {
  const taskForm = document.getElementById('taskForm');
  const taskList = document.getElementById('taskList');
  const emptyState = document.getElementById('emptyState');
  if (!taskForm || !taskList || !emptyState) return;

  const filterSelect = document.getElementById('taskFilter');
  const clearCompletedBtn = document.getElementById('clearCompleted');
  const taskMessage = document.getElementById('taskMessage');
  const totalTasks = document.getElementById('totalTasks');
  const completedTasks = document.getElementById('completedTasks');
  const remainingTasks = document.getElementById('remainingTasks');
  const taskCountLabel = document.getElementById('taskCountLabel');

  let tasks = loadTasks();
  let activeFilter = 'all';

  taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearErrors(taskForm);

    const formData = new FormData(taskForm);
    const task = {
      id: Date.now().toString(),
      subject: formData.get('subject').trim(),
      taskName: formData.get('taskName').trim(),
      dueDate: formData.get('dueDate').trim(),
      completed: false
    };

    const errors = validateTask(task);
    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      taskMessage.textContent = '';
      return;
    }

    tasks.unshift(task);
    saveTasks(tasks);
    taskForm.reset();
    taskMessage.textContent = 'Task added to your planner.';
    renderTasks();
  });

  filterSelect.addEventListener('change', (event) => {
    activeFilter = event.target.value;
    renderTasks();
  });

  clearCompletedBtn.addEventListener('click', () => {
    tasks = tasks.filter(task => !task.completed);
    saveTasks(tasks);
    renderTasks();
  });

  taskList.addEventListener('click', (event) => {
    const target = event.target;
    const taskId = target.closest('[data-task-id]')?.dataset.taskId;
    if (!taskId) return;

    if (target.matches('.complete-task')) {
      tasks = tasks.map(task => task.id === taskId ? { ...task, completed: !task.completed } : task);
      saveTasks(tasks);
      renderTasks();
    }

    if (target.matches('.delete-task')) {
      tasks = tasks.filter(task => task.id !== taskId);
      saveTasks(tasks);
      renderTasks();
    }
  });

  function renderTasks() {
    taskList.innerHTML = '';

    const filteredTasks = tasks.filter(task => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'completed') return task.completed;
      if (activeFilter === 'active') return !task.completed;
    });

    emptyState.classList.toggle('hidden', filteredTasks.length > 0);
    taskCountLabel.textContent = `${filteredTasks.length} task${filteredTasks.length === 1 ? '' : 's'} shown`;

    filteredTasks.forEach(task => {
      const article = document.createElement('article');
      article.className = `task-item ${task.completed ? 'completed' : ''}`;
      article.dataset.taskId = task.id;
      const dueDateLabel = formatDate(task.dueDate);
      article.innerHTML = `
        <div class="task-top">
          <div class="task-title-wrap">
            <h3>${escapeHtml(task.taskName)}</h3>
            <p>${escapeHtml(task.subject)}</p>
          </div>
        </div>
        <div class="task-meta">
          <span>Due: ${dueDateLabel}</span>
          <span>Status: ${task.completed ? 'Completed' : 'Active'}</span>
        </div>
        <div class="task-actions">
          <button class="complete-task" type="button">${task.completed ? 'Mark active' : 'Mark complete'}</button>
          <button class="delete-task" type="button">Delete</button>
        </div>
      `;
      taskList.appendChild(article);
    });

    const completedCount = tasks.filter(task => task.completed).length;
    totalTasks.textContent = tasks.length;
    completedTasks.textContent = completedCount;
    remainingTasks.textContent = tasks.length - completedCount;
  }

  renderTasks();

  function validateTask(task) {
    const errors = {};
    if (!task.subject) errors.subject = 'Please enter a subject.';
    if (!task.taskName) errors.taskName = 'Please enter a task title.';
    if (!task.dueDate) errors.dueDate = 'Please choose a due date.';
    return errors;
  }

  function showErrors(errors) {
    Object.entries(errors).forEach(([field, message]) => {
      const errorElement = document.querySelector(`[data-error-for="${field}"]`);
      if (errorElement) errorElement.textContent = message;
    });
  }
}

function initTimer() {
  const display = document.getElementById('timerDisplay');
  if (!display) return;

  const presets = document.querySelectorAll('.timer-preset');
  const startBtn = document.getElementById('startTimer');
  const pauseBtn = document.getElementById('pauseTimer');
  const resetBtn = document.getElementById('resetTimer');
  const status = document.getElementById('timerStatus');

  let selectedMinutes = 25;
  let remainingSeconds = selectedMinutes * 60;
  let timerId = null;

  const updateDisplay = () => {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    display.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const resetTimerState = (minutes = selectedMinutes) => {
    selectedMinutes = minutes;
    remainingSeconds = minutes * 60;
    clearInterval(timerId);
    timerId = null;
    updateDisplay();
    status.textContent = `Ready to begin a ${minutes} minute focus session.`;
  };

  presets.forEach(button => {
    button.addEventListener('click', () => {
      presets.forEach(item => item.classList.remove('active'));
      button.classList.add('active');
      resetTimerState(Number(button.dataset.minutes));
    });
  });

  startBtn.addEventListener('click', () => {
    if (timerId) return;
    status.textContent = 'Session in progress. Stay with one task until the timer ends.';
    timerId = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds -= 1;
        updateDisplay();
      } else {
        clearInterval(timerId);
        timerId = null;
        status.textContent = 'Time is up. Take a short break before the next session.';
      }
    }, 1000);
  });

  pauseBtn.addEventListener('click', () => {
    if (!timerId) return;
    clearInterval(timerId);
    timerId = null;
    status.textContent = 'Timer paused. Restart when you are ready to continue.';
  });

  resetBtn.addEventListener('click', () => {
    resetTimerState(selectedMinutes);
  });

  updateDisplay();
}

function initAccordion() {
  const accordions = document.querySelectorAll('.accordion');
  accordions.forEach(accordion => {
    const trigger = accordion.querySelector('.accordion-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', () => {
      const isOpen = accordion.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });
  });
}

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem('studymaprTasks')) || [];
  } catch (error) {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem('studymaprTasks', JSON.stringify(tasks));
}

function clearErrors(form) {
  form.querySelectorAll('.error').forEach(error => {
    error.textContent = '';
  });
}

function formatDate(value) {
  if (!value) return 'No date';
  const date = new Date(value + 'T00:00:00');
  return new Intl.DateTimeFormat('en-IE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
