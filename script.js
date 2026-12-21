
/* =================================
   MY LITTLE SKY PLANNER
   時計・ToDo・スケジュール管理
================================= */

const STORAGE_KEY = 'class-todo-items-v1';

// HTMLの要素を取得
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const deadlineInput = document.getElementById('deadline-input');
const todoTimeInput = document.getElementById('todo-time');
const todoEndTimeInput = document.getElementById('todo-end-time');

const currentDateDisplay = document.getElementById('current-date');
const currentTimeDisplay = document.getElementById('current-time');
const currentTaskLabel = document.getElementById('current-task-label');
const currentTaskDisplay = document.getElementById('current-task');
const currentTaskTime = document.getElementById('current-task-time');

const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const scheduleList = document.getElementById('schedule-list');
const scheduleEmpty = document.getElementById('schedule-empty');

const remainingCount = document.getElementById('remaining-count');
const completedCount = document.getElementById('completed-count');

// 保存された予定を読み込む
let todos = loadTodos();

// 初期設定
deadlineInput.value = getToday();

// 最初の画面を表示
render();
updateCurrentSchedule();

// 時計を毎秒更新
setInterval(updateCurrentSchedule, 1000);


// -------------------------
// 日付・時刻
// -------------------------

function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDate(date) {
  if (!date) return '日付未設定';

  const [year, month, day] = date.split('-');

  return `${year}年${Number(month)}月${Number(day)}日`;
}

function getMinutes(time) {
  if (!time) return null;

  const [hour, minute] = time.split(':').map(Number);

  return hour * 60 + minute;
}


// -------------------------
// 保存データ
// -------------------------

function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    return Array.isArray(stored) ? stored : [];

  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todos)
  );
}


// -------------------------
// 時計と今やること
// -------------------------

function updateCurrentSchedule() {
  const now = new Date();
  const today = getToday();

  // 日付表示
  currentDateDisplay.textContent =
    now.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });

  // 時刻表示
  currentTimeDisplay.textContent =
    now.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

  // 今日の未完了予定を取得
  const todaysTodos = todos
    .filter(todo =>
      !todo.completed &&
      todo.deadline === today &&
      todo.time
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  const nowMinutes =
    now.getHours() * 60 + now.getMinutes();

  let current = null;
  let next = null;

  for (let i = 0; i < todaysTodos.length; i++) {
    const todo = todaysTodos[i];

    const start = getMinutes(todo.time);

    const nextTodo = todaysTodos[i + 1];

    const end = todo.endTime
      ? getMinutes(todo.endTime)
      : nextTodo
        ? getMinutes(nextTodo.time)
        : Infinity;

    if (start <= nowMinutes && nowMinutes < end) {
      current = todo;
    }

    if (!next && start > nowMinutes) {
      next = todo;
    }
  }

  // 現在進行中の予定
  if (current) {
    currentTaskLabel.textContent = '今やること';
    currentTaskDisplay.textContent = current.text;

    currentTaskTime.textContent =
      `予定時間 ${current.time}〜${current.endTime || '終了時刻未設定'}`;

  // 次の予定
  } else if (next) {
    currentTaskLabel.textContent = '次の予定';
    currentTaskDisplay.textContent = next.text;

    currentTaskTime.textContent =
      `${next.time}〜${next.endTime || '終了時刻未設定'} から始めよう！`;

  // 今日の予定がない
  } else if (todaysTodos.length === 0) {
    currentTaskLabel.textContent = '今やること';
    currentTaskDisplay.textContent = '予定はありません ☁';
    currentTaskTime.textContent =
      '今日の予定を追加すると、ここに表示されます。';

  // 予定がすべて終了
  } else {
    currentTaskLabel.textContent = '今日の予定';
    currentTaskDisplay.textContent = '今日の予定は終了しました ☀';
    currentTaskTime.textContent =
      'おつかれさま！今日もよく頑張ったね。';
  }

  // スケジュール表示も更新
  renderSchedule(current ? current.id : null);
}


// -------------------------
// ToDoを追加
// -------------------------

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  const deadline = deadlineInput.value;
  const time = todoTimeInput.value;
  const endTime = todoEndTimeInput.value;

  if (!text) return;

  // 開始・終了時間の入力確認
  if (Boolean(time) !== Boolean(endTime)) {
    alert('開始時間と終了時間を両方入力してください。');
    return;
  }

  // 時間の順番を確認
  if (time && endTime && endTime <= time) {
    alert('終了時間は開始時間より後にしてください。');
    return;
  }

  // 予定を登録
  todos.push({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()),
    text,
    deadline,
    time,
    endTime,
    completed: false
  });

  // 入力欄をリセット
  input.value = '';
  deadlineInput.value = getToday();
  todoTimeInput.value = '';
  todoEndTimeInput.value = '';

  saveTodos();
  render();
  input.focus();
});


// -------------------------
// ToDo一覧
// -------------------------

function render() {
  list.replaceChildren();

  const completed = todos.filter(
    todo => todo.completed
  ).length;

  const remaining = todos.length - completed;

  remainingCount.textContent = remaining;
  completedCount.textContent = completed;

  // 全予定を表示
  const sortedTodos = [...todos].sort((a, b) => {
    if (a.deadline !== b.deadline) {
      return (a.deadline || '').localeCompare(b.deadline || '');
    }

    return (a.time || '99:99').localeCompare(
      b.time || '99:99'
    );
  });

  for (const todo of sortedTodos) {
    const item = document.createElement('li');

    item.className =
      'todo-item' + (todo.completed ? ' completed' : '');

    // 完了チェック
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);
    check.setAttribute('aria-label', todo.text + 'を完了にする');

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveTodos();
      render();
    });

    // 内容
    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    // 削除
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveTodos();
      render();
    });

    // 日付と時間
    const deadline = document.createElement('span');
    deadline.className = 'deadline';

    let detail = '📅 ' + formatDate(todo.deadline);

    if (todo.time) {
      detail += `　☀ ${todo.time}〜${todo.endTime}`;
    }

    deadline.textContent = detail;

    if (!todo.completed && todo.deadline === getToday()) {
      deadline.classList.add('today');
    }

    if (!todo.completed && todo.deadline < getToday()) {
      deadline.classList.add('overdue');
    }

    item.append(check, text, deleteButton, deadline);
    list.append(item);
  }

  emptyMessage.hidden = todos.length > 0;

  updateCurrentSchedule();
}


// -------------------------
// 今日のスケジュール一覧
// -------------------------

function renderSchedule(currentId = null) {
  scheduleList.replaceChildren();

  const today = getToday();

  const todaysTodos = todos
    .filter(todo =>
      todo.deadline === today && todo.time
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  for (const todo of todaysTodos) {
    const item = document.createElement('div');

    item.className = 'schedule-item';

    if (todo.id === currentId) {
      item.classList.add('is-current');
    }

    if (todo.completed) {
      item.classList.add('is-done');
    }

    const time = document.createElement('span');
    time.className = 'schedule-time';
    time.textContent =
      `${todo.time}〜${todo.endTime || '未設定'}`;

    const name = document.createElement('span');
    name.className = 'schedule-name';
    name.textContent =
      (todo.completed ? '✓ ' : '') + todo.text;

    item.append(time, name);
    scheduleList.append(item);
  }

  scheduleEmpty.hidden = todaysTodos.length > 0;
}
