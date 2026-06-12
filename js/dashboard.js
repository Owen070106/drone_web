const taskCenter = document.getElementById('taskCenter');
const taskModalMask = document.getElementById('taskModalMask');
const taskForm = document.getElementById('taskForm');
const openTaskModalBtn = document.getElementById('openTaskModalBtn');
const closeTaskModalBtn = document.getElementById('closeTaskModalBtn');
const cancelTaskBtn = document.getElementById('cancelTaskBtn');
const stopAllBtn = document.getElementById('stopAllBtn');

const tasks = [];

function formatDateTime(value) {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function calcEndTime(startValue, period) {
  const start = new Date(startValue);
  const end = new Date(start);
  if (period === 'daily') end.setDate(end.getDate() + 1);
  if (period === 'weekly') end.setDate(end.getDate() + 7);
  if (period === 'monthly') end.setMonth(end.getMonth() + 1);
  return end;
}

function renderTasks() {
  if (!tasks.length) {
    taskCenter.innerHTML = `
      <div class="empty-state">
        <h3>暂无任务</h3>
        <p>点击右上角“新增任务”创建你的第一个作业。</p>
      </div>
    `;
    return;
  }

  taskCenter.innerHTML = tasks.map((task) => `
    <div class="task-card ${task.status}">
      <div class="task-meta">
        <h3>${task.name}</h3>
        <p>执行周期：${task.periodLabel} · 开始时间：${task.start} · 结束时间：${task.end}</p>
      </div>
      <div class="task-actions">
        <span class="status-pill">${task.status === 'active' ? '执行中' : '已暂停'}</span>
        <button class="ghost-btn small-btn" data-toggle-task="${task.id}">${task.status === 'active' ? '暂停' : '恢复'}</button>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('[data-toggle-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-task');
      const task = tasks.find((t) => t.id === id);
      if (task) {
        task.status = task.status === 'active' ? 'paused' : 'active';
        renderTasks();
      }
    });
  });
}

function openModal() { taskModalMask.classList.remove('hidden'); }
function closeModal() { taskModalMask.classList.add('hidden'); }

openTaskModalBtn?.addEventListener('click', openModal);
closeTaskModalBtn?.addEventListener('click', closeModal);
cancelTaskBtn?.addEventListener('click', closeModal);
taskModalMask?.addEventListener('click', (e) => { if (e.target === taskModalMask) closeModal(); });

stopAllBtn?.addEventListener('click', () => {
  tasks.forEach((task) => { task.status = 'paused'; });
  renderTasks();
});

taskForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const formData = new FormData(taskForm);
  const name = formData.get('taskName');
  const period = formData.get('taskPeriod');
  const startRaw = formData.get('startTime');
  const endTime = calcEndTime(startRaw, period);
  const periodLabel = period === 'daily' ? '每日' : period === 'weekly' ? '每周' : '每月';

  tasks.unshift({
    id: crypto.randomUUID(),
    name,
    period,
    periodLabel,
    start: formatDateTime(startRaw),
    end: formatDateTime(endTime),
    status: 'active'
  });

  taskForm.reset();
  const endField = taskForm.querySelector('[name="endTime"]');
  if (endField) endField.value = '';
  closeModal();
  renderTasks();
});

const startTimeInput = taskForm?.querySelector('[name="startTime"]');
const endTimeInput = taskForm?.querySelector('[name="endTime"]');
const periodSelect = taskForm?.querySelector('[name="taskPeriod"]');

function updateEndPreview() {
  if (!startTimeInput?.value || !periodSelect?.value || !endTimeInput) return;
  endTimeInput.value = formatDateTime(calcEndTime(startTimeInput.value, periodSelect.value));
}

startTimeInput?.addEventListener('change', updateEndPreview);
periodSelect?.addEventListener('change', updateEndPreview);

renderTasks();
