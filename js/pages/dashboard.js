window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Dashboard = {
  _charts: {},
  _currentFilter: 'month', // month, quarter, year

  render() {
    return `
      <div class="page-header">
        <div>
          <h1><i data-lucide="layout-dashboard"></i> Tổng quan</h1>
          <p>Bảng điều khiển quản lý doanh nghiệp</p>
        </div>
        <div class="page-actions">
          <div class="filter-group">
            <button class="btn btn--sm dashboard-filter-btn ${this._currentFilter === 'month' ? 'btn--primary' : 'btn--secondary'}" data-filter="month">Tháng này</button>
            <button class="btn btn--sm dashboard-filter-btn ${this._currentFilter === 'quarter' ? 'btn--primary' : 'btn--secondary'}" data-filter="quarter">Quý này</button>
            <button class="btn btn--sm dashboard-filter-btn ${this._currentFilter === 'year' ? 'btn--primary' : 'btn--secondary'}" data-filter="year">Năm nay</button>
          </div>
        </div>
      </div>

      <div class="page-content">
        <!-- Stat Cards -->
        <div class="stats-grid" id="dashboard-stats">
          ${this._renderStatCards()}
        </div>

        <!-- Charts Row 1 -->
        <div class="dashboard-charts-row">
          <div class="dashboard-chart-card dashboard-chart-card--wide">
            <div class="dashboard-chart-card__header">
              <h3><i data-lucide="bar-chart-3"></i> Doanh thu vs Chi phí 6 tháng gần nhất</h3>
            </div>
            <div class="chart-container">
              <canvas id="revenueExpenseChart"></canvas>
            </div>
          </div>
          <div class="dashboard-chart-card">
            <div class="dashboard-chart-card__header">
              <h3><i data-lucide="pie-chart"></i> Task theo trạng thái</h3>
            </div>
            <div class="chart-container">
              <canvas id="taskStatusChart"></canvas>
            </div>
          </div>
        </div>

        <!-- Charts Row 2 -->
        <div class="dashboard-charts-row">
          <div class="dashboard-chart-card dashboard-chart-card--full">
            <div class="dashboard-chart-card__header">
              <h3><i data-lucide="trending-up"></i> Xu hướng doanh thu</h3>
            </div>
            <div class="chart-container">
              <canvas id="revenueTrendChart"></canvas>
            </div>
          </div>
        </div>

        <!-- Lists Row -->
        <div class="dashboard-lists-row">
          <div class="dashboard-list-card">
            <div class="dashboard-list-card__header">
              <h3><i data-lucide="alert-triangle"></i> Công việc sắp trễ / đã trễ hạn</h3>
            </div>
            <div class="dashboard-list-card__body" id="overdue-tasks-list">
              ${this._renderOverdueTasks()}
            </div>
          </div>
          <div class="dashboard-list-card">
            <div class="dashboard-list-card__header">
              <h3><i data-lucide="credit-card"></i> Công nợ quá hạn cần thu hồi</h3>
            </div>
            <div class="dashboard-list-card__body" id="overdue-debts-list">
              ${this._renderOverdueDebts()}
            </div>
          </div>
        </div>

        <!-- Bottom Row -->
        <div class="dashboard-lists-row">
          <div class="dashboard-list-card">
            <div class="dashboard-list-card__header">
              <h3><i data-lucide="trophy"></i> Top 5 khách hàng doanh thu cao nhất</h3>
            </div>
            <div class="dashboard-list-card__body" id="top-customers-table">
              ${this._renderTopCustomers()}
            </div>
          </div>
          <div class="dashboard-list-card">
            <div class="dashboard-list-card__header">
              <h3><i data-lucide="users"></i> Hiệu suất nhân viên</h3>
            </div>
            <div class="dashboard-list-card__body" id="employee-performance">
              ${this._renderEmployeePerformance()}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    if (typeof lucide !== 'undefined') lucide.createIcons();
    this._bindFilterButtons();
    this._initCharts();
  },

  destroy() {
    Object.keys(this._charts).forEach(key => {
      if (this._charts[key]) {
        this._charts[key].destroy();
        this._charts[key] = null;
      }
    });
    this._charts = {};
  },

  // ─── Filter Logic ──────────────────────────────────────────────

  _getDateRange() {
    const now = new Date();
    let start, end;

    switch (this._currentFilter) {
      case 'month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        break;
      case 'quarter': {
        const q = Math.floor(now.getMonth() / 3);
        start = new Date(now.getFullYear(), q * 3, 1);
        end = new Date(now.getFullYear(), q * 3 + 3, 0, 23, 59, 59);
        break;
      }
      case 'year':
        start = new Date(now.getFullYear(), 0, 1);
        end = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
        break;
    }
    return { start, end };
  },

  _bindFilterButtons() {
    document.querySelectorAll('.dashboard-filter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this._currentFilter = e.target.dataset.filter;
        // Update button styles
        document.querySelectorAll('.dashboard-filter-btn').forEach(b => {
          b.classList.remove('btn--primary');
          b.classList.add('btn--secondary');
        });
        e.target.classList.remove('btn--secondary');
        e.target.classList.add('btn--primary');
        this._refreshDashboard();
      });
    });
  },

  _refreshDashboard() {
    // Refresh stat cards
    const statsEl = document.getElementById('dashboard-stats');
    if (statsEl) statsEl.innerHTML = this._renderStatCards();

    // Refresh lists
    const overdueTasksEl = document.getElementById('overdue-tasks-list');
    if (overdueTasksEl) overdueTasksEl.innerHTML = this._renderOverdueTasks();

    const overdueDebtsEl = document.getElementById('overdue-debts-list');
    if (overdueDebtsEl) overdueDebtsEl.innerHTML = this._renderOverdueDebts();

    const topCustomersEl = document.getElementById('top-customers-table');
    if (topCustomersEl) topCustomersEl.innerHTML = this._renderTopCustomers();

    const perfEl = document.getElementById('employee-performance');
    if (perfEl) perfEl.innerHTML = this._renderEmployeePerformance();

    // Refresh charts
    this._destroyCharts();
    this._initCharts();

    if (typeof lucide !== 'undefined') lucide.createIcons();
  },

  _destroyCharts() {
    Object.keys(this._charts).forEach(key => {
      if (this._charts[key]) {
        this._charts[key].destroy();
        this._charts[key] = null;
      }
    });
  },

  // ─── Data Helpers ──────────────────────────────────────────────

  _getFilteredInvoices() {
    const { start, end } = this._getDateRange();
    const invoices = ASMS.Store.getAll('invoices');
    return invoices.filter(inv => {
      const d = new Date(inv.issueDate);
      return d >= start && d <= end;
    });
  },

  _getFilteredExpenses() {
    const { start, end } = this._getDateRange();
    const expenses = ASMS.Store.getAll('expenses');
    return expenses.filter(exp => {
      const d = new Date(exp.date);
      return d >= start && d <= end;
    });
  },

  _calcRevenue() {
    const invoices = this._getFilteredInvoices();
    return invoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + (inv.amount || 0), 0);
  },

  _calcTotalInvoiced() {
    const invoices = this._getFilteredInvoices();
    return invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  },

  _calcExpenses() {
    return this._getFilteredExpenses()
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);
  },

  _calcReceivables() {
    const invoices = ASMS.Store.getAll('invoices');
    return invoices
      .filter(inv => inv.status === 'unpaid' || inv.status === 'overdue')
      .reduce((sum, inv) => sum + (inv.amount || 0), 0);
  },

  // ─── Stat Cards ─────────────────────────────────────────────────

  _renderStatCards() {
    const revenue = this._calcRevenue();
    const expenses = this._calcExpenses();
    const profit = revenue - expenses;
    const receivables = this._calcReceivables();

    const filterLabel = this._currentFilter === 'month' ? 'tháng' :
                        this._currentFilter === 'quarter' ? 'quý' : 'năm';

    return `
      <div class="stat-card stat-card--success">
        <div class="stat-card__icon"><i data-lucide="trending-up"></i></div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(revenue)}</div>
        <div class="stat-card__label">Tổng doanh thu ${filterLabel}</div>
      </div>
      <div class="stat-card stat-card--danger">
        <div class="stat-card__icon"><i data-lucide="trending-down"></i></div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(expenses)}</div>
        <div class="stat-card__label">Chi phí ${filterLabel}</div>
      </div>
      <div class="stat-card ${profit >= 0 ? 'stat-card--info' : 'stat-card--danger'}">
        <div class="stat-card__icon"><i data-lucide="wallet"></i></div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(profit)}</div>
        <div class="stat-card__label">Lợi nhuận ${filterLabel}</div>
      </div>
      <div class="stat-card stat-card--warning">
        <div class="stat-card__icon"><i data-lucide="receipt"></i></div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(receivables)}</div>
        <div class="stat-card__label">Công nợ phải thu</div>
      </div>
    `;
  },

  // ─── Charts ─────────────────────────────────────────────────────

  _getLast6Months() {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: `T${d.getMonth() + 1}/${d.getFullYear()}`,
        month: d.getMonth(),
        year: d.getFullYear(),
        start: new Date(d.getFullYear(), d.getMonth(), 1),
        end: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
      });
    }
    return months;
  },

  _initCharts() {
    this._initRevenueExpenseChart();
    this._initTaskStatusChart();
    this._initRevenueTrendChart();
  },

  _initRevenueExpenseChart() {
    const canvas = document.getElementById('revenueExpenseChart');
    if (!canvas) return;

    const months = this._getLast6Months();
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');

    const revenueData = months.map(m => {
      return invoices
        .filter(inv => {
          const d = new Date(inv.issueDate);
          return inv.status === 'paid' && d >= m.start && d <= m.end;
        })
        .reduce((sum, inv) => sum + (inv.amount || 0), 0);
    });

    const expenseData = months.map(m => {
      return expenses
        .filter(exp => {
          const d = new Date(exp.date);
          return d >= m.start && d <= m.end;
        })
        .reduce((sum, exp) => sum + (exp.amount || 0), 0);
    });

    this._charts.revenueExpense = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: months.map(m => m.label),
        datasets: [
          {
            label: 'Doanh thu',
            data: revenueData,
            backgroundColor: 'rgba(34, 197, 94, 0.7)',
            borderColor: 'rgba(34, 197, 94, 1)',
            borderWidth: 1,
            borderRadius: 4
          },
          {
            label: 'Chi phí',
            data: expenseData,
            backgroundColor: 'rgba(239, 68, 68, 0.7)',
            borderColor: 'rgba(239, 68, 68, 1)',
            borderWidth: 1,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          tooltip: {
            callbacks: {
              label: function(ctx) {
                return ctx.dataset.label + ': ' + new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(ctx.raw);
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                if (value >= 1000000) return (value / 1000000).toFixed(0) + 'tr';
                if (value >= 1000) return (value / 1000).toFixed(0) + 'k';
                return value;
              }
            }
          }
        }
      }
    });
  },

  _initTaskStatusChart() {
    const canvas = document.getElementById('taskStatusChart');
    if (!canvas) return;

    const tasks = ASMS.Store.getAll('tasks');
    const now = new Date();

    const statusMap = {
      pending: { label: 'Chờ xử lý', color: '#94a3b8' },
      in_progress: { label: 'Đang thực hiện', color: '#3b82f6' },
      review: { label: 'Chờ duyệt', color: '#f59e0b' },
      completed: { label: 'Hoàn thành', color: '#22c55e' },
      overdue: { label: 'Trễ hạn', color: '#ef4444' }
    };

    // Count statuses, also mark overdue
    const counts = { pending: 0, in_progress: 0, review: 0, completed: 0, overdue: 0 };
    tasks.forEach(task => {
      const isOverdue = task.status !== 'completed' && task.deadline && new Date(task.deadline) < now;
      if (isOverdue) {
        counts.overdue++;
      } else if (counts.hasOwnProperty(task.status)) {
        counts[task.status]++;
      }
    });

    const labels = Object.values(statusMap).map(s => s.label);
    const data = Object.keys(statusMap).map(k => counts[k]);
    const colors = Object.values(statusMap).map(s => s.color);

    this._charts.taskStatus = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 12, usePointStyle: true, pointStyle: 'circle' }
          }
        },
        cutout: '60%'
      }
    });
  },

  _initRevenueTrendChart() {
    const canvas = document.getElementById('revenueTrendChart');
    if (!canvas) return;

    const months = this._getLast6Months();
    const invoices = ASMS.Store.getAll('invoices');

    const revenueData = months.map(m => {
      return invoices
        .filter(inv => {
          const d = new Date(inv.issueDate);
          return inv.status === 'paid' && d >= m.start && d <= m.end;
        })
        .reduce((sum, inv) => sum + (inv.amount || 0), 0);
    });

    this._charts.revenueTrend = new Chart(canvas, {
      type: 'line',
      data: {
        labels: months.map(m => m.label),
        datasets: [{
          label: 'Doanh thu',
          data: revenueData,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#6366f1',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(ctx) {
                return 'Doanh thu: ' + new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(ctx.raw);
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                if (value >= 1000000) return (value / 1000000).toFixed(0) + 'tr';
                if (value >= 1000) return (value / 1000).toFixed(0) + 'k';
                return value;
              }
            }
          }
        }
      }
    });
  },

  // ─── Overdue Tasks ──────────────────────────────────────────────

  _renderOverdueTasks() {
    const tasks = ASMS.Store.getAll('tasks');
    const now = new Date();
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');

    const getEmployee = (id) => employees.find(e => e.id === id);
    const getCustomer = (id) => customers.find(c => c.id === id);

    // Tasks that are overdue or due within 3 days
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const urgentTasks = tasks
      .filter(t => {
        if (t.status === 'completed') return false;
        if (!t.deadline) return false;
        const dl = new Date(t.deadline);
        return dl <= threeDaysLater;
      })
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      .slice(0, 5);

    if (urgentTasks.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="check-circle"></i></div>
          <div class="empty-state__title">Không có công việc trễ hạn</div>
          <div class="empty-state__text">Tất cả công việc đang đúng tiến độ</div>
        </div>
      `;
    }

    return `
      <div class="dashboard-task-list">
        ${urgentTasks.map(task => {
          const dl = new Date(task.deadline);
          const isOverdue = dl < now;
          const diffDays = Math.ceil((dl - now) / (1000 * 60 * 60 * 24));
          const emp = getEmployee(task.assigneeId);
          const cust = getCustomer(task.customerId);
          const deadlineText = isOverdue
            ? `Trễ ${Math.abs(diffDays)} ngày`
            : `Còn ${diffDays} ngày`;

          return `
            <div class="dashboard-task-item ${isOverdue ? 'dashboard-task-item--overdue' : 'dashboard-task-item--warning'}">
              <div class="dashboard-task-item__info">
                <div class="dashboard-task-item__title">${ASMS.Utils.escapeHtml(task.title)}</div>
                <div class="dashboard-task-item__meta">
                  <span><i data-lucide="user"></i> ${emp ? ASMS.Utils.escapeHtml(emp.fullName) : 'N/A'}</span>
                  <span><i data-lucide="building-2"></i> ${cust ? ASMS.Utils.escapeHtml(cust.companyName) : 'N/A'}</span>
                </div>
              </div>
              <div class="dashboard-task-item__deadline">
                <span class="badge ${isOverdue ? 'badge--danger' : 'badge--warning'}">${deadlineText}</span>
                <small>${ASMS.Utils.formatDate(task.deadline)}</small>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  // ─── Overdue Debts ──────────────────────────────────────────────

  _renderOverdueDebts() {
    const invoices = ASMS.Store.getAll('invoices');
    const customers = ASMS.Store.getAll('customers');
    const now = new Date();

    const getCustomer = (id) => customers.find(c => c.id === id);

    const overdueInvoices = invoices
      .filter(inv => {
        if (inv.status === 'paid') return false;
        if (!inv.dueDate) return false;
        return new Date(inv.dueDate) < now;
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);

    if (overdueInvoices.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="check-circle"></i></div>
          <div class="empty-state__title">Không có công nợ quá hạn</div>
          <div class="empty-state__text">Tất cả công nợ đang được thu hồi đúng hạn</div>
        </div>
      `;
    }

    return `
      <div class="dashboard-debt-list">
        ${overdueInvoices.map(inv => {
          const cust = getCustomer(inv.customerId);
          const dueDate = new Date(inv.dueDate);
          const daysOverdue = Math.ceil((now - dueDate) / (1000 * 60 * 60 * 24));

          return `
            <div class="dashboard-debt-item">
              <div class="dashboard-debt-item__info">
                <div class="dashboard-debt-item__customer">${cust ? ASMS.Utils.escapeHtml(cust.companyName) : 'N/A'}</div>
                <div class="dashboard-debt-item__invoice">Hóa đơn: ${ASMS.Utils.escapeHtml(inv.id)} · Quá hạn ${daysOverdue} ngày</div>
              </div>
              <div class="dashboard-debt-item__amount">
                <strong>${ASMS.Utils.formatCurrency(inv.amount)}</strong>
                <small>Hạn: ${ASMS.Utils.formatDate(inv.dueDate)}</small>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  // ─── Top Customers ─────────────────────────────────────────────

  _renderTopCustomers() {
    const invoices = ASMS.Store.getAll('invoices');
    const customers = ASMS.Store.getAll('customers');

    // Sum paid invoices per customer
    const revenueMap = {};
    invoices
      .filter(inv => inv.status === 'paid')
      .forEach(inv => {
        revenueMap[inv.customerId] = (revenueMap[inv.customerId] || 0) + (inv.amount || 0);
      });

    const topCustomers = Object.entries(revenueMap)
      .map(([custId, revenue]) => {
        const cust = customers.find(c => c.id === custId);
        return { customer: cust, revenue };
      })
      .filter(item => item.customer)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    if (topCustomers.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="users"></i></div>
          <div class="empty-state__title">Chưa có dữ liệu</div>
          <div class="empty-state__text">Chưa có doanh thu từ khách hàng</div>
        </div>
      `;
    }

    return `
      <table class="data-table data-table--compact">
        <thead>
          <tr>
            <th>#</th>
            <th>Khách hàng</th>
            <th style="text-align:right">Doanh thu</th>
          </tr>
        </thead>
        <tbody>
          ${topCustomers.map((item, idx) => `
            <tr>
              <td><span class="dashboard-rank dashboard-rank--${idx + 1}">${idx + 1}</span></td>
              <td>${ASMS.Utils.escapeHtml(item.customer.companyName)}</td>
              <td style="text-align:right; font-weight:600; color: var(--color-success)">${ASMS.Utils.formatCurrency(item.revenue)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  // ─── Employee Performance ──────────────────────────────────────

  _renderEmployeePerformance() {
    const employees = ASMS.Store.getAll('employees');
    const tasks = ASMS.Store.getAll('tasks');
    const now = new Date();

    const performanceData = employees.map(emp => {
      const empTasks = tasks.filter(t => t.assigneeId === emp.id);
      const completedTasks = empTasks.filter(t => t.status === 'completed');

      // Tasks completed on time: completed before or on deadline
      const onTimeTasks = completedTasks.filter(t => {
        if (!t.deadline) return true;
        const completedDate = t.updatedAt ? new Date(t.updatedAt) : now;
        return completedDate <= new Date(t.deadline);
      });

      const totalAssigned = empTasks.length;
      const totalCompleted = completedTasks.length;
      const onTimeRate = totalCompleted > 0 ? Math.round((onTimeTasks.length / totalCompleted) * 100) : 0;
      const completionRate = totalAssigned > 0 ? Math.round((totalCompleted / totalAssigned) * 100) : 0;

      return {
        employee: emp,
        totalAssigned,
        totalCompleted,
        onTimeRate,
        completionRate
      };
    })
    .filter(p => p.totalAssigned > 0)
    .sort((a, b) => b.onTimeRate - a.onTimeRate);

    if (performanceData.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="bar-chart"></i></div>
          <div class="empty-state__title">Chưa có dữ liệu</div>
          <div class="empty-state__text">Chưa có dữ liệu hiệu suất nhân viên</div>
        </div>
      `;
    }

    return `
      <div class="dashboard-performance-list">
        ${performanceData.map(p => {
          const rateColor = p.onTimeRate >= 80 ? 'var(--color-success)' :
                            p.onTimeRate >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';
          return `
            <div class="dashboard-performance-item">
              <div class="dashboard-performance-item__info">
                <div class="dashboard-performance-item__avatar">
                  ${(p.employee.avatar && /^(https?:|data:)/.test(p.employee.avatar))
                    ? `<img src="${ASMS.Utils.escapeHtml(p.employee.avatar)}" alt="">`
                    : `<span>${ASMS.Utils.escapeHtml(p.employee.avatar || (p.employee.fullName || '?').charAt(0).toUpperCase())}</span>`
                  }
                </div>
                <div>
                  <div class="dashboard-performance-item__name">${ASMS.Utils.escapeHtml(p.employee.fullName)}</div>
                  <div class="dashboard-performance-item__stats">${p.totalCompleted}/${p.totalAssigned} hoàn thành</div>
                </div>
              </div>
              <div class="dashboard-performance-item__rate">
                <div class="progress-bar" style="width:100px">
                  <div class="progress-bar__fill" style="width:${p.onTimeRate}%; background:${rateColor}"></div>
                </div>
                <span class="dashboard-performance-item__pct" style="color:${rateColor}">${p.onTimeRate}%</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
};
