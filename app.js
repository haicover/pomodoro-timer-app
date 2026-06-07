/* ==========================================================================
   ZENFOCUS CENTRAL APPLICATION CONTROLLER & STATE MACHINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // --- APPLICATION STATE ---
  const state = {
    timerId: null,
    status: 'idle', // 'idle' | 'running' | 'paused'
    mode: 'focus',  // 'focus' | 'shortBreak' | 'longBreak'
    timeRemaining: 25 * 60, // in seconds
    totalDuration: 25 * 60, // current mode starting seconds
    cycleCount: 1,
    
    // Linked active task
    activeTaskId: null,
    
    // Configurations
    settings: {
      workDuration: 25,
      shortBreak: 5,
      longBreak: 15,
      cycleInterval: 4,
      theme: 'midnight',
      clockStyle: 'circular',
      soundAlert: true,
      flashAlert: false,
      vibrateAlert: true,
      preventLeave: true
    },
    
    // Tasks list
    tasks: [],
    
    // Active filters
    filterCategory: 'all'
  };

  // SVG Circumference for Circular progress
  const CIRCUMFERENCE = 2 * Math.PI * 130; // r = 130 -> 816.814

  // --- DOM ELEMENT REFERENCES ---
  // Header
  const btnStats = document.getElementById('btn-stats');
  const btnSettings = document.getElementById('btn-settings');
  const btnThemeToggle = document.getElementById('btn-theme-toggle');
  
  // Timer Display
  const timerDisplay = document.getElementById('timer-display');
  const timerStatusText = document.getElementById('timer-status-text');
  const timerCycleIndicator = document.getElementById('timer-cycle-indicator');
  const timerProgressCircle = document.getElementById('timer-progress');
  const timerCard = document.querySelector('.timer-card');
  
  // Timer Controls
  const btnPlayPause = document.getElementById('btn-play-pause');
  const btnReset = document.getElementById('btn-reset');
  const btnSkip = document.getElementById('btn-skip');
  const modeTabs = document.querySelectorAll('.mode-tab');
  
  // Active Task HUD
  const activeTaskHud = document.getElementById('active-task-hud');
  const hudTaskTitle = document.getElementById('hud-task-title');
  const hudTaskCategory = document.getElementById('hud-task-category');
  const hudTaskPomodoros = document.getElementById('hud-task-pomodoros');
  const btnCompleteHud = document.getElementById('btn-complete-hud');
  const btnDetachTask = document.getElementById('btn-detach-task');
  
  // Ambient Music Panel
  const ambientToggle = document.getElementById('ambient-toggle');
  const ambientVolume = document.getElementById('ambient-volume');
  const volumeVal = document.getElementById('volume-val');
  const sleepTimer = document.getElementById('sleep-timer');
  const sleepTimerRemaining = document.getElementById('sleep-timer-remaining');
  const soundscapeButtons = document.querySelectorAll('.soundscape-btn');
  
  // Task Manager Panel
  const btnToggleAddTask = document.getElementById('btn-toggle-add-task');
  const addTaskPanel = document.getElementById('add-task-panel');
  const addTaskForm = document.getElementById('add-task-form');
  const btnCancelAdd = document.getElementById('btn-cancel-add');
  
  // Task Inputs
  const inputTaskName = document.getElementById('task-name');
  const inputTaskCategory = document.getElementById('task-category');
  const inputTaskPriority = document.getElementById('task-priority');
  const inputTaskDeadline = document.getElementById('task-deadline');
  const inputTaskTargetPomo = document.getElementById('task-target-pomo');
  
  // Filter pills
  const filterPills = document.querySelectorAll('.filter-pill');
  
  // Lists
  const listTodo = document.getElementById('task-list-todo');
  const listCompleted = document.getElementById('task-list-completed');
  const btnToggleCompleted = document.getElementById('btn-toggle-completed');
  const completedCountSpan = document.getElementById('completed-count');
  const todoCountSpan = document.getElementById('todo-count');
  
  // History list
  const interruptionLog = document.getElementById('interruption-log');
  
  // Modals & Forms
  const statsOverlay = document.getElementById('stats-overlay');
  const settingsOverlay = document.getElementById('settings-overlay');
  const interruptionOverlay = document.getElementById('interruption-overlay');
  
  const settingsForm = document.getElementById('settings-form');
  const interruptionForm = document.getElementById('interruption-form');
  
  // Settings fields
  const setWork = document.getElementById('settings-work-duration');
  const setShort = document.getElementById('settings-short-break');
  const setLong = document.getElementById('settings-long-break');
  const setCycles = document.getElementById('settings-cycle-interval');
  const setClockStyle = document.getElementById('settings-clock-style');
  const setSoundAlert = document.getElementById('settings-sound-alert');
  const setFlashAlert = document.getElementById('settings-flash-alert');
  const setVibrateAlert = document.getElementById('settings-vibrate-alert');
  const setPreventLeave = document.getElementById('settings-prevent-leave');
  
  // Overlays
  const flashOverlay = document.getElementById('flash-overlay');

  // --- INITIALIZATION ---
  function init() {
    loadSettings();
    loadTasks();
    
    // Initialize Circular Progress ring stroke
    if (timerProgressCircle) {
      timerProgressCircle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
      updateProgressRing(0);
    }
    
    // Set default values in Timer
    resetTimerValues();
    updateTimerDisplay();
    
    // Render Tasks list
    renderTasks();
    
    // Initialize Dashboard Statistics & Charts
    window.zenCharts.updateDashboard();
    renderInterruptionHistory();
    
    // Load and apply themes
    applyTheme(state.settings.theme);
    applyClockStyle(state.settings.clockStyle);
    
    // Setup Audio Engine callbacks
    window.zenAudio.onSleepTimerTick = (remainingSeconds, isActive) => {
      if (isActive) {
        sleepTimerRemaining.classList.remove('hidden');
        const mins = Math.floor(remainingSeconds / 60);
        const secs = remainingSeconds % 60;
        sleepTimerRemaining.innerText = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
      } else {
        sleepTimerRemaining.classList.add('hidden');
        sleepTimer.value = "0";
      }
    };
    
    window.zenAudio.onSleepTimerEnd = () => {
      ambientToggle.checked = false;
      soundscapeButtons.forEach(b => b.classList.remove('active'));
    };
    
    // Ask for Notification Permissions
    requestNotificationPermission();
    
    // Setup standard SVG icons replacement
    lucide.createIcons();
  }

  // --- STORAGE & SETTINGS LOADERS ---
  function loadSettings() {
    const savedSettings = localStorage.getItem('zenfocus_settings');
    if (savedSettings) {
      state.settings = { ...state.settings, ...JSON.parse(savedSettings) };
    }
    
    // Sync settings fields in Modal UI
    setWork.value = state.settings.workDuration;
    setShort.value = state.settings.shortBreak;
    setLong.value = state.settings.longBreak;
    setCycles.value = state.settings.cycleInterval;
    setClockStyle.value = state.settings.clockStyle;
    setSoundAlert.checked = state.settings.soundAlert;
    setFlashAlert.checked = state.settings.flashAlert;
    setVibrateAlert.checked = state.settings.vibrateAlert;
    setPreventLeave.checked = state.settings.preventLeave;
  }

  function saveSettings() {
    localStorage.setItem('zenfocus_settings', JSON.stringify(state.settings));
  }

  function loadTasks() {
    const savedTasks = localStorage.getItem('zenfocus_tasks');
    if (savedTasks) {
      state.tasks = JSON.parse(savedTasks);
    } else {
      // Dummy first task
      state.tasks = [
        {
          id: 'task_1',
          title: 'Khám phá tính năng ứng dụng ZenFocus 🍅',
          category: 'Study',
          priority: 'High',
          deadline: new Date().toISOString().split('T')[0],
          targetPomo: 1,
          completedPomo: 0,
          interruptedPomo: 0,
          completed: false,
          createdAt: new Date().toISOString()
        }
      ];
      localStorage.setItem('zenfocus_tasks', JSON.stringify(state.tasks));
    }
  }

  function saveTasksToStorage() {
    localStorage.setItem('zenfocus_tasks', JSON.stringify(state.tasks));
  }

  // --- THEME & STYLE MODIFIERS ---
  function applyTheme(themeName) {
    // Remove active theme classes
    document.body.classList.remove('theme-midnight', 'theme-cyberpunk', 'theme-aurora', 'theme-forest');
    document.body.classList.add(`theme-${themeName}`);
    
    // Mark theme choice in Settings modal options
    document.querySelectorAll('.theme-option').forEach(opt => {
      opt.classList.remove('active');
      if (opt.dataset.theme === themeName) {
        opt.classList.add('active');
      }
    });

    state.settings.theme = themeName;
    saveSettings();
    
    // Trigger chart theme updates
    window.zenCharts.updateChartThemes();
  }

  function applyClockStyle(style) {
    if (style === 'minimalist') {
      timerCard.classList.add('clock-style-minimalist');
    } else {
      timerCard.classList.remove('clock-style-minimalist');
    }
    state.settings.clockStyle = style;
    saveSettings();
  }

  // Toggle Dark/Light Mode
  function toggleLightMode() {
    document.body.classList.toggle('light-mode');
    
    // Change icons if needed
    const themeIcon = btnThemeToggle.querySelector('i');
    if (document.body.classList.contains('light-mode')) {
      btnThemeToggle.setAttribute('title', 'Chuyển chế độ Tối');
    } else {
      btnThemeToggle.setAttribute('title', 'Chuyển chế độ Sáng');
    }
    
    // Sync chart theme colors
    window.zenCharts.updateChartThemes();
  }

  // --- TIMER STATE MACHINE CONTROLLERS ---
  
  function getDurationSeconds(mode) {
    if (mode === 'focus') return state.settings.workDuration * 60;
    if (mode === 'shortBreak') return state.settings.shortBreak * 60;
    if (mode === 'longBreak') return state.settings.longBreak * 60;
    return 25 * 60;
  }

  function resetTimerValues() {
    state.timeRemaining = getDurationSeconds(state.mode);
    state.totalDuration = state.timeRemaining;
    updateProgressRing(0);
  }

  function switchMode(newMode) {
    // Clean timer
    stopInterval();
    state.status = 'idle';
    state.mode = newMode;
    
    // Reset indicators
    resetTimerValues();
    updateTimerDisplay();
    
    // Dynamic visual shift: change background depending on Focus vs Break
    document.body.classList.remove('body-focus', 'body-break', 'body-longbreak');
    if (newMode === 'focus') {
      document.body.classList.add('body-focus');
      timerStatusText.innerText = "SẴN SÀNG TẬP TRUNG";
    } else if (newMode === 'shortBreak') {
      document.body.classList.add('body-break');
      timerStatusText.innerText = "THƯ GIÃN NGẮN";
    } else if (newMode === 'longBreak') {
      document.body.classList.add('body-longbreak');
      timerStatusText.innerText = "THƯ GIÃN DÀI";
    }

    // Update Mode tabs
    modeTabs.forEach(tab => {
      tab.classList.remove('active');
      if (tab.dataset.mode === newMode) {
        tab.classList.add('active');
      }
    });

    // Update play button display
    btnPlayPause.querySelector('.play-icon').classList.remove('hidden');
    btnPlayPause.querySelector('.pause-icon').classList.add('hidden');
    
    updateTabTitle();
    lucide.createIcons();
  }

  function startTimer() {
    if (state.status === 'running') return;
    
    // Initialize audio system if needed
    window.zenAudio.init();

    state.status = 'running';
    btnPlayPause.querySelector('.play-icon').classList.add('hidden');
    btnPlayPause.querySelector('.pause-icon').classList.remove('hidden');
    
    if (state.mode === 'focus') {
      timerStatusText.innerText = "ĐANG TẬP TRUNG";
    } else if (state.mode === 'shortBreak') {
      timerStatusText.innerText = "ĐANG NGHỈ NGƠI";
    } else if (state.mode === 'longBreak') {
      timerStatusText.innerText = "ĐANG NGHỈ DÀI";
    }

    state.timerId = setInterval(tick, 1000);
    updateTabTitle();
  }

  function pauseTimer() {
    if (state.status !== 'running') return;
    
    stopInterval();
    state.status = 'paused';
    
    btnPlayPause.querySelector('.play-icon').classList.remove('hidden');
    btnPlayPause.querySelector('.pause-icon').classList.add('hidden');
    
    timerStatusText.innerText = "TẠM DỪNG";
    updateTabTitle();
  }

  function stopInterval() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function handleReset() {
    if (state.status === 'running' || state.status === 'paused') {
      if (state.mode === 'focus') {
        // Pomodoro is active: prompt user for Interruption Reason
        openModal(interruptionOverlay);
      } else {
        // Just reset breaks directly without alert
        switchMode(state.mode);
      }
    } else {
      // Reset if idle
      resetTimerValues();
      updateTimerDisplay();
    }
  }

  function handleSkip() {
    // Automatically transition to next state
    completeCycle(true); // completed: false, skip: true
  }

  function tick() {
    if (state.timeRemaining > 0) {
      state.timeRemaining--;
      updateTimerDisplay();
      
      // Update SVG circular ring
      const elapsed = state.totalDuration - state.timeRemaining;
      const progressPercent = (elapsed / state.totalDuration) * 100;
      updateProgressRing(progressPercent);
      
      // Tab title countdown update
      if (state.timeRemaining % 5 === 0 || state.timeRemaining < 10) {
        updateTabTitle();
      }
    } else {
      // Timer finished!
      completeCycle(false); // completed: true
    }
  }

  // Update timer output
  function updateTimerDisplay() {
    const mins = Math.floor(state.timeRemaining / 60);
    const secs = state.timeRemaining % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    timerDisplay.innerText = formatted;
    
    // Cycle indicator
    timerCycleIndicator.innerText = `Chu kỳ: ${state.cycleCount}/${state.settings.cycleInterval}`;
  }

  // Update circular SVG offset
  function updateProgressRing(percent) {
    if (!timerProgressCircle) return;
    const offset = CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;
    timerProgressCircle.style.strokeDashoffset = offset;
  }

  // Update window document tab title
  function updateTabTitle() {
    const mins = Math.floor(state.timeRemaining / 60);
    const secs = state.timeRemaining % 60;
    const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    
    let emoji = "🍅";
    let status = "Làm việc";
    
    if (state.mode === 'shortBreak') {
      emoji = "🟢";
      status = "Nghỉ ngắn";
    } else if (state.mode === 'longBreak') {
      emoji = "🔵";
      status = "Nghỉ dài";
    }

    if (state.status === 'running') {
      document.title = `${emoji} ${timeFormatted} | ${status} - ZenFocus`;
    } else if (state.status === 'paused') {
      document.title = `⏸️ ${timeFormatted} | Tạm dừng - ZenFocus`;
    } else {
      document.title = `ZenFocus | Pomodoro Timer`;
    }
  }

  // Handle cycle end (either complete naturally or skipped/interrupted)
  function completeCycle(isSkipped = false) {
    stopInterval();
    
    // Trigger physical bells and alerts if naturally finished
    if (!isSkipped) {
      triggerNotifications();
    }

    const currentMode = state.mode;
    let nextMode = 'focus';
    
    if (currentMode === 'focus') {
      const activeTask = state.tasks.find(t => t.id === state.activeTaskId);
      const minutesFocused = Math.round(state.totalDuration / 60);
      
      if (!isSkipped) {
        // 1. Success Pomodoro Focus Session completed!
        if (activeTask) {
          activeTask.completedPomo++;
          saveTasksToStorage();
          renderTasks();
          updateActiveTaskHUD();
        }
        
        // Log to history
        const sessionLog = {
          id: 'focus_' + Date.now(),
          type: 'focus',
          duration: minutesFocused,
          completed: true,
          timestamp: new Date().toISOString(),
          taskName: activeTask ? activeTask.title : 'Phiên tập trung tự do',
          taskCategory: activeTask ? activeTask.category : 'Work'
        };
        window.zenCharts.saveSession(sessionLog);
        
        // Transition modes
        if (state.cycleCount >= state.settings.cycleInterval) {
          nextMode = 'longBreak';
          state.cycleCount = 1; // Reset cycles
        } else {
          nextMode = 'shortBreak';
          state.cycleCount++; // Increment cycle count
        }
      } else {
        // Skipped focus: treats as skipped focus (does not log completed, but logs as interrupted)
        if (activeTask) {
          activeTask.interruptedPomo++;
          saveTasksToStorage();
          renderTasks();
        }
        
        const sessionLog = {
          id: 'focus_' + Date.now(),
          type: 'focus',
          duration: Math.round((state.totalDuration - state.timeRemaining) / 60),
          completed: false,
          timestamp: new Date().toISOString(),
          taskName: activeTask ? activeTask.title : 'Phiên tập trung tự do',
          taskCategory: activeTask ? activeTask.category : 'Work',
          interruptionReason: 'Skipped',
          interruptionNotes: 'Người dùng nhấn Bỏ qua'
        };
        window.zenCharts.saveSession(sessionLog);
        renderInterruptionHistory();
        
        // Advance anyway
        if (state.cycleCount >= state.settings.cycleInterval) {
          nextMode = 'longBreak';
          state.cycleCount = 1;
        } else {
          nextMode = 'shortBreak';
          state.cycleCount++;
        }
      }
    } else {
      // Break mode finished
      nextMode = 'focus';
      
      // Log break to history just for logging
      const breakLog = {
        id: 'break_' + Date.now(),
        type: currentMode,
        duration: Math.round(state.totalDuration / 60),
        completed: true,
        timestamp: new Date().toISOString(),
        taskName: currentMode === 'shortBreak' ? 'Nghỉ ngắn' : 'Nghỉ dài',
        taskCategory: 'Health'
      };
      window.zenCharts.saveSession(breakLog);
    }
    
    // Switch to next mode
    switchMode(nextMode);
  }

  // Notifications triggering
  function triggerNotifications() {
    // 1. Synthesize Bell Sound
    if (state.settings.soundAlert) {
      window.zenAudio.playChimeNotification();
    }
    
    // 2. Vibration
    if (state.settings.vibrateAlert) {
      window.zenAudio.vibrateDevice();
    }
    
    // 3. Screen Flash Overlay
    if (state.settings.flashAlert) {
      const flashClass = state.mode === 'focus' ? 'flash-active' : 'flash-focus-active';
      flashOverlay.classList.add(flashClass);
      
      // Clean overlay after 3 seconds
      setTimeout(() => {
        flashOverlay.classList.remove('flash-active', 'flash-focus-active');
      }, 3000);
    }
    
    // 4. Web System Notification
    sendSystemNotification();
  }

  // System Notification Sender
  function sendSystemNotification() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    
    let title = "ZenFocus";
    let body = "Hết giờ làm việc rồi! Nghỉ ngơi chút nhé.";
    
    if (state.mode === 'shortBreak' || state.mode === 'longBreak') {
      title = "Hết giờ nghỉ!";
      body = "Chu kỳ nghỉ đã kết thúc. Hãy quay lại tập trung nào!";
    }
    
    new Notification(title, {
      body: body,
      icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🍅</text></svg>'
    });
  }

  function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }

  // --- TASK MANAGER CRUD ENGINE ---

  // Add Task handler
  addTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = inputTaskName.value.trim();
    if (!title) return;
    
    const category = inputTaskCategory.value;
    const priority = inputTaskPriority.value;
    const deadline = inputTaskDeadline.value || null;
    const targetPomo = parseInt(inputTaskTargetPomo.value) || 1;
    
    const newTask = {
      id: 'task_' + Date.now(),
      title,
      category,
      priority,
      deadline,
      targetPomo,
      completedPomo: 0,
      interruptedPomo: 0,
      completed: false,
      createdAt: new Date().toISOString()
    };
    
    state.tasks.push(newTask);
    saveTasksToStorage();
    renderTasks();
    
    // Reset form
    addTaskForm.reset();
    inputTaskTargetPomo.value = 1;
    addTaskPanel.classList.add('hidden');
    
    lucide.createIcons();
  });

  // Toggle tasks list filters
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      
      state.filterCategory = pill.dataset.filter;
      renderTasks();
    });
  });

  // Render Tasks to DOM
  function renderTasks() {
    listTodo.innerHTML = '';
    listCompleted.innerHTML = '';
    
    // Sort tasks: Incomplete (High priority first, then closer deadlines), then Completed
    let filteredTasks = [...state.tasks];
    
    // Filter by category
    if (state.filterCategory !== 'all') {
      if (state.filterCategory === 'active') {
        filteredTasks = filteredTasks.filter(t => t.id === state.activeTaskId && !t.completed);
      } else {
        filteredTasks = filteredTasks.filter(t => t.category === state.filterCategory);
      }
    }
    
    // Sort logic
    const priorityWeight = { 'High': 3, 'Medium': 2, 'Low': 1 };
    filteredTasks.sort((a, b) => {
      // Uncompleted tasks first
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      
      if (!a.completed) {
        // High priority first
        if (a.priority !== b.priority) {
          return priorityWeight[b.priority] - priorityWeight[a.priority];
        }
        
        // Closest deadlines first
        if (a.deadline && b.deadline) {
          return new Date(a.deadline) - new Date(b.deadline);
        }
        return a.deadline ? -1 : 1; // tasks with deadlines first
      }
      
      // Completed tasks sort by date completed/created desc
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    let todoCount = 0;
    let completedCount = 0;

    filteredTasks.forEach(task => {
      const taskEl = createTaskDOM(task);
      
      if (task.completed) {
        listCompleted.appendChild(taskEl);
        completedCount++;
      } else {
        listTodo.appendChild(taskEl);
        todoCount++;
      }
    });

    // Update headers badge
    todoCountSpan.innerText = todoCount;
    completedCountSpan.innerText = completedCount;
    
    if (todoCount === 0) {
      listTodo.innerHTML = `
        <div class="empty-log-msg" style="padding:20px 0;">
          <i data-lucide="inbox" style="width:32px;height:32px;color:var(--text-muted);margin-bottom:8px;display:block;margin-left:auto;margin-right:auto;"></i>
          Không có công việc nào cần thực hiện.
        </div>`;
    }

    lucide.createIcons();
  }

  // Create Task DOM Node
  function createTaskDOM(task) {
    const item = document.createElement('div');
    item.className = 'task-item';
    
    // Highlight if active
    if (task.id === state.activeTaskId) {
      item.classList.add('active-running');
    }
    
    // Check if deadline is overdue
    let deadlineHTML = '';
    if (task.deadline && !task.completed) {
      const today = new Date().toISOString().split('T')[0];
      const isOverdue = task.deadline < today;
      const deadlineDate = new Date(task.deadline);
      const dateFormatted = `${deadlineDate.getDate()}/${deadlineDate.getMonth() + 1}`;
      
      deadlineHTML = `
        <span class="deadline-tag ${isOverdue ? 'deadline-overdue' : ''}" title="${isOverdue ? 'Quá hạn!' : 'Hạn chót'}">
          <i data-lucide="calendar"></i> Hạn: ${dateFormatted}
        </span>`;
    }

    item.innerHTML = `
      <div class="task-item-left">
        <button class="task-checkbox" title="${task.completed ? 'Đánh dấu chưa hoàn thành' : 'Đánh dấu đã hoàn thành'}">
          <i data-lucide="circle"></i>
          <i data-lucide="check" class="check-icon"></i>
        </button>
        <div class="task-item-details">
          <span class="task-title">${task.title}</span>
          <div class="task-meta-row">
            <span class="tag category-tag">${translateCategory(task.category)}</span>
            <span class="tag priority-tag-${task.priority.toLowerCase()}">${translatePriority(task.priority)}</span>
            ${deadlineHTML}
          </div>
        </div>
      </div>
      <div class="task-item-right">
        <span class="task-pomo-count" title="Số Pomodoro dành cho task này (Hoàn thành / Target)">
          <i data-lucide="tomato"></i> ${task.completedPomo}/${task.targetPomo}
        </span>
        <div class="task-actions">
          <button class="task-btn task-play" title="Tập trung vào task này">
            <i data-lucide="play"></i>
          </button>
          <button class="task-btn task-delete" title="Xóa task">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </div>
    `;

    // --- TASK EVENT HANDLERS ---

    // Toggle Complete Checkbox
    const checkbox = item.querySelector('.task-checkbox');
    checkbox.addEventListener('click', (e) => {
      e.stopPropagation(); // Avoid triggering card click
      toggleTaskComplete(task.id);
    });

    // Toggle Play/Focus
    const btnPlay = item.querySelector('.task-play');
    btnPlay.addEventListener('click', (e) => {
      e.stopPropagation();
      selectActiveTask(task.id);
    });

    // Toggle Delete
    const btnDelete = item.querySelector('.task-delete');
    btnDelete.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(task.id);
    });

    // Make whole card clickable to link active task
    item.addEventListener('click', () => {
      if (!task.completed) {
        selectActiveTask(task.id);
      }
    });

    return item;
  }

  // Translations
  function translateCategory(cat) {
    const dict = {
      'Work': 'Công việc',
      'Study': 'Học tập',
      'Personal': 'Cá nhân',
      'Creative': 'Sáng tạo',
      'Health': 'Sức khỏe'
    };
    return dict[cat] || cat;
  }

  function translatePriority(prio) {
    const dict = {
      'High': 'Cao',
      'Medium': 'Trung bình',
      'Low': 'Thấp'
    };
    return dict[prio] || prio;
  }

  // Toggle complete state
  function toggleTaskComplete(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    
    task.completed = !task.completed;
    
    // If completed and it was the active task, detach it
    if (task.completed && state.activeTaskId === id) {
      detachActiveTask();
    }
    
    saveTasksToStorage();
    renderTasks();
    window.zenCharts.updateDashboard();
  }

  // Delete task
  function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    if (state.activeTaskId === id) {
      detachActiveTask();
    }
    saveTasksToStorage();
    renderTasks();
    window.zenCharts.updateDashboard();
  }

  // Link active focus task
  function selectActiveTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task || task.completed) return;
    
    state.activeTaskId = id;
    
    // Update UI highlights
    renderTasks();
    updateActiveTaskHUD();
  }

  function detachActiveTask() {
    state.activeTaskId = null;
    updateActiveTaskHUD();
    renderTasks();
  }

  // Update Active Task HUD Card
  function updateActiveTaskHUD() {
    if (!state.activeTaskId) {
      activeTaskHud.classList.add('empty');
      hudTaskTitle.innerText = "Chưa chọn công việc";
      hudTaskCategory.classList.add('hidden');
      hudTaskPomodoros.classList.add('hidden');
      btnCompleteHud.classList.add('hidden');
      btnDetachTask.classList.add('hidden');
      return;
    }
    
    const task = state.tasks.find(t => t.id === state.activeTaskId);
    if (!task) {
      detachActiveTask();
      return;
    }
    
    activeTaskHud.classList.remove('empty');
    hudTaskTitle.innerText = task.title;
    
    hudTaskCategory.classList.remove('hidden');
    hudTaskCategory.innerText = translateCategory(task.category);
    
    hudTaskPomodoros.classList.remove('hidden');
    hudTaskPomodoros.innerHTML = `<i data-lucide="tomato"></i> ${task.completedPomo}/${task.targetPomo}`;
    
    btnCompleteHud.classList.remove('hidden');
    btnDetachTask.classList.remove('hidden');
    
    // Completed status toggle in HUD
    if (task.completed) {
      activeTaskHud.classList.add('completed');
    } else {
      activeTaskHud.classList.remove('completed');
    }
    
    lucide.createIcons();
  }

  // Complete Active task via HUD checkbox
  btnCompleteHud.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.activeTaskId) {
      toggleTaskComplete(state.activeTaskId);
    }
  });

  // Detach task handler
  btnDetachTask.addEventListener('click', (e) => {
    e.stopPropagation();
    detachActiveTask();
  });

  // --- INTERRUPTIONS ENGINE & HISTORY ---

  // Render Interrupted History list (today only)
  function renderInterruptionHistory() {
    interruptionLog.innerHTML = '';
    const todayStr = new Date().toISOString().split('T')[0];
    const interruptedSessions = window.zenCharts.getHistory().filter(h => 
      h.type === 'focus' && 
      !h.completed && 
      h.timestamp.startsWith(todayStr)
    );

    if (interruptedSessions.length === 0) {
      interruptionLog.innerHTML = `<li class="empty-log-msg">Chưa có phiên gián đoạn nào được ghi nhận hôm nay.</li>`;
      return;
    }

    interruptedSessions.forEach(log => {
      const li = document.createElement('li');
      li.className = 'interruption-item';
      
      const logTime = new Date(log.timestamp);
      const timeStr = `${String(logTime.getHours()).padStart(2,'0')}:${String(logTime.getMinutes()).padStart(2,'0')}`;
      
      const reasonText = translateInterruptionReason(log.interruptionReason);
      const noteStr = log.interruptionNotes ? ` - "${log.interruptionNotes}"` : '';
      
      li.innerHTML = `
        <div class="interruption-reason-text">${reasonText}${noteStr}</div>
        <div class="interruption-meta-text">Lúc ${timeStr} | ${log.taskName} (${log.duration} phút)</div>
      `;
      interruptionLog.appendChild(li);
    });
  }

  function translateInterruptionReason(reason) {
    const dict = {
      'Self-Distraction': 'Tự phân tâm (MXH, báo mạng...)',
      'External-Distraction': 'Yếu tố bên ngoài (Điện thoại, đồng nghiệp...)',
      'Task-Finished': 'Hoàn thành công việc sớm',
      'Break-Needed': 'Cần nghỉ ngơi đột xuất',
      'Skipped': 'Người dùng bỏ qua',
      'Other': 'Lý do khác'
    };
    return dict[reason] || reason;
  }

  // Interruption Form submit
  interruptionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const reason = document.getElementById('interruption-reason').value;
    const notes = document.getElementById('interruption-notes').value.trim();
    
    // Save interrupted session logs
    const activeTask = state.tasks.find(t => t.id === state.activeTaskId);
    const durationFocused = Math.round((state.totalDuration - state.timeRemaining) / 60);
    
    if (activeTask) {
      activeTask.interruptedPomo++;
      saveTasksToStorage();
      renderTasks();
    }

    const sessionLog = {
      id: 'focus_' + Date.now(),
      type: 'focus',
      duration: durationFocused,
      completed: false,
      timestamp: new Date().toISOString(),
      taskName: activeTask ? activeTask.title : 'Phiên tập trung tự do',
      taskCategory: activeTask ? activeTask.category : 'Work',
      interruptionReason: reason,
      interruptionNotes: notes
    };

    window.zenCharts.saveSession(sessionLog);
    renderInterruptionHistory();
    closeModal(interruptionOverlay);
    
    // Reset timer
    switchMode(state.mode);
    interruptionForm.reset();
  });

  // --- MODAL UTILS ---
  function openModal(modalEl) {
    modalEl.classList.remove('hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
  }

  // Close modals when clicking overlay background
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      // Ensure we only close if clicking directly on overlay background
      if (e.target === overlay) {
        // Prevent closing interruption popup directly without picking reason
        if (overlay !== interruptionOverlay) {
          closeModal(overlay);
        }
      }
    });
  });

  // --- AUDIO INTERFACE EVENT BINDINGS ---

  // Ambient Toggle Switch
  ambientToggle.addEventListener('change', () => {
    if (ambientToggle.checked) {
      // Find active sound
      const activeBtn = document.querySelector('.soundscape-btn.active');
      const soundType = activeBtn ? activeBtn.dataset.sound : 'whiteNoise';
      
      // Toggle CSS highlights
      if (!activeBtn) {
        document.querySelector('.soundscape-btn[data-sound="whiteNoise"]').classList.add('active');
      }
      
      window.zenAudio.playAmbient(soundType);
    } else {
      window.zenAudio.stopAmbient();
    }
  });

  // Soundscape grid buttons click
  soundscapeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      soundscapeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // If ambient master switch is active, play sound immediately
      if (ambientToggle.checked) {
        window.zenAudio.playAmbient(btn.dataset.sound);
      } else {
        // Toggle on master switch automatically if clicked button
        ambientToggle.checked = true;
        window.zenAudio.playAmbient(btn.dataset.sound);
      }
    });
  });

  // Volume slider input
  ambientVolume.addEventListener('input', (e) => {
    const val = e.target.value;
    volumeVal.innerText = `${Math.round(val * 100)}%`;
    window.zenAudio.setVolume(val);
  });

  // Music Sleep Timer selector
  sleepTimer.addEventListener('change', (e) => {
    const mins = parseInt(e.target.value);
    window.zenAudio.setSleepTimer(mins);
  });

  // --- GLOBAL BUTTON & MODAL BINDINGS ---
  
  // Header Buttons
  btnStats.addEventListener('click', () => {
    window.zenCharts.updateDashboard();
    openModal(statsOverlay);
  });

  btnSettings.addEventListener('click', () => {
    openModal(settingsOverlay);
  });

  btnThemeToggle.addEventListener('click', toggleLightMode);

  // Close modals buttons
  document.querySelector('.btn-close-stats').addEventListener('click', () => closeModal(statsOverlay));
  document.querySelectorAll('.btn-close-settings').forEach(btn => {
    btn.addEventListener('click', () => closeModal(settingsOverlay));
  });

  // Add Task collapsible toggle
  btnToggleAddTask.addEventListener('click', () => {
    addTaskPanel.classList.toggle('hidden');
    inputTaskName.focus();
  });

  btnCancelAdd.addEventListener('click', () => {
    addTaskPanel.classList.add('hidden');
    addTaskForm.reset();
  });

  // Completed task collapsible toggle
  btnToggleCompleted.addEventListener('click', () => {
    const completedList = document.getElementById('task-list-completed');
    completedList.classList.toggle('hidden');
    
    // Rotate chevron
    const chevron = btnToggleCompleted.querySelector('.chevron-icon');
    chevron.classList.toggle('chevron-rotated');
  });

  // Settings Save handler
  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    state.settings.workDuration = parseInt(setWork.value);
    state.settings.shortBreak = parseInt(setShort.value);
    state.settings.longBreak = parseInt(setLong.value);
    state.settings.cycleInterval = parseInt(setCycles.value);
    state.settings.soundAlert = setSoundAlert.checked;
    state.settings.flashAlert = setFlashAlert.checked;
    state.settings.vibrateAlert = setVibrateAlert.checked;
    state.settings.preventLeave = setPreventLeave.checked;
    
    // Apply changes
    applyClockStyle(setClockStyle.value);
    resetTimerValues();
    updateTimerDisplay();
    
    saveSettings();
    closeModal(settingsOverlay);
  });

  // Themes choices in settings modal
  document.querySelectorAll('.theme-option').forEach(opt => {
    opt.addEventListener('click', () => {
      applyTheme(opt.dataset.theme);
    });
  });

  // Data management events
  document.getElementById('btn-export-data').addEventListener('click', () => {
    window.zenCharts.exportData();
  });

  const importTrigger = document.getElementById('btn-import-trigger');
  const importInput = document.getElementById('import-file-input');
  
  importTrigger.addEventListener('click', () => {
    importInput.click();
  });

  importInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const success = window.zenCharts.importData(text);
      if (success) {
        alert("Nhập dữ liệu thành công!");
        loadSettings(); // reload configurations
        loadTasks(); // reload task database
        renderTasks(); // update UI
        updateActiveTaskHUD();
        renderInterruptionHistory();
      } else {
        alert("Tệp tin JSON bị lỗi hoặc không khớp định dạng!");
      }
    };
    reader.readAsText(file);
    importInput.value = ''; // clear input
  });

  document.getElementById('btn-clear-data').addEventListener('click', () => {
    if (confirm("CẢNH BÁO: Hành động này sẽ xóa vĩnh viễn tất cả lịch sử học tập, danh sách công việc và cài đặt của bạn. Bạn có muốn tiếp tục?")) {
      window.zenCharts.clearAllData();
      loadSettings();
      loadTasks();
      renderTasks();
      updateActiveTaskHUD();
      renderInterruptionHistory();
      alert("Đã xóa dữ liệu thành công.");
    }
  });

  // --- TIMER BUTTON EVENT READERS ---

  btnPlayPause.addEventListener('click', () => {
    if (state.status === 'running') {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  btnReset.addEventListener('click', handleReset);
  btnSkip.addEventListener('click', handleSkip);

  // Mode Tabs manual shifts
  modeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const selectedMode = tab.dataset.mode;
      if (selectedMode !== state.mode) {
        if (state.status === 'running' || state.status === 'paused') {
          if (confirm("Thay đổi chu kỳ sẽ hủy bỏ tiến trình của phiên hiện tại. Bạn chắc chắn muốn chuyển?")) {
            // Log as interrupted focus
            if (state.mode === 'focus') {
              const activeTask = state.tasks.find(t => t.id === state.activeTaskId);
              if (activeTask) activeTask.interruptedPomo++;
              
              const sessionLog = {
                id: 'focus_' + Date.now(),
                type: 'focus',
                duration: Math.round((state.totalDuration - state.timeRemaining) / 60),
                completed: false,
                timestamp: new Date().toISOString(),
                taskName: activeTask ? activeTask.title : 'Phiên tập trung tự do',
                taskCategory: activeTask ? activeTask.category : 'Work',
                interruptionReason: 'Skipped',
                interruptionNotes: 'Thay đổi chu kỳ thủ công'
              };
              window.zenCharts.saveSession(sessionLog);
              renderInterruptionHistory();
            }
            switchMode(selectedMode);
          }
        } else {
          switchMode(selectedMode);
        }
      }
    });
  });

  // Prevent accidental tab closure if enabled
  window.addEventListener('beforeunload', (e) => {
    if (state.settings.preventLeave && state.status === 'running' && state.mode === 'focus') {
      // Cancel closing event
      e.preventDefault();
      // Chrome/Firefox require confirmation string (though custom text is mostly ignored in modern browsers)
      e.returnValue = "Bạn đang ở trong chu kỳ tập trung Pomodoro. Rời đi lúc này sẽ làm hỏng tiến trình của bạn.";
      return e.returnValue;
    }
  });

  // --- BOOTSTRAP ---
  init();
});
