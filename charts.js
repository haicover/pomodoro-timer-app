/* ==========================================================================
   ZENFOCUS ANALYTICS & DATA ENGINE (CHART.JS INTEGRATION)
   ========================================================================== */

class ZenCharts {
  constructor() {
    this.charts = {
      focusTime: null,
      categoryDist: null,
      productivityRatio: null
    };
  }

  // Helper: Get offset date string (YYYY-MM-DD)
  getOffsetDateString(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  // Load history from LocalStorage (or inject demo data if empty)
  getHistory() {
    let history = localStorage.getItem('zenfocus_history');
    if (!history) {
      // Inject demo data for initial visual wow factor
      const demoHistory = [
        { id: 'h1', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-4) + 'T09:00:00.000Z', taskName: 'Thiết kế Mockup UI', taskCategory: 'Creative' },
        { id: 'h2', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-4) + 'T10:30:00.000Z', taskName: 'Thiết kế Mockup UI', taskCategory: 'Creative' },
        { id: 'h3', type: 'focus', duration: 15, completed: false, timestamp: this.getOffsetDateString(-3) + 'T08:15:00.000Z', taskName: 'Đọc tài liệu Web Audio', taskCategory: 'Study', interruptionReason: 'Self-Distraction', interruptionNotes: 'Kiểm tra mạng xã hội' },
        { id: 'h4', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-3) + 'T09:00:00.000Z', taskName: 'Code cấu trúc HTML/CSS', taskCategory: 'Work' },
        { id: 'h5', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-3) + 'T14:00:00.000Z', taskName: 'Code cấu trúc HTML/CSS', taskCategory: 'Work' },
        { id: 'h6', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-2) + 'T10:00:00.000Z', taskName: 'Lập trình bộ tạo âm thanh', taskCategory: 'Work' },
        { id: 'h7', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-2) + 'T11:00:00.000Z', taskName: 'Lập trình bộ tạo âm thanh', taskCategory: 'Work' },
        { id: 'h8', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-1) + 'T09:30:00.000Z', taskName: 'Viết báo cáo kỹ thuật', taskCategory: 'Study' },
        { id: 'h9', type: 'focus', duration: 5, completed: false, timestamp: this.getOffsetDateString(-1) + 'T15:20:00.000Z', taskName: 'Fix lỗi giao diện mobile', taskCategory: 'Work', interruptionReason: 'External-Distraction', interruptionNotes: 'Khách gọi điện thoại' },
        { id: 'ha', type: 'focus', duration: 25, completed: true, timestamp: this.getOffsetDateString(-1) + 'T16:00:00.000Z', taskName: 'Fix lỗi giao diện mobile', taskCategory: 'Work' }
      ];
      localStorage.setItem('zenfocus_history', JSON.stringify(demoHistory));
      return demoHistory;
    }
    return JSON.parse(history);
  }

  // Save entry to history
  saveSession(session) {
    const history = this.getHistory();
    history.push(session);
    localStorage.setItem('zenfocus_history', JSON.stringify(history));
    this.updateDashboard();
  }

  // Load summary statistics
  getStatsSummary() {
    const history = this.getHistory().filter(h => h.type === 'focus');
    const totalPomo = history.filter(h => h.completed).length;
    
    // Sum total focus minutes
    const totalMinutes = history.reduce((acc, curr) => acc + curr.duration, 0);
    
    const totalSessions = history.length;
    const completedSessions = history.filter(h => h.completed).length;
    const interruptedSessions = totalSessions - completedSessions;
    const successRate = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;
    
    return {
      totalPomo,
      totalMinutes,
      successRate: successRate + '%',
      interruptedCount: interruptedSessions
    };
  }

  // Fetch chart styling color configurations based on current theme (Dark vs Light)
  getThemeStyles() {
    const isLight = document.body.classList.contains('light-mode');
    return {
      textColor: isLight ? '#4b5563' : '#9ca3af',
      gridColor: isLight ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)',
      primaryColor: isLight ? '#e11d48' : '#ff4a68', // Focus color
      secondaryColor: isLight ? '#059669' : '#10b981', // Break color
      accentColor: isLight ? '#2563eb' : '#3b82f6',
      warningColor: '#f59e0b',
      dangerColor: '#ef4444'
    };
  }

  // Aggregate focus time by day for the last 7 days
  aggregateFocusTimeByDay(history) {
    const data = {};
    const labels = [];
    
    // Generate last 7 days labels (e.g. "07/06")
    for (let i = 6; i >= 0; i--) {
      const dateStr = this.getOffsetDateString(-i);
      const dateObj = new Date(dateStr);
      const label = `${String(dateObj.getDate()).padStart(2, '0')}/${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
      labels.push(label);
      data[dateStr] = 0;
    }

    // Accumulate duration (only completed sessions)
    history.forEach(item => {
      if (item.type === 'focus' && item.completed) {
        const itemDate = item.timestamp.split('T')[0];
        if (data[itemDate] !== undefined) {
          data[itemDate] += item.duration;
        }
      }
    });

    return {
      labels,
      values: Object.values(data)
    };
  }

  // Aggregate focus time by category
  aggregateFocusTimeByCategory(history) {
    const data = {
      'Work': 0,
      'Study': 0,
      'Personal': 0,
      'Creative': 0,
      'Health': 0
    };

    history.forEach(item => {
      if (item.type === 'focus' && item.completed) {
        const cat = item.taskCategory || 'Work';
        if (data[cat] !== undefined) {
          data[cat] += item.duration;
        } else {
          data[cat] = item.duration;
        }
      }
    });

    return {
      labels: Object.keys(data),
      values: Object.values(data)
    };
  }

  // Aggregate completion vs interruption sessions over last 7 days
  aggregateProductivityRatio(history) {
    const labels = [];
    const completedData = {};
    const interruptedData = {};

    // Initialize days
    for (let i = 6; i >= 0; i--) {
      const dateStr = this.getOffsetDateString(-i);
      const dateObj = new Date(dateStr);
      const label = `${String(dateObj.getDate()).padStart(2, '0')}/${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
      labels.push(label);
      completedData[dateStr] = 0;
      interruptedData[dateStr] = 0;
    }

    history.forEach(item => {
      if (item.type === 'focus') {
        const itemDate = item.timestamp.split('T')[0];
        if (completedData[itemDate] !== undefined) {
          if (item.completed) {
            completedData[itemDate]++;
          } else {
            interruptedData[itemDate]++;
          }
        }
      }
    });

    return {
      labels,
      completedValues: Object.values(completedData),
      interruptedValues: Object.values(interruptedData)
    };
  }

  // Render or update Chart.js instances
  renderCharts() {
    const history = this.getHistory();
    const colors = this.getThemeStyles();
    
    // 1. FOCUS TIME TREND CHART (Bar)
    const trendData = this.aggregateFocusTimeByDay(history);
    const ctxTrend = document.getElementById('chart-focus-time').getContext('2d');
    if (this.charts.focusTime) this.charts.focusTime.destroy();
    
    this.charts.focusTime = new Chart(ctxTrend, {
      type: 'bar',
      data: {
        labels: trendData.labels,
        datasets: [{
          label: 'Phút tập trung',
          data: trendData.values,
          backgroundColor: colors.primaryColor,
          borderRadius: 8,
          hoverBackgroundColor: colors.primaryColor + 'cc'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            padding: 12,
            cornerRadius: 12,
            backgroundColor: 'rgba(0,0,0,0.85)'
          }
        },
        scales: {
          y: {
            grid: { color: colors.gridColor },
            ticks: { color: colors.textColor, font: { family: 'Inter' } },
            beginAtZero: true
          },
          x: {
            grid: { display: false },
            ticks: { color: colors.textColor, font: { family: 'Inter' } }
          }
        }
      }
    });

    // 2. CATEGORY DISTRIBUTION (Doughnut)
    const catData = this.aggregateFocusTimeByCategory(history);
    const ctxCat = document.getElementById('chart-category-dist').getContext('2d');
    if (this.charts.categoryDist) this.charts.categoryDist.destroy();
    
    this.charts.categoryDist = new Chart(ctxCat, {
      type: 'doughnut',
      data: {
        labels: catData.labels,
        datasets: [{
          data: catData.values,
          backgroundColor: [
            colors.primaryColor,  // Work
            colors.secondaryColor,// Study
            colors.accentColor,   // Personal
            colors.warningColor,  // Creative
            '#a78bfa'             // Health
          ],
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: colors.textColor,
              font: { family: 'Inter', size: 11 },
              boxWidth: 12,
              padding: 15
            }
          },
          tooltip: {
            padding: 12,
            cornerRadius: 12,
            backgroundColor: 'rgba(0,0,0,0.85)'
          }
        },
        cutout: '65%'
      }
    });

    // 3. PRODUCTIVITY RATIO (Grouped/Stacked Bar)
    const ratioData = this.aggregateProductivityRatio(history);
    const ctxRatio = document.getElementById('chart-productivity-ratio').getContext('2d');
    if (this.charts.productivityRatio) this.charts.productivityRatio.destroy();
    
    this.charts.productivityRatio = new Chart(ctxRatio, {
      type: 'bar',
      data: {
        labels: ratioData.labels,
        datasets: [
          {
            label: 'Hoàn thành',
            data: ratioData.completedValues,
            backgroundColor: colors.secondaryColor,
            borderRadius: 6
          },
          {
            label: 'Gián đoạn',
            data: ratioData.interruptedValues,
            backgroundColor: colors.dangerColor,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: colors.textColor,
              font: { family: 'Inter', size: 12 }
            }
          },
          tooltip: {
            padding: 12,
            cornerRadius: 12,
            backgroundColor: 'rgba(0,0,0,0.85)'
          }
        },
        scales: {
          y: {
            grid: { color: colors.gridColor },
            ticks: { color: colors.textColor, stepSize: 1 },
            beginAtZero: true
          },
          x: {
            grid: { display: false },
            ticks: { color: colors.textColor }
          }
        }
      }
    });
  }

  // Update UI Stats numbers and charts
  updateDashboard() {
    const summary = this.getStatsSummary();
    
    // Inject values into DOM
    document.getElementById('stats-total-pomo').innerText = summary.totalPomo;
    document.getElementById('stats-total-minutes').innerText = summary.totalMinutes;
    document.getElementById('stats-success-rate').innerText = summary.successRate;
    document.getElementById('stats-interrupted-count').innerText = summary.interruptedCount;
    
    // Also update header HUD (only today's stats)
    this.updateHeaderHUD();
    
    // Re-render charts
    this.renderCharts();
  }

  // Calculate stats specifically for "today" to update header elements
  updateHeaderHUD() {
    const history = this.getHistory().filter(h => h.type === 'focus');
    const todayStr = new Date().toISOString().split('T')[0];
    
    const todaySessions = history.filter(h => h.timestamp.startsWith(todayStr));
    const todayCompleted = todaySessions.filter(h => h.completed).length;
    const todayMinutes = todaySessions.reduce((acc, curr) => acc + curr.duration, 0);
    
    document.getElementById('today-pomodoro-count').innerText = todayCompleted;
    document.getElementById('today-focus-minutes').innerText = todayMinutes;
  }

  // Re-theme charts dynamically when color mode switches
  updateChartThemes() {
    if (this.charts.focusTime) {
      this.renderCharts();
    }
  }

  // Export all local database stats as JSON
  exportData() {
    const database = {
      history: this.getHistory(),
      tasks: JSON.parse(localStorage.getItem('zenfocus_tasks') || '[]'),
      settings: JSON.parse(localStorage.getItem('zenfocus_settings') || '{}')
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(database, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href",     dataStr);
    downloadAnchor.setAttribute("download", `zenfocus_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  // Import JSON configuration
  importData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (data.history) {
        localStorage.setItem('zenfocus_history', JSON.stringify(data.history));
      }
      if (data.tasks) {
        localStorage.setItem('zenfocus_tasks', JSON.stringify(data.tasks));
      }
      if (data.settings) {
        localStorage.setItem('zenfocus_settings', JSON.stringify(data.settings));
      }
      this.updateDashboard();
      return true;
    } catch (e) {
      console.error("Lỗi khi nhập tệp tin JSON backup: ", e);
      return false;
    }
  }

  // Clear database
  clearAllData() {
    localStorage.removeItem('zenfocus_history');
    localStorage.removeItem('zenfocus_tasks');
    localStorage.removeItem('zenfocus_settings');
    this.updateDashboard();
  }
}

// Instantiate global charts object
window.zenCharts = new ZenCharts();
