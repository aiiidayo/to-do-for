// ToDo管理・提出期限管理・勉強記録・勉強タイマー
// データはlocalStorageに保存します。

const STORAGE_KEY = 'class-todo-items-v1';
const STUDY_STORAGE_KEY = 'class-study-records-v1';
const TIMER_STORAGE_KEY = 'class-study-timer-v1';

const SUBJECTS = ['国語', '数学', '英語', '社会', '理科', 'その他'];

// ToDo関連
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

const remainingCount = document.getElementById('remaining-count');
const completedCount = document.getElementById('completed-count');

// 勉強記録関連
const studyForm = document.getElementById('study-form');
const studySubject = document.getElementById('study-subject');
const studyMinutes = document.getElementById('study-minutes');
const studyDate = document.getElementById('study-date');
const studyMemo = document.getElementById('study-memo');
const studyList = document.getElementById('study-list');
const studyEmptyMessage = document.getElementById('study-empty-message');

// 週間グラフ関連
const weeklyChart = document.getElementById('weekly-chart');
const weeklyChartLegend = document.getElementById('weekly-chart-legend');
const weekLabel = document.getElementById('week-label');
const weeklyTotal = document.getElementById('weekly-total');
const prevWeekButton = document.getElementById('prev-week-button');
const nextWeekButton = document.getElementById('next-week-button');
let displayedWeekOffset = 0;

const todayStudyTime = document.getElementById('today-study-time');
const totalStudyTime = document.getElementById('total-study-time');
const subjectStudySummary = document.getElementById(
  'subject-study-summary'
);

// 勉強タイマー関連
const timerSubject = document.getElementById('timer-subject');
const timerDisplay = document.getElementById('timer-display');
const timerStatus = document.getElementById('timer-status');

const timerStartButton = document.getElementById('timer-start-button');
const timerPauseButton = document.getElementById('timer-pause-button');
const timerResumeButton = document.getElementById('timer-resume-button');
const timerFinishButton = document.getElementById('timer-finish-button');

// データを読み込む
let todos = loadTodos();
let studyRecords = loadStudyRecords();
let timerState = loadTimerState();

// 予定日の初期値を今日にする
deadlineInput.value = getToday();

// 勉強した日付の初期値を今日にする
studyDate.value = getToday();

// 画面を表示
render();
renderStudy();
renderTimer();
updateCurrentSchedule();

// 時計と今日の予定を定期的に更新
setInterval(updateCurrentSchedule, 1000);

// タイマー表示を定期的に更新
setInterval(updateTimerDisplay, 250);


// -------------------------
// 共通処理
// -------------------------

// 今日の日付を取得
function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// 日付を日本語形式に変換
function formatDate(date) {
  const [year, month, day] = date.split('-');

  return `${year}年${Number(month)}月${Number(day)}日`;
}

// 分数を時間と分に変換
function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) {
    return `${mins}分`;
  }

  if (mins === 0) {
    return `${hours}時間`;
  }

  return `${hours}時間${mins}分`;
}


// -------------------------
// 現在時刻・今日の予定表示
// -------------------------

function updateCurrentSchedule() {
  const now = new Date();
  const today = getToday();

  const dateText = now.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });

  currentDateDisplay.textContent = dateText;

  currentTimeDisplay.textContent = now.toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const todaysTodos = todos
    .filter(todo => !todo.completed && todo.deadline === today && todo.time)
    .sort((a, b) => a.time.localeCompare(b.time));

  if (todaysTodos.length === 0) {
    currentTaskLabel.textContent = '今やること';
    currentTaskDisplay.textContent = '予定はありません ☁';
    currentTaskTime.textContent =
      '今日の予定を追加すると、ここに表示されます。';
    return;
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let current = null;
  let next = null;

  for (let i = 0; i < todaysTodos.length; i++) {
    const todo = todaysTodos[i];

    const [hour, minute] = todo.time.split(':').map(Number);
    const startMinutes = hour * 60 + minute;

    const nextTodo = todaysTodos[i + 1];

    const nextStart = nextTodo
      ? Number(nextTodo.time.slice(0, 2)) * 60 +
        Number(nextTodo.time.slice(3, 5))
      : Infinity;

    const endMinutes = todo.endTime
      ? Number(todo.endTime.slice(0, 2)) * 60 +
        Number(todo.endTime.slice(3, 5))
      : nextStart;

    if (startMinutes <= nowMinutes && nowMinutes < endMinutes) {
      current = todo;
    }

    if (!next && startMinutes > nowMinutes) {
      next = todo;
    }
  }

  if (current) {
    currentTaskLabel.textContent = '今やること';
    currentTaskDisplay.textContent = current.text;

    currentTaskTime.textContent =
      `予定時間 ${current.time}〜${current.endTime || '終了時刻未設定'}` +
      (next ? `　｜　次は ${next.time}「${next.text}」` : '');

  } else if (next) {
    currentTaskLabel.textContent = '次の予定';
    currentTaskDisplay.textContent = next.text;

    currentTaskTime.textContent =
      `今日は ${next.time}〜${next.endTime || '終了時刻未設定'} から！`;

  } else {
    currentTaskLabel.textContent = '今やること';
    currentTaskDisplay.textContent = '予定の時間は終了しました ☀';
    currentTaskTime.textContent =
      'おつかれさま！必要なら次の予定を追加しよう。';
  }
}


// -------------------------
// ToDo管理
// -------------------------

// ToDoを読み込む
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

// ToDoを保存して画面更新
function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  render();
}

// ToDoを追加
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  const deadline = deadlineInput.value;
  const time = todoTimeInput.value;
  const endTime = todoEndTimeInput.value;

  if (!text) return;

  if (Boolean(time) !== Boolean(endTime)) {
    alert('開始時刻と終了時刻を両方入力してください。');
    return;
  }

  if (time && endTime && endTime <= time) {
    alert('終了時刻は開始時刻より後に設定してください。');
    return;
  }

  todos.push({
    id: crypto.randomUUID(),
    text,
    deadline,
    time,
    endTime,
    completed: false
  });

  input.value = '';
  deadlineInput.value = getToday();
  todoTimeInput.value = '';
  todoEndTimeInput.value = '';

  saveAndRender();
  input.focus();
});

// ToDoを表示
function render() {
  list.replaceChildren();

  // 件数を集計
  const completed = todos.filter(todo => todo.completed).length;
  const remaining = todos.length - completed;

  remainingCount.textContent = remaining;
  completedCount.textContent = completed;

  for (const todo of todos) {
    const item = document.createElement('li');

    item.className = 'todo-item' +
      (todo.completed ? ' completed' : '');

    // チェックボックス
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);
    check.setAttribute('aria-label', todo.text + 'を完了にする');

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    // ToDoの内容
    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    // 予定日と時刻
    const deadline = document.createElement('span');
    deadline.className = 'deadline';

    if (todo.deadline) {
      deadline.textContent =
        '📅 予定日：' + formatDate(todo.deadline) +
        (todo.time
          ? '　🕒 ' + todo.time +
            (todo.endTime ? '〜' + todo.endTime : '〜終了未設定')
          : '　🕒 時刻未設定');

      if (!todo.completed) {
        if (todo.deadline < getToday()) {
          deadline.textContent += '（期限切れ）';
          deadline.classList.add('overdue');

        } else if (todo.deadline === getToday()) {
          deadline.textContent += '（今日まで）';
          deadline.classList.add('today');
        }
      }

    } else {
      deadline.textContent = '📅 予定日：未設定';
    }

    // 削除ボタン
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';
    deleteButton.setAttribute('aria-label', todo.text + 'を削除');

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(item => item.id !== todo.id);
      saveAndRender();
    });

    item.append(check, text, deleteButton, deadline);
    list.append(item);
  }

  emptyMessage.hidden = todos.length > 0;
  updateCurrentSchedule();
}


// -------------------------
// 勉強記録管理
// -------------------------

// 勉強記録を読み込む
function loadStudyRecords() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STUDY_STORAGE_KEY) || '[]'
    );

    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

// 勉強記録を保存
function saveStudyRecords() {
  localStorage.setItem(
    STUDY_STORAGE_KEY,
    JSON.stringify(studyRecords)
  );

  renderStudy();
}

// 勉強記録を追加
studyForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const subject = studySubject.value;
  const minutes = Number(studyMinutes.value);
  const date = studyDate.value;
  const memo = studyMemo.value.trim();

  if (
    !SUBJECTS.includes(subject) ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 1440 ||
    !date
  ) {
    return;
  }

  // 今日より未来の日付は登録できない
  if (date > getToday()) {
    alert('勉強した日には今日までの日付を選んでください。');
    return;
  }

  studyRecords.push({
    id: crypto.randomUUID(),
    subject,
    minutes,
    date,
    memo
  });

  // 入力欄をリセット
  studySubject.value = '';
  studyMinutes.value = '';
  studyMemo.value = '';
  studyDate.value = getToday();

  saveStudyRecords();
});

// 勉強時間を集計して表示
function renderStudy() {
  studyList.replaceChildren();

  // 今日の勉強時間
  const todayMinutes = studyRecords
    .filter(record => record.date === getToday())
    .reduce((sum, record) => sum + Number(record.minutes), 0);

  // 全期間の勉強時間
  const totalMinutes = studyRecords
    .reduce((sum, record) => sum + Number(record.minutes), 0);

  todayStudyTime.textContent = formatMinutes(todayMinutes);
  totalStudyTime.textContent = formatMinutes(totalMinutes);

  // 教科別の勉強時間を集計
  subjectStudySummary.replaceChildren();

  for (const subjectName of SUBJECTS) {
    const subjectMinutes = studyRecords
      .filter(record => record.subject === subjectName)
      .reduce((sum, record) => sum + Number(record.minutes), 0);

    const card = document.createElement('div');
    card.className = 'subject-summary-card';

    const name = document.createElement('span');
    name.textContent = subjectName;

    const time = document.createElement('p');
    time.textContent = formatMinutes(subjectMinutes);

    card.append(name, time);
    subjectStudySummary.append(card);
  }

  // 新しい日付の記録から表示
  const sortedRecords = [...studyRecords].sort((a, b) => {
    return b.date.localeCompare(a.date);
  });

  for (const record of sortedRecords) {
    const item = document.createElement('li');
    item.className = 'study-item';

    // 記録内容
    const main = document.createElement('div');
    main.className = 'study-item-main';

    const subject = document.createElement('p');
    subject.className = 'study-subject';
    subject.textContent = '📚 ' + record.subject;

    const date = document.createElement('p');
    date.className = 'study-date';
    date.textContent = '📅 ' + formatDate(record.date);

    const duration = document.createElement('p');
    duration.className = 'study-duration';
    duration.textContent = '⏱ ' +
      formatMinutes(Number(record.minutes));

    main.append(subject, date, duration);

    // 勉強した内容
    if (record.memo) {
      const memo = document.createElement('p');
      memo.className = 'study-memo';
      memo.textContent = record.memo;
      main.append(memo);
    }

    // 削除ボタン
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'study-delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      record.subject + 'の勉強記録を削除'
    );

    deleteButton.addEventListener('click', () => {
      studyRecords = studyRecords.filter(
        item => item.id !== record.id
      );

      saveStudyRecords();
    });

    item.append(main, deleteButton);
    studyList.append(item);
  }

  // 記録がない場合
  studyEmptyMessage.hidden = studyRecords.length > 0;

  // 週間グラフも更新
  renderWeeklyChart();
}


// -------------------------
// 週間勉強時間グラフ
// -------------------------

// 日付文字列をローカル時間の日付として扱う
function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// 日付を YYYY-MM-DD 形式にする
function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// 表示する週の月曜日を取得
function getDisplayedWeekStart() {
  const today = parseLocalDate(getToday());
  const dayOfWeek = today.getDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;

  today.setDate(
    today.getDate() - daysSinceMonday + displayedWeekOffset * 7
  );

  today.setHours(0, 0, 0, 0);

  return today;
}

// 週間グラフを描画
function renderWeeklyChart() {
  const weekStart = getDisplayedWeekStart();
  const weekEnd = new Date(weekStart);

  weekEnd.setDate(weekEnd.getDate() + 6);

  const dateOptions = {
    month: 'numeric',
    day: 'numeric'
  };

  weekLabel.textContent =
    `${weekStart.toLocaleDateString('ja-JP', dateOptions)} ～ ` +
    `${weekEnd.toLocaleDateString('ja-JP', dateOptions)}`;

  prevWeekButton.disabled = false;
  nextWeekButton.disabled = displayedWeekOffset >= 0;

  const weeklyMinutes = SUBJECTS.map(() => 0);
  const dailyData = [];

  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const date = new Date(weekStart);

    date.setDate(weekStart.getDate() + dayIndex);

    const dateString = toDateString(date);

    const subjectMinutes = SUBJECTS.map(subjectName => {
      return studyRecords
        .filter(record =>
          record.date === dateString &&
          record.subject === subjectName
        )
        .reduce(
          (sum, record) => sum + Number(record.minutes || 0),
          0
        );
    });

    subjectMinutes.forEach((minutes, index) => {
      weeklyMinutes[index] += minutes;
    });

    dailyData.push({
      dateString,
      date,
      subjectMinutes,
      total: subjectMinutes.reduce(
        (sum, minutes) => sum + minutes,
        0
      )
    });
  }

  const totalMinutes = weeklyMinutes.reduce(
    (sum, minutes) => sum + minutes,
    0
  );

  weeklyTotal.textContent =
    `1週間の合計：${formatMinutes(totalMinutes)}`;

  const maxDailyMinutes = Math.max(
    1,
    ...dailyData.map(day => day.total)
  );

  const dayNames = ['月', '火', '水', '木', '金', '土', '日'];

  weeklyChart.replaceChildren();

  dailyData.forEach((day, dayIndex) => {
    const column = document.createElement('div');
    column.className = 'weekly-chart-column';

    const totalLabel = document.createElement('span');
    totalLabel.className = 'weekly-chart-day-total';

    totalLabel.textContent =
      day.total > 0 ? formatMinutes(day.total) : ' ';

    const barArea = document.createElement('div');
    barArea.className = 'weekly-chart-bar-area';

    const stack = document.createElement('div');
    stack.className = 'weekly-chart-stack';

    stack.setAttribute(
      'aria-label',
      `${dayNames[dayIndex]}曜日 ${formatDate(day.dateString)}：${formatMinutes(day.total)}`
    );

    SUBJECTS.forEach((subjectName, subjectIndex) => {
      const minutes = day.subjectMinutes[subjectIndex];

      if (minutes <= 0) return;

      const segment = document.createElement('div');

      segment.className =
        `weekly-chart-segment subject-color-${subjectIndex}`;

      segment.style.height =
        `${(minutes / maxDailyMinutes) * 140}px`;

      segment.title =
        `${subjectName}：${formatMinutes(minutes)}`;

      stack.append(segment);
    });

    if (day.total === 0) {
      stack.classList.add('weekly-chart-empty-bar');
    }

    barArea.append(stack);

    const dayLabel = document.createElement('span');
    dayLabel.className = 'weekly-chart-day-label';
    dayLabel.textContent = dayNames[dayIndex];

    const dateLabel = document.createElement('span');
    dateLabel.className = 'weekly-chart-date-label';

    dateLabel.textContent =
      `${day.date.getMonth() + 1}/${day.date.getDate()}`;

    column.append(
      totalLabel,
      barArea,
      dayLabel,
      dateLabel
    );

    weeklyChart.append(column);
  });

  // 教科の色と名前を表示
  weeklyChartLegend.replaceChildren();

  SUBJECTS.forEach((subjectName, index) => {
    const legendItem = document.createElement('span');
    legendItem.className = 'weekly-chart-legend-item';

    const color = document.createElement('span');

    color.className =
      `weekly-chart-legend-color subject-color-${index}`;

    const name = document.createElement('span');
    name.textContent = subjectName;

    legendItem.append(color, name);
    weeklyChartLegend.append(legendItem);
  });
}

// 前の週・次の週へ切り替え
prevWeekButton.addEventListener('click', () => {
  displayedWeekOffset -= 1;
  renderWeeklyChart();
});

nextWeekButton.addEventListener('click', () => {
  if (displayedWeekOffset >= 0) return;

  displayedWeekOffset += 1;
  renderWeeklyChart();
});


// -------------------------
// 勉強タイマー
// -------------------------

// タイマーの状態を読み込む
function loadTimerState() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(TIMER_STORAGE_KEY) || 'null'
    );

    if (!stored || typeof stored !== 'object') {
      return createEmptyTimer();
    }

    if (
      !SUBJECTS.includes(stored.subject) ||
      !Number.isFinite(stored.elapsedMs) ||
      stored.elapsedMs < 0
    ) {
      return createEmptyTimer();
    }

    return {
      subject: stored.subject,
      elapsedMs: stored.elapsedMs,
      startedAt: Number.isFinite(stored.startedAt)
        ? stored.startedAt
        : null,
      date: stored.date || getToday()
    };

  } catch {
    return createEmptyTimer();
  }
}

// 初期状態のタイマーを作る
function createEmptyTimer() {
  return {
    subject: '国語',
    elapsedMs: 0,
    startedAt: null,
    date: getToday()
  };
}

// タイマーが動いているか確認
function isTimerRunning() {
  return timerState.startedAt !== null;
}

// タイマーの経過時間を取得
function getElapsedTime() {
  let elapsed = timerState.elapsedMs;

  if (isTimerRunning()) {
    elapsed += Date.now() - timerState.startedAt;
  }

  return Math.max(0, elapsed);
}

// タイマーの状態を保存
function saveTimerState() {
  localStorage.setItem(
    TIMER_STORAGE_KEY,
    JSON.stringify(timerState)
  );
}

// 経過時間を「時：分：秒」に変換
function formatTimerTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0')
  ].join(':');
}

// タイマーの表示を更新
function updateTimerDisplay() {
  timerDisplay.textContent =
    formatTimerTime(getElapsedTime());
}

// タイマー画面の状態を更新
function renderTimer() {
  updateTimerDisplay();

  const running = isTimerRunning();
  const hasTime = timerState.elapsedMs > 0 || running;

  // ボタンの表示切り替え
  timerStartButton.hidden = hasTime;
  timerPauseButton.hidden = !running;
  timerResumeButton.hidden = !hasTime || running;
  timerFinishButton.hidden = !hasTime;

  // 計測中は教科を変更できない
  timerSubject.disabled = hasTime;

  if (running) {
    timerStatus.textContent =
      '📚 ' + timerState.subject + 'を勉強中！';

  } else if (hasTime) {
    timerStatus.textContent =
      '⏸ 一時停止中（' + timerState.subject + '）';

  } else {
    timerStatus.textContent = '勉強を始めよう！';
  }
}

// タイマーをスタート
timerStartButton.addEventListener('click', () => {
  timerState = {
    subject: timerSubject.value,
    elapsedMs: 0,
    startedAt: Date.now(),
    date: getToday()
  };

  saveTimerState();
  renderTimer();
});

// タイマーを一時停止
timerPauseButton.addEventListener('click', () => {
  if (!isTimerRunning()) return;

  timerState.elapsedMs = getElapsedTime();
  timerState.startedAt = null;

  saveTimerState();
  renderTimer();
});

// タイマーを再開
timerResumeButton.addEventListener('click', () => {
  if (isTimerRunning()) return;

  timerState.startedAt = Date.now();

  saveTimerState();
  renderTimer();
});

// タイマーを終了して勉強記録に追加
timerFinishButton.addEventListener('click', () => {
  const elapsedMs = getElapsedTime();
  const minutes = Math.floor(elapsedMs / 60000);

  // 1分未満の場合は記録しない
  if (minutes < 1) {
    alert(
      '1分以上勉強すると記録できます。もう少し続けてみよう！'
    );
    return;
  }

  const subject = timerState.subject;
  const date = timerState.date || getToday();

  // 勉強記録に自動追加
  studyRecords.push({
    id: crypto.randomUUID(),
    subject,
    minutes,
    date,
    memo: '勉強タイマーで記録'
  });

  saveStudyRecords();

  // タイマーをリセット
  timerState = createEmptyTimer();

  saveTimerState();

  timerSubject.value = '国語';
  renderTimer();

  alert(
    subject + 'の勉強時間を' +
    formatMinutes(minutes) +
    'として記録しました！'
  );
});