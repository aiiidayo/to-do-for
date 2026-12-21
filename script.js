
/* =================================
   MY LITTLE SKY PLANNER
   時計・カレンダー・ToDo・スケジュール
================================= */

const STORAGE_KEY = 'class-todo-items-v1';

// HTMLの要素
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const deadlineInput = document.getElementById('deadline-input');
const timeInput = document.getElementById('todo-time');
const endTimeInput = document.getElementById('todo-end-time');

const currentDateDisplay = document.getElementById('current-date');
const currentTimeDisplay = document.getElementById('current-time');
const currentTaskLabel = document.getElementById('current-task-label');
const currentTaskDisplay = document.getElementById('current-task');
const currentTaskTime = document.getElementById('current-task-time');

const remainingCount = document.getElementById('remaining-count');
const completedCount = document.getElementById('completed-count');

const todoList = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

const calendarGrid = document.getElementById('calendar-grid');
const calendarMonth = document.getElementById('calendar-month');
const selectedDateLabel = document.getElementById('selected-date-label');
const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');

const scheduleList = document.getElementById('schedule-list');
const scheduleEmpty = document.getElementById('schedule-empty');

// 保存データを読み込む
let todos = loadTodos();

// カレンダーで選択中の日付
let selectedDate = getToday();

// 表示中の月
let displayedMonth = new Date();
displayedMonth.setDate(1);

// 初期設定
deadlineInput.value = selectedDate;

// 初期画面
renderAll();
updateClock();

// 時計を1秒ごとに更新
setInterval(updateClock, 1000);


// =================================
// 日付・時刻の共通処理
// =================================

function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function dateToString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return '日付未設定';

  const [year, month, day] = dateString.split('-');

  return `${year}年${Number(month)}月${Number(day)}日`;
}

function getMinutes(time) {
  if (!time) return null;

  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}


// =================================
// データの読み込み・保存
// =================================

function loadTodos() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(saved)) return [];

    return saved.map((todo, index) => ({
      id: todo.id || `old-${index}-${Date.now()}`,
      text: String(todo.text || ''),
      deadline: todo.deadline || '',
      time: todo.time || '',
      endTime: todo.endTime || '',
      completed: Boolean(todo.completed)
    }));

  } catch (error) {
    console.error('予定の読み込みに失敗しました。', error);
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(todos)
    );
  } catch (error) {
    alert('予定を保存できませんでした。ブラウザの保存容量を確認してください。');
    console.error(error);
  }
}


// =================================
// 画面全体の更新
// =================================

function renderAll() {
  renderTodoList();
  renderCalendar();
  renderSchedule();
  updateCounts();
  updateClock();
}


// =================================
// 時計・今やること
// =================================

function updateClock() {
  const now = new Date();
  const today = getToday();

  currentDateDisplay.textContent =
    now.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });

  currentTimeDisplay.textContent =
    now.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

  const nowMinutes =
    now.getHours() * 60 + now.getMinutes();

  const todaysTodos = todos
    .filter(todo =>
      !todo.completed &&
      todo.deadline === today &&
      todo.time
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  let currentTask = null;
  let nextTask = null;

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
      currentTask = todo;
    }

    if (!nextTask && start > nowMinutes) {
      nextTask = todo;
    }
  }

  if (currentTask) {
    currentTaskLabel.textContent = '今やること';
    currentTaskDisplay.textContent = currentTask.text;

    currentTaskTime.textContent =
      `予定時間 ${currentTask.time}〜` +
      `${currentTask.endTime || '次の予定まで'}`;

  } else if (nextTask) {
    currentTaskLabel.textContent = '次の予定';
    currentTaskDisplay.textContent = nextTask.text;

    currentTaskTime.textContent =
      `${nextTask.time}〜${nextTask.endTime || '終了時刻未設定'} から始めよう！`;

  } else if (todaysTodos.length === 0) {
    currentTaskLabel.textContent = '今やること';
    currentTaskDisplay.textContent = '予定はありません ☁';
    currentTaskTime.textContent =
      '今日の予定を追加すると、ここに表示されます。';

  } else {
    currentTaskLabel.textContent = '今日の予定';
    currentTaskDisplay.textContent = '今日の予定は終了しました ☀';
    currentTaskTime.textContent =
      'おつかれさま！今日もよく頑張ったね。';
  }

  // 今日の日付を選択している場合は、
  // 現在進行中の予定を強調する
  if (selectedDate === today) {
    renderSchedule(currentTask ? currentTask.id : null);
  }
}


// =================================
// ToDoの件数
// =================================

function updateCounts() {
  const completed = todos.filter(
    todo => todo.completed
  ).length;

  const remaining = todos.length - completed;

  remainingCount.textContent = remaining;
  completedCount.textContent = completed;
}


// =================================
// ToDoを追加
// =================================

form.addEventListener('submit', event => {
  event.preventDefault();

  const text = input.value.trim();
  const deadline = deadlineInput.value;
  const time = timeInput.value;
  const endTime = endTimeInput.value;

  if (!text || !deadline) {
    alert('やることと予定日を入力してください。');
    return;
  }

  // 開始時間と終了時間はセットで入力
  if (Boolean(time) !== Boolean(endTime)) {
    alert('開始時間と終了時間を両方入力してください。');
    return;
  }

  // 時間の順番を確認
  if (time && endTime && endTime <= time) {
    alert('終了時間は開始時間より後にしてください。');
    return;
  }

  const newTodo = {
    id: createId(),
    text,
    deadline,
    time,
    endTime,
    completed: false
  };

  todos.push(newTodo);

  // 追加した日のカレンダーを表示
  selectedDate = deadline;

  displayedMonth = new Date(deadline + 'T12:00:00');
  displayedMonth.setDate(1);

  // 入力欄をリセット
  input.value = '';
  deadlineInput.value = selectedDate;
  timeInput.value = '';
  endTimeInput.value = '';

  saveTodos();
  renderAll();

  input.focus();
});

function createId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}


// =================================
// ToDoリストを表示
// =================================

function renderTodoList() {
  todoList.replaceChildren();

  const sortedTodos = [...todos].sort((a, b) => {
    if (a.deadline !== b.deadline) {
      return a.deadline.localeCompare(b.deadline);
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
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute(
      'aria-label',
      todo.text + 'を完了にする'
    );

    checkbox.addEventListener('change', () => {
      todo.completed = checkbox.checked;
      saveTodos();
      renderAll();
    });

    // 予定の内容
    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    // 削除ボタン
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.addEventListener('click', () => {
      const confirmed = confirm(
        `「${todo.text}」を削除しますか？`
      );

      if (!confirmed) return;

      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveTodos();
      renderAll();
    });

    // 日付・時間
    const detail = document.createElement('span');
    detail.className = 'deadline';

    let detailText = `📅 ${formatDate(todo.deadline)}`;

    if (todo.time && todo.endTime) {
      detailText += `　☀ ${todo.time}〜${todo.endTime}`;
    } else {
      detailText += '　時間未設定';
    }

    if (!todo.completed && todo.deadline < getToday()) {
      detailText += '（期限切れ）';
      detail.classList.add('overdue');

    } else if (!todo.completed && todo.deadline === getToday()) {
      detailText += '（今日）';
      detail.classList.add('today');
    }

    detail.textContent = detailText;

    item.append(
      checkbox,
      text,
      deleteButton,
      detail
    );

    todoList.append(item);
  }

  emptyMessage.hidden = todos.length > 0;
}


// =================================
// カレンダー
// =================================

function renderCalendar() {
  calendarGrid.replaceChildren();

  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();

  calendarMonth.textContent =
    `${year}年 ${month + 1}月`;

  // その月の1日
  const firstDay = new Date(year, month, 1);

  // 月曜日始まりに調整
  const offset = (firstDay.getDay() + 6) % 7;

  // カレンダーの最初の日
  const startDate = new Date(year, month, 1 - offset);

  // 6週間分表示
  for (let i = 0; i < 42; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);

    const dateString = dateToString(date);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    button.textContent = date.getDate();

    // 今月以外の日
    if (date.getMonth() !== month) {
      button.classList.add('other-month');
    }

    // 今日
    if (dateString === getToday()) {
      button.classList.add('today');
    }

    // 選択中の日
    if (dateString === selectedDate) {
      button.classList.add('selected');
    }

    // 予定がある日
    const hasPlan = todos.some(
      todo => todo.deadline === dateString
    );

    if (hasPlan) {
      button.classList.add('has-plan');
    }

    button.setAttribute(
      'aria-label',
      `${formatDate(dateString)}${hasPlan ? '、予定あり' : ''}`
    );

    // 日付をクリック
    button.addEventListener('click', () => {
      selectedDate = dateString;
      deadlineInput.value = selectedDate;

      // 選んだ日付の月に移動
      displayedMonth = new Date(dateString + 'T12:00:00');
      displayedMonth.setDate(1);

      renderCalendar();
      renderSchedule();
    });

    calendarGrid.append(button);
  }

  selectedDateLabel.textContent =
    `${formatDate(selectedDate)} の予定`;
}


// 前の月
prevMonthButton.addEventListener('click', () => {
  displayedMonth.setMonth(
    displayedMonth.getMonth() - 1
  );

  renderCalendar();
});

// 次の月
nextMonthButton.addEventListener('click', () => {
  displayedMonth.setMonth(
    displayedMonth.getMonth() + 1
  );

  renderCalendar();
});


// =================================
// 選択した日のスケジュール
// =================================

function renderSchedule(currentId = null) {
  scheduleList.replaceChildren();

  const selectedTodos = todos
    .filter(todo => todo.deadline === selectedDate)
    .sort((a, b) => {
      return (a.time || '99:99').localeCompare(
        b.time || '99:99'
      );
    });

  selectedDateLabel.textContent =
    `${formatDate(selectedDate)} の予定`;

  for (const todo of selectedTodos) {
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

    time.textContent = todo.time
      ? `${todo.time}〜${todo.endTime || '終了未設定'}`
      : '時間未設定';

    const name = document.createElement('span');
    name.className = 'schedule-name';

    name.textContent =
      (todo.completed ? '✓ ' : '') + todo.text;

    item.append(time, name);
    scheduleList.append(item);
  }

  scheduleEmpty.hidden = selectedTodos.length > 0;
}


// =================================
// 日付入力欄の変更
// =================================

deadlineInput.addEventListener('change', () => {
  if (!deadlineInput.value) return;

  selectedDate = deadlineInput.value;

  displayedMonth = new Date(
    selectedDate + 'T12:00:00'
  );

  displayedMonth.setDate(1);

  renderCalendar();
  renderSchedule();
});

