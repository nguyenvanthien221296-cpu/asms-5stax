/* ========================================
   ASMS - Reports Page
   Comprehensive reporting with charts
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Reports = {
  _currentReport: null,
  _charts: [],

  render() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const today = now.toISOString().split('T')[0];

    // Report groups — ordered: Tổng quan → Quản lý → Nhân sự → Tài chính → Rủi ro
    const reportGroups = [
      {
        label: 'TỔNG QUAN', color: '#06b6d4',
        items: [
          { id: 'business_overview', icon: 'briefcase',    color: '#06b6d4', name: 'Tổng quan Kinh doanh',      desc: 'Doanh thu · Dự án · KH · Tài chính', badge: 'MỚI' },
        ]
      },
      {
        label: 'QUẢN LÝ', color: '#3b82f6',
        items: [
          { id: 'tasks',    icon: 'clipboard-check', color: '#3b82f6', name: 'Công việc & Dự án',    desc: 'Tiến độ, trạng thái, deadline' },
          { id: 'customers',icon: 'building-2',      color: '#f85149', name: 'Khách hàng',            desc: 'Doanh thu và lợi nhuận theo KH' },
        ]
      },
      {
        label: 'NHÂN SỰ', color: '#a855f7',
        items: [
          { id: 'hr_performance', icon: 'award',  color: '#a855f7', name: 'Hiệu suất Tổng thể',   desc: 'KPI · Xếp hạng · Tất cả dự án', badge: 'MỚI' },
          { id: 'employees',      icon: 'users',  color: '#8b5cf6', name: 'Hiệu suất Nhân viên',   desc: 'Năng suất và đánh giá cá nhân' },
        ]
      },
      {
        label: 'TÀI CHÍNH', color: '#22c55e',
        items: [
          { id: 'finance', icon: 'trending-up', color: '#22c55e', name: 'Báo cáo Tài chính',  desc: 'Doanh thu, chi phí, lợi nhuận' },
          { id: 'debt',    icon: 'receipt',     color: '#f59e0b', name: 'Công nợ & Rủi ro',   desc: 'Tuổi nợ, quá hạn, rủi ro KH' },
        ]
      },
    ];

    return `
      <div class="page-header">
        <div>
          <h2>Báo cáo</h2>
          <p style="color: var(--color-text-secondary); margin-top: 4px; font-size:0.85rem;">Phân tích dữ liệu và tạo báo cáo tổng hợp</p>
        </div>
      </div>

      <div class="page-content">

        <!-- ── Compact Report Selector Bar ── -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 18px;margin-bottom:0;">
          <div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start;">
            ${reportGroups.map(group => `
              <div style="display:flex;flex-direction:column;gap:5px;min-width:160px;">
                <div style="font-size:0.65rem;font-weight:700;color:${group.color};letter-spacing:0.6px;text-transform:uppercase;padding:0 2px;border-left:2px solid ${group.color};padding-left:6px;margin-bottom:2px;">${group.label}</div>
                ${group.items.map(item => `
                  <button class="report-tab-btn" data-report="${item.id}"
                    style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--color-border);border-radius:7px;background:var(--color-bg);cursor:pointer;text-align:left;transition:all 0.15s;position:relative;width:100%;">
                    <span style="width:28px;height:28px;border-radius:6px;background:${item.color}18;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                      <i data-lucide="${item.icon}" style="width:14px;height:14px;color:${item.color};"></i>
                    </span>
                    <span style="flex:1;min-width:0;">
                      <span style="display:block;font-size:0.8rem;font-weight:600;color:var(--color-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.name}</span>
                      <span style="display:block;font-size:0.68rem;color:var(--color-text-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.desc}</span>
                    </span>
                    ${item.badge ? `<span style="font-size:0.58rem;font-weight:700;padding:1px 5px;background:${item.color};color:#fff;border-radius:6px;flex-shrink:0;">${item.badge}</span>` : ''}
                  </button>`).join('')}
              </div>`).join('')}
          </div>
        </div>

        <!-- ── Date Filter + Actions (hidden until report selected) ── -->
        <div id="report-filters" style="display:none;margin-top:14px;">
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span id="report-active-label" style="font-weight:700;font-size:0.85rem;color:var(--color-text);"></span>
              <div style="width:1px;height:20px;background:var(--color-border);"></div>
              <label style="font-size:0.78rem;color:var(--color-text-secondary);">Từ ngày</label>
              <input type="date" class="form-input" id="report-from-date" value="${startOfMonth}" style="padding:5px 8px;font-size:0.78rem;max-width:140px;">
              <label style="font-size:0.78rem;color:var(--color-text-secondary);">Đến ngày</label>
              <input type="date" class="form-input" id="report-to-date" value="${today}" style="padding:5px 8px;font-size:0.78rem;max-width:140px;">
              <button class="btn btn--primary btn--sm" id="report-generate-btn" style="padding:5px 12px;font-size:0.78rem;">
                <i data-lucide="refresh-cw" style="width:12px;height:12px;"></i> Cập nhật
              </button>
            </div>
            <button class="btn btn--secondary btn--sm" id="report-export-btn" style="padding:5px 12px;font-size:0.78rem;">
              <i data-lucide="download" style="width:12px;height:12px;"></i> Xuất Excel
            </button>
          </div>
        </div>

        <!-- Report Content Area -->
        <div id="report-content" style="margin-top: 24px;"></div>
      </div>
    `;
  },

  init() {
    // Report definitions for label lookup
    const reportNames = {
      business_overview: '📊 Tổng quan Kinh doanh',
      tasks:             '📋 Công việc & Dự án',
      customers:         '🏢 Khách hàng',
      hr_performance:    '🏅 Hiệu suất Nhân sự Tổng thể',
      employees:         '👥 Hiệu suất Nhân viên',
      finance:           '💰 Tài chính',
      debt:              '⏳ Công nợ & Rủi ro',
    };

    // Report tab selection
    document.querySelectorAll('.report-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        // Reset all tabs
        document.querySelectorAll('.report-tab-btn').forEach(b => {
          b.style.background = 'var(--color-bg)';
          b.style.borderColor = 'var(--color-border)';
          b.style.boxShadow = 'none';
        });
        // Highlight active
        btn.style.background = 'var(--color-accent-bg)';
        btn.style.borderColor = 'var(--color-accent)';
        btn.style.boxShadow = '0 0 0 2px var(--color-accent)22';

        this._currentReport = btn.dataset.report;
        const filters = document.getElementById('report-filters');
        filters.style.display = '';
        const label = document.getElementById('report-active-label');
        if (label) label.textContent = reportNames[this._currentReport] || '';
        this._generateReport();
      });
    });

    // Generate button
    document.getElementById('report-generate-btn')?.addEventListener('click', () => {
      if (this._currentReport) this._generateReport();
    });

    // Export button
    document.getElementById('report-export-btn')?.addEventListener('click', () => {
      if (this._currentReport) this._exportCurrentReport();
    });

    if (window.lucide) lucide.createIcons();
  },

  destroy() {
    this._destroyCharts();
    this._currentReport = null;
  },

  _destroyCharts() {
    this._charts.forEach(chart => {
      if (chart && typeof chart.destroy === 'function') chart.destroy();
    });
    this._charts = [];
  },

  _getDateRange() {
    const from = document.getElementById('report-from-date')?.value || '';
    const to = document.getElementById('report-to-date')?.value || '';
    return { from, to };
  },

  _generateReport() {
    this._destroyCharts();
    const container = document.getElementById('report-content');
    if (!container) return;

    switch (this._currentReport) {
      case 'tasks': this._renderTaskReport(container); break;
      case 'finance': this._renderFinanceReport(container); break;
      case 'debt': this._renderDebtReport(container); break;
      case 'employees': this._renderEmployeeReport(container); break;
      case 'customers': this._renderCustomerReport(container); break;
      case 'business_overview': this._renderBusinessOverviewReport(container); break;
      case 'hr_performance': this._renderHRPerformanceReport(container); break;
      default: container.innerHTML = '';
    }

    if (window.lucide) lucide.createIcons();
  },

  // ============ TASK REPORT ============
  _renderTaskReport(container) {
    const { from, to } = this._getDateRange();
    let tasks = ASMS.Store.getAll('tasks');

    if (from) tasks = tasks.filter(t => t.createdAt >= from);
    if (to) tasks = tasks.filter(t => t.createdAt <= to + 'T23:59:59');

    const statusCounts = {
      pending: tasks.filter(t => t.status === 'pending').length,
      in_progress: tasks.filter(t => t.status === 'in_progress').length,
      review: tasks.filter(t => t.status === 'review').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      overdue: tasks.filter(t => t.status === 'overdue').length
    };
    const total = tasks.length;
    const avgProgress = total > 0 ? Math.round(tasks.reduce((s, t) => s + (t.progress || 0), 0) / total) : 0;

    container.innerHTML = `
      <h3 style="margin-bottom:16px;"><i data-lucide="clipboard-check" style="width:20px;height:20px;vertical-align:middle;"></i> BÁO CÁO CÔNG VIỆC</h3>

      <div class="stats-grid stats-grid--4" style="margin-bottom:24px;">
        <div class="stat-card stat-card--info">
          <div class="stat-card__value">${total}</div>
          <div class="stat-card__label">Tổng công việc</div>
        </div>
        <div class="stat-card stat-card--success">
          <div class="stat-card__value">${statusCounts.completed}</div>
          <div class="stat-card__label">Hoàn thành</div>
        </div>
        <div class="stat-card stat-card--danger">
          <div class="stat-card__value">${statusCounts.overdue}</div>
          <div class="stat-card__label">Trễ hạn</div>
        </div>
        <div class="stat-card stat-card--warning">
          <div class="stat-card__value">${avgProgress}%</div>
          <div class="stat-card__label">Tiến độ TB</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;">
        <div class="chart-container">
          <h4 style="margin-bottom:12px;">Phân bổ theo trạng thái</h4>
          <canvas id="report-task-chart"></canvas>
        </div>
        <div>
          <h4 style="margin-bottom:12px;">Chi tiết công việc</h4>
          <div class="table-container" style="max-height:400px;overflow-y:auto;">
            <table class="data-table">
              <thead>
                <tr><th>Công việc</th><th>Khách hàng</th><th>Trạng thái</th><th>Tiến độ</th></tr>
              </thead>
              <tbody>
                ${tasks.map(t => {
                  const cust = ASMS.Store.getById('customers', t.customerId);
                  return `<tr>
                    <td>${ASMS.Utils.escapeHtml(t.title)}</td>
                    <td>${cust ? ASMS.Utils.escapeHtml(cust.companyName||cust.name) : '—'}</td>
                    <td>${ASMS.Utils.getStatusBadge(t.status)}</td>
                    <td>${t.progress}%</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      ${this._formulaBox('cong-viec')}
    `;

    const ctx = document.getElementById('report-task-chart')?.getContext('2d');
    if (ctx) {
      const chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Chờ xử lý', 'Đang thực hiện', 'Chờ duyệt', 'Hoàn thành', 'Trễ hạn'],
          datasets: [{
            label: 'Số lượng',
            data: [statusCounts.pending, statusCounts.in_progress, statusCounts.review, statusCounts.completed, statusCounts.overdue],
            backgroundColor: ['#8b949e', '#58a6ff', '#79c0ff', '#3fb950', '#f85149'],
            borderRadius: 6,
            barPercentage: 0.6
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1, color: '#8b949e' }, grid: { color: 'rgba(139,148,158,0.1)' } },
            x: { ticks: { color: '#8b949e' }, grid: { display: false } }
          }
        }
      });
      this._charts.push(chart);
    }
  },

  // ============ FINANCE REPORT ============
  _renderFinanceReport(container) {
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');

    // Monthly breakdown
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const monthStr = `2026-${String(m).padStart(2, '0')}`;
      const revenue = invoices
        .filter(i => i.status === 'paid' && i.paidDate && i.paidDate.startsWith(monthStr))
        .reduce((s, i) => s + i.amount, 0);
      const expense = expenses
        .filter(e => e.date && e.date.startsWith(monthStr))
        .reduce((s, e) => s + e.amount, 0);
      months.push({ month: `T${m}`, revenue, expense, profit: revenue - expense });
    }

    const totalRevenue = months.reduce((s, m) => s + m.revenue, 0);
    const totalExpense = months.reduce((s, m) => s + m.expense, 0);
    const totalProfit = totalRevenue - totalExpense;

    container.innerHTML = `
      <h3 style="margin-bottom:16px;"><i data-lucide="trending-up" style="width:20px;height:20px;vertical-align:middle;"></i> BÁO CÁO TÀI CHÍNH</h3>

      <div class="stats-grid stats-grid--3" style="margin-bottom:24px;">
        <div class="stat-card stat-card--success">
          <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalRevenue)}</div>
          <div class="stat-card__label">Tổng Doanh thu</div>
        </div>
        <div class="stat-card stat-card--danger">
          <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalExpense)}</div>
          <div class="stat-card__label">Tổng Chi phí</div>
        </div>
        <div class="stat-card ${totalProfit >= 0 ? 'stat-card--success' : 'stat-card--danger'}">
          <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalProfit)}</div>
          <div class="stat-card__label">Lợi nhuận</div>
        </div>
      </div>

      <div class="chart-container" style="margin-bottom:24px;">
        <h4 style="margin-bottom:12px;">Biến động tài chính theo tháng (2026)</h4>
        <canvas id="report-finance-chart"></canvas>
      </div>

      <h4 style="margin-bottom:12px;">Kết quả kinh doanh theo tháng</h4>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr><th>Tháng</th><th style="text-align:right;">Doanh thu</th><th style="text-align:right;">Chi phí</th><th style="text-align:right;">Lợi nhuận</th></tr>
          </thead>
          <tbody>
            ${months.filter(m => m.revenue > 0 || m.expense > 0).map(m => `
              <tr>
                <td>${m.month}/2026</td>
                <td style="text-align:right;color:var(--color-success);">${ASMS.Utils.formatCurrency(m.revenue)}</td>
                <td style="text-align:right;color:var(--color-danger);">${ASMS.Utils.formatCurrency(m.expense)}</td>
                <td style="text-align:right;color:${m.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)'};">
                  <strong>${ASMS.Utils.formatCurrency(m.profit)}</strong>
                </td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="border-top:2px solid var(--border-primary);">
              <td><strong>TỔNG</strong></td>
              <td style="text-align:right;color:var(--color-success);"><strong>${ASMS.Utils.formatCurrency(totalRevenue)}</strong></td>
              <td style="text-align:right;color:var(--color-danger);"><strong>${ASMS.Utils.formatCurrency(totalExpense)}</strong></td>
              <td style="text-align:right;color:${totalProfit >= 0 ? 'var(--color-success)' : 'var(--color-danger)'};">
                <strong>${ASMS.Utils.formatCurrency(totalProfit)}</strong>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      ${this._formulaBox('tai-chinh')}
    `;

    const ctx = document.getElementById('report-finance-chart')?.getContext('2d');
    if (ctx) {
      const activeMonths = months.filter(m => m.revenue > 0 || m.expense > 0);
      const chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: activeMonths.map(m => m.month),
          datasets: [
            {
              label: 'Doanh thu',
              data: activeMonths.map(m => m.revenue),
              borderColor: '#3fb950',
              backgroundColor: 'rgba(63,185,80,0.1)',
              fill: true,
              tension: 0.3,
              pointRadius: 4,
              pointBackgroundColor: '#3fb950'
            },
            {
              label: 'Chi phí',
              data: activeMonths.map(m => m.expense),
              borderColor: '#f85149',
              backgroundColor: 'rgba(248,81,73,0.1)',
              fill: true,
              tension: 0.3,
              pointRadius: 4,
              pointBackgroundColor: '#f85149'
            },
            {
              label: 'Lợi nhuận',
              data: activeMonths.map(m => m.profit),
              borderColor: '#58a6ff',
              borderDash: [5, 5],
              fill: false,
              tension: 0.3,
              pointRadius: 4,
              pointBackgroundColor: '#58a6ff'
            }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom', labels: { color: '#8b949e', padding: 16 } }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                color: '#8b949e',
                callback: v => v >= 1000000 ? (v / 1000000).toFixed(0) + 'M' : ASMS.Utils.formatCurrency(v)
              },
              grid: { color: 'rgba(139,148,158,0.1)' }
            },
            x: { ticks: { color: '#8b949e' }, grid: { display: false } }
          }
        }
      });
      this._charts.push(chart);
    }
  },

  // ============ DEBT REPORT ============
  _renderDebtReport(container) {
    const invoices = ASMS.Store.getAll('invoices');
    const now = new Date();

    const unpaid = invoices.filter(i => i.status !== 'paid');
    const overdue = unpaid.filter(i => new Date(i.dueDate) < now);

    // Aging analysis
    const aging = { current: [], days30: [], days60: [], days90: [], over90: [] };
    unpaid.forEach(inv => {
      const dueDate = new Date(inv.dueDate);
      const daysOverdue = Math.floor((now - dueDate) / 86400000);
      if (daysOverdue <= 0) aging.current.push(inv);
      else if (daysOverdue <= 30) aging.days30.push(inv);
      else if (daysOverdue <= 60) aging.days60.push(inv);
      else if (daysOverdue <= 90) aging.days90.push(inv);
      else aging.over90.push(inv);
    });

    const agingData = [
      { label: 'Chưa đến hạn', items: aging.current, color: '#3fb950' },
      { label: '1-30 ngày', items: aging.days30, color: '#d29922' },
      { label: '31-60 ngày', items: aging.days60, color: '#f0883e' },
      { label: '61-90 ngày', items: aging.days90, color: '#f85149' },
      { label: 'Trên 90 ngày', items: aging.over90, color: '#da3633' }
    ];

    const totalUnpaid = unpaid.reduce((s, i) => s + i.amount, 0);
    const totalOverdue = overdue.reduce((s, i) => s + i.amount, 0);

    container.innerHTML = `
      <h3 style="margin-bottom:16px;"><i data-lucide="receipt" style="width:20px;height:20px;vertical-align:middle;"></i> BÁO CÁO CÔNG NỢ</h3>

      <div class="stats-grid stats-grid--3" style="margin-bottom:24px;">
        <div class="stat-card stat-card--warning">
          <div class="stat-card__value">${unpaid.length}</div>
          <div class="stat-card__label">Hóa đơn chưa thu</div>
        </div>
        <div class="stat-card stat-card--info">
          <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalUnpaid)}</div>
          <div class="stat-card__label">Tổng công nợ</div>
        </div>
        <div class="stat-card stat-card--danger">
          <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalOverdue)}</div>
          <div class="stat-card__label">Nợ quá hạn</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:300px 1fr;gap:24px;margin-bottom:24px;">
        <div class="chart-container">
          <h4 style="margin-bottom:12px;">Phân bổ tuổi nợ</h4>
          <canvas id="report-debt-chart"></canvas>
        </div>
        <div>
          <h4 style="margin-bottom:12px;">Tổng hợp tuổi nợ</h4>
          <div class="table-container">
            <table class="data-table">
              <thead><tr><th>Khoảng thời gian</th><th style="text-align:right;">Số HĐ</th><th style="text-align:right;">Tổng tiền</th></tr></thead>
              <tbody>
                ${agingData.map(a => `
                  <tr>
                    <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${a.color};margin-right:8px;"></span>${a.label}</td>
                    <td style="text-align:right;">${a.items.length}</td>
                    <td style="text-align:right;">${ASMS.Utils.formatCurrency(a.items.reduce((s, i) => s + i.amount, 0))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <h4 style="margin-bottom:12px;">Danh sách hóa đơn quá hạn</h4>
      <div class="table-container">
        <table class="data-table">
          <thead><tr><th>Mã HĐ</th><th>Khách hàng</th><th>Mô tả</th><th style="text-align:right;">Số tiền</th><th>Hạn thanh toán</th><th>Ngày quá hạn</th></tr></thead>
          <tbody>
            ${overdue.length === 0 ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">Không có hóa đơn quá hạn 🎉</td></tr>' :
              overdue.map(inv => {
                const cust = ASMS.Store.getById('customers', inv.customerId);
                const daysOver = Math.floor((now - new Date(inv.dueDate)) / 86400000);
                return `<tr>
                  <td><strong>${inv.id}</strong></td>
                  <td>${cust ? ASMS.Utils.escapeHtml(cust.companyName||cust.name) : '—'}</td>
                  <td>${ASMS.Utils.escapeHtml(inv.description)}</td>
                  <td style="text-align:right;">${ASMS.Utils.formatCurrency(inv.amount)}</td>
                  <td>${ASMS.Utils.formatDate(inv.dueDate)}</td>
                  <td><span style="color:var(--color-danger);font-weight:600;">${daysOver} ngày</span></td>
                </tr>`;
              }).join('')}
          </tbody>
        </table>
      </div>
      ${this._formulaBox('cong-no')}
    `;

    const ctx = document.getElementById('report-debt-chart')?.getContext('2d');
    if (ctx) {
      const chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: agingData.map(a => a.label),
          datasets: [{
            data: agingData.map(a => a.items.reduce((s, i) => s + i.amount, 0)),
            backgroundColor: agingData.map(a => a.color),
            borderColor: 'transparent',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          cutout: '60%',
          plugins: {
            legend: { position: 'bottom', labels: { color: '#8b949e', padding: 12, font: { size: 11 } } },
            tooltip: {
              callbacks: { label: (ctx) => `${ctx.label}: ${ASMS.Utils.formatCurrency(ctx.raw)}` }
            }
          }
        }
      });
      this._charts.push(chart);
    }
  },

  // ============ EMPLOYEE PERFORMANCE REPORT ============
  _renderEmployeeReport(container) {
    const employees = ASMS.Store.query('employees', e => e.status === 'active');
    const tasks = ASMS.Store.getAll('tasks');

    const perfData = employees.map(emp => {
      const empTasks = tasks.filter(t => t.assigneeId === emp.id);
      const completed = empTasks.filter(t => t.status === 'completed');
      const onTime = completed.filter(t => !t.completedDate || !t.dueDate || new Date(t.completedDate) <= new Date(t.dueDate));
      const totalHours = empTasks.reduce((s, t) => s + (t.actualHours || 0), 0);

      return {
        id: emp.id,
        name: emp.fullName,
        position: emp.position,
        avatar: emp.avatar,
        color: emp.color,
        totalTasks: empTasks.length,
        completed: completed.length,
        onTimeRate: completed.length > 0 ? Math.round((onTime.length / completed.length) * 100) : 0,
        avgHours: completed.length > 0 ? parseFloat((totalHours / completed.length).toFixed(1)) : 0,
        totalHours
      };
    });

    container.innerHTML = `
      <h3 style="margin-bottom:16px;"><i data-lucide="users" style="width:20px;height:20px;vertical-align:middle;"></i> BÁO CÁO HIỆU SUẤT NHÂN VIÊN</h3>

      <div class="chart-container" style="margin-bottom:24px;">
        <h4 style="margin-bottom:12px;">So sánh hiệu suất</h4>
        <canvas id="report-emp-chart"></canvas>
      </div>

      <h4 style="margin-bottom:12px;">Chi tiết hiệu suất</h4>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Chức vụ</th>
              <th style="text-align:center;">Tổng CV</th>
              <th style="text-align:center;">Hoàn thành</th>
              <th style="text-align:center;">Đúng hạn (%)</th>
              <th style="text-align:center;">Tổng giờ</th>
              <th style="text-align:center;">TB giờ/task</th>
            </tr>
          </thead>
          <tbody>
            ${perfData.map(p => `
              <tr>
                <td>
                  <div style="display:flex;align-items:center;gap:8px;">
                    ${ASMS.Utils.getAvatarHtml(p.avatar, p.color, 'sm')}
                    <strong>${ASMS.Utils.escapeHtml(p.name)}</strong>
                  </div>
                </td>
                <td>${ASMS.Utils.escapeHtml(p.position)}</td>
                <td style="text-align:center;">${p.totalTasks}</td>
                <td style="text-align:center;">${p.completed}</td>
                <td style="text-align:center;">
                  <span style="color:${p.onTimeRate >= 80 ? 'var(--color-success)' : p.onTimeRate >= 50 ? 'var(--color-warning)' : 'var(--color-danger)'}; font-weight:600;">
                    ${p.onTimeRate}%
                  </span>
                </td>
                <td style="text-align:center;">${p.totalHours}h</td>
                <td style="text-align:center;">${p.avgHours}h</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${this._formulaBox('hieu-suat-nv')}
    `;

    const ctx = document.getElementById('report-emp-chart')?.getContext('2d');
    if (ctx) {
      const chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: perfData.map(p => p.name),
          datasets: [
            {
              label: 'Hoàn thành',
              data: perfData.map(p => p.completed),
              backgroundColor: '#3fb950',
              borderRadius: 4,
              barPercentage: 0.5
            },
            {
              label: 'Đang làm',
              data: perfData.map(p => p.totalTasks - p.completed),
              backgroundColor: '#58a6ff',
              borderRadius: 4,
              barPercentage: 0.5
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          plugins: { legend: { position: 'bottom', labels: { color: '#8b949e', padding: 16 } } },
          scales: {
            x: { stacked: true, beginAtZero: true, ticks: { stepSize: 1, color: '#8b949e' }, grid: { color: 'rgba(139,148,158,0.1)' } },
            y: { stacked: true, ticks: { color: '#8b949e' }, grid: { display: false } }
          }
        }
      });
      this._charts.push(chart);
    }
  },

  // ============ CUSTOMER REPORT ============
  // ── Customer report helpers (thời gian xử lý & lãi/lỗ dự án) ──

  // Chi phí được coi là LƯƠNG (đã có trong PCA) — để loại khỏi overhead, tránh đếm trùng.
  _isLaborExpense(e) { return /lương|bhxh|thưởng|phúc lợi|bảo hiểm/i.test(e.category || ''); },

  // Ô "Giải thích công thức" gắn dưới mỗi báo cáo. Lấy công thức từ /guide (nguồn duy nhất → tự đồng bộ).
  // Nhận 1 hoặc nhiều id mục guide; gộp các metrics {name, formula, note} thành bảng mở/đóng.
  _formulaBox(...sectionIds) {
    const secs = (window.ASMS && ASMS.Pages && ASMS.Pages.Guide && ASMS.Pages.Guide._sections) || [];
    const metrics = [];
    sectionIds.forEach(id => {
      const s = secs.find(x => x.id === id);
      if (s && Array.isArray(s.metrics)) metrics.push(...s.metrics);
    });
    if (metrics.length === 0) return '';
    const esc = ASMS.Utils.escapeHtml;
    return `
      <details style="margin-top:24px;border:1px solid var(--color-border);border-radius:10px;overflow:hidden;background:var(--color-card-bg);">
        <summary style="padding:12px 16px;cursor:pointer;font-weight:700;font-size:0.85rem;color:var(--color-text);user-select:none;">
          📐 Giải thích công thức tính <span style="font-weight:400;color:var(--color-text-tertiary);font-size:0.78rem;">(bấm để mở/đóng)</span>
        </summary>
        <div style="padding:0 14px 12px;overflow-x:auto;">
          <table class="data-table" style="font-size:0.8rem;">
            <thead><tr><th style="width:32%;">Chỉ tiêu</th><th>Công thức &amp; ghi chú</th></tr></thead>
            <tbody>
              ${metrics.map(m => `
                <tr>
                  <td><strong>${esc(m.name || '')}</strong></td>
                  <td>${esc(m.formula || '')}${m.note ? `<div style="color:var(--color-text-tertiary);font-size:0.74rem;margin-top:3px;">${esc(m.note)}</div>` : ''}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </details>`;
  },

  // Ma trận GIỜ THỰC TẾ theo (loại việc × cấp phức tạp KH) — chuẩn bị dữ liệu cho ĐỊNH MỨC GIỜ CHUẨN.
  // Lấy TB giờ thực tế của các công việc ĐÃ HOÀN THÀNH (actualHours > 0). Càng nhiều dữ liệu, định mức càng sát.
  _renderStandardHoursMatrix() {
    const customers = ASMS.Store.getAll('customers');
    const custLvl = {};
    customers.forEach(c => { custLvl[c.id] = c.complexityLevel || 0; });
    const LEVELS = [1, 2, 3, 4, 0]; // 0 = chưa phân hạng
    const lvlLabel = { 1: 'C1', 2: 'C2', 3: 'C3', 4: 'C4', 0: 'Chưa PH' };

    const matrix = {}; // serviceType -> level -> { sum, count }
    let grand = 0;
    ASMS.Store.getAll('tasks')
      .filter(t => !t.parentId && t.status === 'completed' && (t.actualHours || 0) > 0)
      .forEach(t => {
        const svc = t.serviceType || 'Khác';
        const lvl = t.customerId ? (custLvl[t.customerId] || 0) : 0;
        matrix[svc] = matrix[svc] || {};
        matrix[svc][lvl] = matrix[svc][lvl] || { sum: 0, count: 0 };
        matrix[svc][lvl].sum += t.actualHours;
        matrix[svc][lvl].count++;
        grand++;
      });

    const svcs = Object.keys(matrix).sort((a, b) => a.localeCompare(b, 'vi'));
    const cell = (m) => m && m.count > 0
      ? `<strong>${(m.sum / m.count).toFixed(1)}h</strong><div style="font-size:0.66rem;color:var(--color-text-tertiary);">${m.count} việc</div>`
      : '<span style="color:var(--color-text-tertiary);">—</span>';

    return `
      <h4 style="margin:32px 0 6px;"><i data-lucide="ruler" style="width:18px;height:18px;vertical-align:middle;"></i> Giờ thực tế theo loại việc × độ phức tạp KH <span style="font-size:0.72rem;font-weight:400;color:var(--color-text-tertiary);">(chuẩn bị định mức giờ chuẩn)</span></h4>
      <p style="font-size:0.75rem;color:var(--color-text-tertiary);margin-bottom:12px;">Trung bình <strong>giờ thực tế</strong> của các công việc đã hoàn thành, theo loại việc và cấp phức tạp khách hàng. Đây là dữ liệu nền để sau này đặt <strong>định mức giờ chuẩn</strong> sát thực tế thay vì áp đặt. Càng nhiều việc hoàn thành (có nhập giờ thực tế), con số càng đáng tin.</p>
      ${grand === 0 ? `
        <div class="empty-state" style="padding:24px;"><div class="empty-state__icon"><i data-lucide="ruler"></i></div><div class="empty-state__title">Chưa có công việc hoàn thành kèm giờ thực tế</div><div class="empty-state__text">Số liệu sẽ tích lũy dần khi nhân viên hoàn thành việc & nhập giờ thực tế.</div></div>` : `
        <div class="table-container">
          <table class="data-table" style="font-size:0.82rem;">
            <thead>
              <tr>
                <th>Loại việc</th>
                ${LEVELS.map(l => `<th style="text-align:center;">${lvlLabel[l]}</th>`).join('')}
                <th style="text-align:center;">TB chung</th>
              </tr>
            </thead>
            <tbody>
              ${svcs.map(svc => {
                const row = matrix[svc];
                const all = LEVELS.reduce((acc, l) => { const m = row[l]; if (m) { acc.sum += m.sum; acc.count += m.count; } return acc; }, { sum: 0, count: 0 });
                return `
                  <tr>
                    <td><strong>${ASMS.Utils.escapeHtml(svc)}</strong></td>
                    ${LEVELS.map(l => `<td style="text-align:center;">${cell(row[l])}</td>`).join('')}
                    <td style="text-align:center;background:var(--color-bg-tertiary);">${all.count > 0 ? `<strong>${(all.sum / all.count).toFixed(1)}h</strong><div style="font-size:0.66rem;color:var(--color-text-tertiary);">${all.count} việc</div>` : '—'}</td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`}`;
  },

  // P&L theo dự án dựa trên PCA (chuẩn "cách ②" — nguồn duy nhất cho lợi nhuận dự án):
  // • Chi phí lương = lương phân bổ (gross + phúc lợi) từ projectCostAllocations, CỘNG DỒN mọi kỳ PCA trong [from,to].
  // • Chi phí chung (overhead) = các khoản chi KHÔNG phải lương, hấp thụ vào dự án theo tỉ lệ chi phí lương.
  // • Doanh thu KH (hóa đơn đã thu) chia về TỪNG dự án theo tỉ lệ chi phí lương (per-project thật).
  // • Lợi nhuận = Doanh thu − Lương − Overhead (lợi nhuận ròng theo dự án).
  // from/to dạng 'YYYY-MM-DD' (rỗng = toàn thời gian). Trả về 1 dòng / mỗi dự án khách hàng.
  _projectPnlFromPCA(from, to) {
    const projects  = ASMS.Store.getAll('projects');
    const customers = ASMS.Store.getAll('customers');
    const invoices  = ASMS.Store.getAll('invoices');
    const expenses  = ASMS.Store.getAll('expenses');
    const tasks     = ASMS.Store.getAll('tasks').filter(t => !t.parentId);

    const ymOf = (s) => s ? (parseInt(s.slice(0, 4)) * 12 + parseInt(s.slice(5, 7))) : null;
    const fromYM = ymOf(from), toYM = ymOf(to);
    const inRange = (d) => (!from || (d && d >= from)) && (!to || (d && d <= to + 'T23:59:59'));

    // 1) Chi phí lương theo dự án — cộng dồn các kỳ PCA trong khoảng
    const laborByProj = {};
    let totalLaborAll = 0;
    ASMS.Store.getAll('projectCostAllocations').forEach(rec => {
      const ym = (rec.year || 0) * 12 + (rec.month || 0);
      if (fromYM && ym < fromYM) return;
      if (toYM && ym > toYM) return;
      (rec.allocations || []).forEach(a => { laborByProj[a.projectId] = (laborByProj[a.projectId] || 0) + (a.amount || 0); totalLaborAll += (a.amount || 0); });
    });

    // 1b) Tổng overhead trong kỳ (chi phí KHÔNG phải lương) — hấp thụ theo tỉ lệ chi phí lương
    const totalOverhead = expenses
      .filter(e => !this._isLaborExpense(e) && inRange(e.date || e.createdAt || ''))
      .reduce((s, e) => s + (e.amount || 0), 0);

    // 2) Doanh thu đã thu theo KH trong kỳ (ưu tiên ngày thanh toán thực tế)
    const custPaidRev = {};
    invoices.filter(i => i.status === 'paid' && i.customerId).forEach(i => {
      const d = i.paidDate || i.date || i.issueDate || i.createdAt || '';
      if (!inRange(d)) return;
      custPaidRev[i.customerId] = (custPaidRev[i.customerId] || 0) + (i.amount || 0);
    });

    // 3) Dự án đại diện mỗi KH (fallback chia doanh thu khi KH chưa có dữ liệu PCA)
    const taskCountByProj = {};
    tasks.forEach(t => { if (t.projectId) taskCountByProj[t.projectId] = (taskCountByProj[t.projectId] || 0) + 1; });
    const repByCust = {};
    projects.forEach(p => {
      if (!p.customerId) return;
      const score = (taskCountByProj[p.id] || 0) + (p.isRetainer ? 0 : 1e6);
      const cur = repByCust[p.customerId];
      if (!cur || score > cur.score) repByCust[p.customerId] = { pid: p.id, score };
    });

    // 4) Tổng chi phí lương theo KH (mẫu số để chia doanh thu theo tỉ lệ chi phí)
    const custTotalLabor = {};
    projects.forEach(p => { if (p.customerId) custTotalLabor[p.customerId] = (custTotalLabor[p.customerId] || 0) + (laborByProj[p.id] || 0); });

    // §3.4: index 1 lần (O(n)) thay cho filter/find lồng trong vòng lặp dự án (O(n²)).
    const tasksByProj = new Map();
    tasks.forEach(t => {
      if (!t.projectId) return;
      if (!tasksByProj.has(t.projectId)) tasksByProj.set(t.projectId, []);
      tasksByProj.get(t.projectId).push(t);
    });
    const custById = new Map();
    customers.forEach(c => custById.set(c.id, c));

    // 5) Mỗi dự án khách hàng → 1 dòng P&L (doanh thu, lương, overhead, lợi nhuận ròng)
    const rows = [];
    const now = new Date();
    projects.filter(p => p.customerId).forEach(p => {
      const labor    = laborByProj[p.id] || 0;
      const overhead = totalLaborAll > 0 ? Math.round(totalOverhead * labor / totalLaborAll) : 0; // hấp thụ theo tỉ lệ lương
      const custRev  = custPaidRev[p.customerId] || 0;
      const totLab   = custTotalLabor[p.customerId] || 0;
      let revenue;
      if (totLab > 0) revenue = Math.round(custRev * labor / totLab);            // chia theo tỉ lệ chi phí lương
      else revenue = (repByCust[p.customerId] && repByCust[p.customerId].pid === p.id) ? custRev : 0; // fallback: chưa có PCA → dồn dự án đại diện
      if (revenue === 0 && labor === 0) return;                                   // bỏ dự án không phát sinh
      const projTasks = tasksByProj.get(p.id) || [];
      const hours = projTasks.reduce((s, t) => s + (t.actualHours || 0), 0);
      const progress = projTasks.length ? Math.round(projTasks.reduce((s, t) => s + (t.progress || 0), 0) / projTasks.length) : 0;
      const cust = custById.get(p.customerId);
      const cost = labor + overhead;
      const profit = revenue - cost;
      rows.push({
        projectId: p.id, projectName: p.name || p.id,
        customerId: p.customerId,
        customerName: cust ? (cust.companyName || cust.name || cust.id) : '—',
        hours, taskCount: projTasks.length,
        revenue, labor, overhead, cost, profit,
        margin: revenue > 0 ? Math.round(profit / revenue * 100) : 0,
        progress, status: p.status,
        isOverdue: p.status !== 'completed' && p.dueDate && new Date(p.dueDate) < now
      });
    });
    return rows;
  },

  _taskInRange(t, from, to) {
    const start = t.startDate || (t.createdAt || '').split('T')[0] || '';
    if (to && start && start > to) return false;             // bắt đầu sau kỳ
    if (from && t.completedDate && t.completedDate < from) return false; // hoàn thành trước kỳ
    return true;
  },

  _taskTimeliness(t) {
    const today = new Date().toISOString().split('T')[0];
    if (t.status === 'completed' && t.completedDate) {
      if (t.dueDate && t.completedDate > t.dueDate) return { label: 'Trễ hạn', color: 'var(--color-danger)' };
      return { label: 'Đúng hạn', color: 'var(--color-success)' };
    }
    if (t.dueDate && t.dueDate < today) return { label: 'Quá hạn', color: 'var(--color-danger)' };
    return { label: 'Đang xử lý', color: 'var(--color-text-tertiary)' };
  },

  _isActiveCustomer(c) {
    // Tương thích cả KH tạo qua form (dùng field status) lẫn seed/cũ (dùng contractStatus)
    return ((c.status || c.contractStatus || 'active') === 'active');
  },

  _renderCustomerReport(container) {
    const { from, to } = this._getDateRange();
    const customers = ASMS.Store.query('customers', c => this._isActiveCustomer(c));
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');
    const employees = ASMS.Store.getAll('employees');
    const allProjects = ASMS.Store.getAll('projects');

    // P&L theo dự án (chuẩn PCA, toàn bộ thời gian) — dùng chung cho bảng KH lẫn bảng dự án
    const pnlAll = this._projectPnlFromPCA('', '');
    // Chi phí theo KH = tổng (lương + overhead) các dự án của KH đó
    const costByCust = {};
    pnlAll.forEach(r => { costByCust[r.customerId] = (costByCust[r.customerId] || 0) + r.cost; });

    // Revenue + cost (PCA) per customer
    const custData = customers.map(c => {
      const custInvoices = invoices.filter(i => i.customerId === c.id);
      const totalRevenue = custInvoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
      const pendingRevenue = custInvoices.filter(i => i.status !== 'paid').reduce((s, i) => s + i.amount, 0);
      const estCost = costByCust[c.id] || 0;   // chi phí thật từ PCA (lương + overhead), không còn chia theo phí
      const profit = totalRevenue - estCost;

      return {
        id: c.id,
        name: c.companyName || c.name || c.id,
        monthlyFee: c.monthlyFee,
        totalRevenue,
        pendingRevenue,
        estCost,
        profit,
        margin: totalRevenue > 0 ? Math.round((profit / totalRevenue) * 100) : 0
      };
    }).sort((a, b) => b.totalRevenue - a.totalRevenue);

    // ── Thời gian xử lý: top-level tasks theo KH, lọc theo kỳ ──
    const timeData = customers.map(c => {
      const tasks = ASMS.Store.query('tasks', t => t.customerId === c.id && !t.parentId)
        .filter(t => this._taskInRange(t, from, to));
      const sumEst = tasks.reduce((s, t) => s + (t.estimatedHours || 0), 0);
      const sumAct = tasks.reduce((s, t) => s + (t.actualHours || 0), 0);
      const onTime = tasks.filter(t => this._taskTimeliness(t).label === 'Đúng hạn').length;
      const doneCount = tasks.filter(t => t.status === 'completed').length;
      return { id: c.id, name: c.companyName || c.name || c.id, tasks, sumEst, sumAct, onTime, doneCount };
    }).filter(c => c.tasks.length > 0);

    // ── Lãi/Lỗ theo dự án (dùng lại pnlAll) — lỗ lên đầu để dễ nhận diện ──
    const pnlRows = [...pnlAll].sort((a, b) => a.profit - b.profit);
    this._customerReportCache = { custData, timeData, pnlRows };

    const fmtH = h => (Math.round((h || 0) * 10) / 10) + 'h';

    container.innerHTML = `
      <h3 style="margin-bottom:16px;"><i data-lucide="building-2" style="width:20px;height:20px;vertical-align:middle;"></i> BÁO CÁO KHÁCH HÀNG</h3>

      <h4 style="margin-bottom:12px;">Chi tiết doanh thu & lợi nhuận</h4>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th style="text-align:right;">Phí/tháng</th>
              <th style="text-align:right;">Doanh thu đã thu</th>
              <th style="text-align:right;">Còn phải thu</th>
              <th style="text-align:right;" title="Lương phân bổ (PCA) + chi phí chung của các dự án của KH">Chi phí (Lương+Chung)</th>
              <th style="text-align:right;">Lợi nhuận ròng</th>
              <th style="text-align:center;">Biên LN</th>
            </tr>
          </thead>
          <tbody>
            ${custData.map(c => `
              <tr>
                <td><strong>${ASMS.Utils.escapeHtml(c.companyName||c.name)}</strong></td>
                <td style="text-align:right;">${ASMS.Utils.formatCurrency(c.monthlyFee)}</td>
                <td style="text-align:right;color:var(--color-success);">${ASMS.Utils.formatCurrency(c.totalRevenue)}</td>
                <td style="text-align:right;color:var(--color-warning);">${ASMS.Utils.formatCurrency(c.pendingRevenue)}</td>
                <td style="text-align:right;color:var(--color-danger);">${ASMS.Utils.formatCurrency(c.estCost)}</td>
                <td style="text-align:right;color:${c.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)'};">
                  <strong>${ASMS.Utils.formatCurrency(c.profit)}</strong>
                </td>
                <td style="text-align:center;">
                  <span style="color:${c.margin >= 20 ? 'var(--color-success)' : c.margin >= 0 ? 'var(--color-warning)' : 'var(--color-danger)'}; font-weight:600;">
                    ${c.margin}%
                  </span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- ⏱️ Thời gian xử lý công việc theo khách hàng -->
      <h4 style="margin:32px 0 6px;"><i data-lucide="clock" style="width:18px;height:18px;vertical-align:middle;"></i> Thời gian xử lý công việc theo khách hàng</h4>
      <p style="font-size:0.75rem;color:var(--color-text-tertiary);margin-bottom:12px;">Giờ công thực tế vs ước tính cho từng công việc (lọc theo kỳ đã chọn). Chênh lệch dương = vượt giờ ước tính.</p>
      ${timeData.length === 0 ? `
        <div class="empty-state" style="padding:24px;"><div class="empty-state__icon"><i data-lucide="clock"></i></div><div class="empty-state__title">Không có công việc trong kỳ</div></div>` : `
        <div class="table-container">
          <table class="data-table" style="font-size:0.82rem;">
            <thead>
              <tr>
                <th>Công việc</th><th>Dự án</th><th>Phụ trách</th>
                <th style="text-align:right;">Giờ ước tính</th>
                <th style="text-align:right;">Giờ thực tế</th>
                <th style="text-align:right;">Chênh lệch</th>
                <th style="text-align:center;">Tiến độ / Hạn</th>
              </tr>
            </thead>
            <tbody>
              ${timeData.map(c => {
                const proj = id => { const p = allProjects.find(x => x.id === id); return p ? p.name : '—'; };
                const empName = id => { const e = employees.find(x => x.id === id); return e ? e.fullName : '—'; };
                const header = `
                  <tr style="background:var(--color-bg-tertiary);font-weight:700;">
                    <td colspan="3"><i data-lucide="building-2" style="width:13px;height:13px;vertical-align:-2px;"></i> ${ASMS.Utils.escapeHtml(c.companyName||c.name)} <span style="font-weight:400;color:var(--color-text-tertiary);">· ${c.tasks.length} CV · HT ${c.doneCount} · đúng hạn ${c.onTime}/${c.tasks.length}</span></td>
                    <td style="text-align:right;">${fmtH(c.sumEst)}</td>
                    <td style="text-align:right;">${fmtH(c.sumAct)}</td>
                    <td style="text-align:right;">${(() => { const d = c.sumAct - c.sumEst; return `<span style="color:${d > 0 ? 'var(--color-danger)' : d < 0 ? 'var(--color-success)' : 'var(--color-text-tertiary)'};">${d > 0 ? '+' : ''}${fmtH(d)}</span>`; })()}</td>
                    <td></td>
                  </tr>`;
                const rows = c.tasks.map(t => {
                  const d = (t.actualHours || 0) - (t.estimatedHours || 0);
                  const tl = this._taskTimeliness(t);
                  return `
                    <tr>
                      <td style="padding-left:18px;">${ASMS.Utils.escapeHtml(t.title || '—')}</td>
                      <td style="color:var(--color-text-secondary);">${ASMS.Utils.escapeHtml(proj(t.projectId))}</td>
                      <td>${ASMS.Utils.escapeHtml(empName(t.assigneeId))}</td>
                      <td style="text-align:right;">${fmtH(t.estimatedHours)}</td>
                      <td style="text-align:right;">${fmtH(t.actualHours)}</td>
                      <td style="text-align:right;color:${d > 0 ? 'var(--color-danger)' : d < 0 ? 'var(--color-success)' : 'var(--color-text-tertiary)'};">${d > 0 ? '+' : ''}${fmtH(d)}</td>
                      <td style="text-align:center;"><span style="color:${tl.color};font-weight:600;">${tl.label}</span></td>
                    </tr>`;
                }).join('');
                return header + rows;
              }).join('')}
            </tbody>
          </table>
        </div>`}

      <!-- 📊 Lãi/Lỗ theo dự án -->
      <h4 style="margin:32px 0 6px;"><i data-lucide="scale" style="width:18px;height:18px;vertical-align:middle;"></i> Lãi/Lỗ theo dự án</h4>
      <p style="font-size:0.75rem;color:var(--color-text-tertiary);margin-bottom:12px;">Lợi nhuận RÒNG theo dự án (toàn bộ thời gian). <strong>CP Lương = lương phân bổ PCA</strong> (gross + phúc lợi, cộng dồn các kỳ). <strong>CP Chung = chi phí gián tiếp</strong> (thuê VP, phần mềm, điện nước… không phải lương) hấp thụ theo tỉ lệ lương. <strong>Doanh thu chia về dự án theo tỉ lệ lương.</strong> Cần đã chạy "Tính lương &amp; Phân bổ".</p>
      ${pnlRows.length === 0 ? `
        <div class="empty-state" style="padding:24px;"><div class="empty-state__icon"><i data-lucide="scale"></i></div><div class="empty-state__title">Chưa có dữ liệu dự án</div></div>` : `
        <div class="table-container">
          <table class="data-table" style="font-size:0.82rem;">
            <thead>
              <tr>
                <th>Dự án</th><th>Khách hàng</th>
                <th style="text-align:right;">Giờ công</th>
                <th style="text-align:right;">Doanh thu</th>
                <th style="text-align:right;">CP Lương</th>
                <th style="text-align:right;">CP Chung</th>
                <th style="text-align:right;">Lợi nhuận ròng</th>
                <th style="text-align:center;">Biên LN</th>
                <th style="text-align:center;">Kết quả</th>
              </tr>
            </thead>
            <tbody>
              ${pnlRows.map(r => `
                <tr>
                  <td><strong>${ASMS.Utils.escapeHtml(r.projectName)}</strong></td>
                  <td style="color:var(--color-text-secondary);">${ASMS.Utils.escapeHtml(r.customerName)}</td>
                  <td style="text-align:right;">${fmtH(r.hours)} <span style="color:var(--color-text-tertiary);font-size:0.7rem;">(${r.taskCount})</span></td>
                  <td style="text-align:right;color:var(--color-success);">${ASMS.Utils.formatCurrency(r.revenue)}</td>
                  <td style="text-align:right;color:var(--color-danger);">${ASMS.Utils.formatCurrency(r.labor)}</td>
                  <td style="text-align:right;color:var(--color-danger);">${r.overhead > 0 ? ASMS.Utils.formatCurrency(r.overhead) : '—'}</td>
                  <td style="text-align:right;color:${r.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)'};"><strong>${ASMS.Utils.formatCurrency(r.profit)}</strong></td>
                  <td style="text-align:center;color:${r.margin >= 20 ? 'var(--color-success)' : r.margin >= 0 ? 'var(--color-warning)' : 'var(--color-danger)'};font-weight:600;">${r.margin}%</td>
                  <td style="text-align:center;"><span class="badge ${r.profit >= 0 ? 'badge--success' : 'badge--danger'}">${r.profit >= 0 ? 'Lãi' : 'Lỗ'}</span></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`}

      ${this._renderStandardHoursMatrix()}

      ${this._formulaBox('khach-hang')}
    `;
  },

  // ============ EXPORT ============
  _exportCurrentReport() {
    switch (this._currentReport) {
      case 'tasks': this._exportTaskReport(); break;
      case 'finance': this._exportFinanceReport(); break;
      case 'debt': this._exportDebtReport(); break;
      case 'employees': this._exportEmployeeReport(); break;
      case 'customers': this._exportCustomerReport(); break;
    }
  },

  _exportTaskReport() {
    const { from, to } = this._getDateRange();
    let tasks = ASMS.Store.getAll('tasks');
    if (from) tasks = tasks.filter(t => t.createdAt >= from);
    if (to) tasks = tasks.filter(t => t.createdAt <= to + 'T23:59:59');

    const columns = [
      { label: 'Mã CV', key: 'id' },
      { label: 'Tiêu đề', key: 'title' },
      { label: 'Khách hàng', value: t => { const c = ASMS.Store.getById('customers', t.customerId); return c ? (c.companyName||c.name) : ''; } },
      { label: 'Nhân viên', value: t => { const e = ASMS.Store.getById('employees', t.assigneeId); return e ? e.fullName : ''; } },
      { label: 'Trạng thái', key: 'status' },
      { label: 'Tiến độ (%)', key: 'progress' },
      { label: 'Hạn chót', value: t => ASMS.Utils.formatDate(t.dueDate) },
      { label: 'Ngày HT', value: t => ASMS.Utils.formatDate(t.completedDate) }
    ];
    ASMS.Utils.exportToExcel(tasks, columns, 'BaoCao_CongViec');
  },

  _exportFinanceReport() {
    const invoices = ASMS.Store.getAll('invoices').filter(i => i.status === 'paid');
    const columns = [
      { label: 'Mã HĐ', key: 'id' },
      { label: 'Mô tả', key: 'description' },
      { label: 'Khách hàng', value: i => { const c = ASMS.Store.getById('customers', i.customerId); return c ? (c.companyName||c.name) : ''; } },
      { label: 'Số tiền', key: 'amount' },
      { label: 'Ngày thanh toán', value: i => ASMS.Utils.formatDate(i.paidDate) },
      { label: 'Danh mục', key: 'category' }
    ];
    ASMS.Utils.exportToExcel(invoices, columns, 'BaoCao_TaiChinh');
  },

  _exportDebtReport() {
    const invoices = ASMS.Store.getAll('invoices').filter(i => i.status !== 'paid');
    const now = new Date();
    const columns = [
      { label: 'Mã HĐ', key: 'id' },
      { label: 'Khách hàng', value: i => { const c = ASMS.Store.getById('customers', i.customerId); return c ? (c.companyName||c.name) : ''; } },
      { label: 'Mô tả', key: 'description' },
      { label: 'Số tiền', key: 'amount' },
      { label: 'Hạn thanh toán', value: i => ASMS.Utils.formatDate(i.dueDate) },
      { label: 'Ngày quá hạn', value: i => { const d = Math.floor((now - new Date(i.dueDate)) / 86400000); return d > 0 ? d + ' ngày' : 'Chưa đến hạn'; } },
      { label: 'Trạng thái', key: 'status' }
    ];
    ASMS.Utils.exportToExcel(invoices, columns, 'BaoCao_CongNo');
  },

  _exportEmployeeReport() {
    const employees = ASMS.Store.query('employees', e => e.status === 'active');
    const tasks = ASMS.Store.getAll('tasks');
    const data = employees.map(emp => {
      const empTasks = tasks.filter(t => t.assigneeId === emp.id);
      const completed = empTasks.filter(t => t.status === 'completed');
      const onTime = completed.filter(t => !t.completedDate || !t.dueDate || new Date(t.completedDate) <= new Date(t.dueDate));
      const totalHours = empTasks.reduce((s, t) => s + (t.actualHours || 0), 0);
      return {
        name: emp.fullName,
        position: emp.position,
        totalTasks: empTasks.length,
        completed: completed.length,
        onTimeRate: completed.length > 0 ? Math.round((onTime.length / completed.length) * 100) : 0,
        totalHours,
        avgHours: completed.length > 0 ? (totalHours / completed.length).toFixed(1) : 0
      };
    });
    const columns = [
      { label: 'Nhân viên', key: 'name' },
      { label: 'Chức vụ', key: 'position' },
      { label: 'Tổng CV', key: 'totalTasks' },
      { label: 'Hoàn thành', key: 'completed' },
      { label: 'Đúng hạn (%)', key: 'onTimeRate' },
      { label: 'Tổng giờ', key: 'totalHours' },
      { label: 'TB giờ/task', key: 'avgHours' }
    ];
    ASMS.Utils.exportToExcel(data, columns, 'BaoCao_HieuSuat_NV');
  },

  _exportCustomerReport() {
    if (!window.XLSX) { ASMS.Utils.showNotification('Thư viện xuất Excel chưa được tải', 'error'); return; }
    if (!this._customerReportCache) this._generateReport();
    const cache = this._customerReportCache;
    if (!cache) { ASMS.Utils.showNotification('Vui lòng tạo báo cáo trước khi xuất', 'warning'); return; }
    const { custData, timeData, pnlRows } = cache;
    const employees = ASMS.Store.getAll('employees');
    const allProjects = ASMS.Store.getAll('projects');
    const empName = id => { const e = employees.find(x => x.id === id); return e ? e.fullName : ''; };
    const projName = id => { const p = allProjects.find(x => x.id === id); return p ? p.name : ''; };

    const aoa = (header, rows) => XLSX.utils.aoa_to_sheet([header, ...rows]);
    const wb = XLSX.utils.book_new();

    // Sheet 1 — Doanh thu & lợi nhuận theo KH
    XLSX.utils.book_append_sheet(wb, aoa(
      ['Khách hàng', 'Phí/tháng', 'Doanh thu đã thu', 'Còn phải thu', 'Chi phí (Lương+Chung, PCA)', 'Lợi nhuận ròng', 'Biên LN (%)'],
      custData.map(c => [c.name, c.monthlyFee, c.totalRevenue, c.pendingRevenue, c.estCost, c.profit, c.margin])
    ), 'DT theo KH');

    // Sheet 2 — Thời gian xử lý công việc
    const timeRows = [];
    timeData.forEach(c => c.tasks.forEach(t => {
      timeRows.push([c.name, t.title || '', projName(t.projectId), empName(t.assigneeId),
        t.estimatedHours || 0, t.actualHours || 0, (t.actualHours || 0) - (t.estimatedHours || 0),
        t.status || '', this._taskTimeliness(t).label]);
    }));
    XLSX.utils.book_append_sheet(wb, aoa(
      ['Khách hàng', 'Công việc', 'Dự án', 'Phụ trách', 'Giờ ước tính', 'Giờ thực tế', 'Chênh lệch giờ', 'Trạng thái', 'Tiến độ/Hạn'],
      timeRows
    ), 'Thoi gian xu ly');

    // Sheet 3 — Lãi/Lỗ theo dự án
    XLSX.utils.book_append_sheet(wb, aoa(
      ['Dự án', 'Khách hàng', 'Giờ công', 'Số CV', 'Doanh thu', 'CP Lương', 'CP Chung', 'Lợi nhuận ròng', 'Biên LN (%)', 'Kết quả'],
      pnlRows.map(r => [r.projectName, r.customerName, r.hours, r.taskCount, r.revenue, r.labor, r.overhead, r.profit, r.margin, r.profit >= 0 ? 'Lãi' : 'Lỗ'])
    ), 'Lai-Lo du an');

    XLSX.writeFile(wb, `BaoCao_KhachHang_${ASMS.Utils.formatDate(new Date(), 'iso')}.xlsx`);
    ASMS.Utils.showNotification('Đã xuất báo cáo khách hàng (3 sheet)!', 'success');
  },

  // ============================================================
  // BÁO CÁO TỔNG QUAN KINH DOANH
  // ============================================================
  _renderBusinessOverviewReport(container) {
    const { from, to } = this._getDateRange();
    const now = new Date();

    const allProjects  = ASMS.Store.getAll('projects');
    const allCustomers = ASMS.Store.getAll('customers');
    const allEmployees = ASMS.Store.getAll('employees');
    const allTasks     = ASMS.Store.getAll('tasks').filter(t => !t.parentId);
    const allInvoices  = ASMS.Store.getAll('invoices') || [];
    const allExpenses  = ASMS.Store.getAll('expenses') || [];

    // Filter by date range
    const filterDate = arr => arr.filter(i => {
      const d = i.date || i.createdAt || '';
      return (!from || d >= from) && (!to || d <= to + 'T23:59:59');
    });
    const invoices = filterDate(allInvoices);
    const expenses = filterDate(allExpenses);

    // ── KPI Tài chính ─────────────────────────────────────────
    const totalRevenue  = invoices.filter(i => i.status === 'paid').reduce((s,i) => s + (i.amount||0), 0);
    const totalPending  = invoices.filter(i => i.status !== 'paid').reduce((s,i) => s + (i.amount||0), 0);
    const totalExpense  = expenses.reduce((s,e) => s + (e.amount||0), 0);
    const grossProfit   = totalRevenue - totalExpense;
    const profitMargin  = totalRevenue > 0 ? Math.round(grossProfit / totalRevenue * 100) : 0;
    const collectionRate = (totalRevenue + totalPending) > 0 ? Math.round(totalRevenue / (totalRevenue + totalPending) * 100) : 0;
    const monthlyRevArr = allCustomers.reduce((s,c) => s + (c.monthlyFee||0), 0);

    // ── KPI Dự án / Công việc ──────────────────────────────────
    const activeProj    = allProjects.filter(p => p.status === 'active').length;
    const completedProj = allProjects.filter(p => p.status === 'completed').length;
    const overdueProj   = allProjects.filter(p => p.status !== 'completed' && p.dueDate && new Date(p.dueDate) < now).length;
    const totalTasks    = allTasks.length;
    const doneTasks     = allTasks.filter(t => t.status === 'completed').length;
    const overdueTasks  = allTasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now).length;
    const taskDoneRate  = totalTasks > 0 ? Math.round(doneTasks/totalTasks*100) : 0;

    // ── Doanh thu theo khách hàng (Top 5) ─────────────────────
    const custRevenue = allCustomers.map(c => {
      const custInv = invoices.filter(i => i.customerId === c.id && i.status === 'paid');
      return { name: c.companyName || c.name || c.id, revenue: custInv.reduce((s,i) => s+(i.amount||0), 0), fee: c.monthlyFee||0 };
    }).sort((a,b) => b.revenue - a.revenue || b.fee - a.fee).slice(0,8);

    // ── Lợi nhuận theo dự án (chuẩn PCA, per-project, cộng dồn theo kỳ báo cáo) ──
    const _allAllocs = ASMS.Store.getAll('projectCostAllocations')
      .sort((a, b) => (b.year*100+b.month) - (a.year*100+a.month));
    const _latestAlloc = _allAllocs[0] || null;
    const _ymOf = (s) => s ? (parseInt(s.slice(0,4))*12 + parseInt(s.slice(5,7))) : null;
    const _fYM = _ymOf(from), _tYM = _ymOf(to);
    const _pcaInRange = _allAllocs.filter(r => {
      const ym = (r.year||0)*12 + (r.month||0);
      return (!_fYM || ym >= _fYM) && (!_tYM || ym <= _tYM);
    });
    // Per-project P&L từ PCA (chi phí cộng dồn mọi kỳ trong khoảng; doanh thu KH chia về dự án theo tỉ lệ chi phí)
    const projRevenue = this._projectPnlFromPCA(from, to).sort((a, b) => b.revenue - a.revenue);

    // ── Phân bổ loại dịch vụ ──────────────────────────────────
    const svcCount = {};
    allTasks.forEach(t => { const s = t.serviceType||'Khác'; svcCount[s] = (svcCount[s]||0)+1; });

    const fmt = n => new Intl.NumberFormat('vi-VN').format(n);
    const pBar = (pct, color) => `<div style="background:var(--color-border);border-radius:4px;height:8px;overflow:hidden;flex:1;">
      <div style="height:100%;width:${pct}%;background:${color};border-radius:4px;"></div></div>`;

    const kpiCard = (icon, val, label, color, sub) => `
      <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;border-top:3px solid ${color};">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">
          <div style="font-size:0.75rem;color:var(--color-text-secondary);font-weight:600;text-transform:uppercase;">${label}</div>
          <span style="font-size:1.1rem;">${icon}</span>
        </div>
        <div style="font-size:1.5rem;font-weight:700;color:${color};">${val}</div>
        ${sub ? `<div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:4px;">${sub}</div>` : ''}
      </div>`;

    container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:24px;">

        <!-- ① KPI Row tài chính -->
        <div>
          <div style="font-size:0.78rem;font-weight:700;color:var(--color-text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;display:flex;align-items:center;gap:6px;">
            <span style="width:3px;height:14px;background:#06b6d4;border-radius:2px;display:inline-block;"></span> CHỈ SỐ TÀI CHÍNH
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;">
            ${kpiCard('💰', fmt(totalRevenue)+'đ', 'Doanh thu đã thu', '#22c55e', `Tỉ lệ thu: ${collectionRate}%`)}
            ${kpiCard('⏳', fmt(totalPending)+'đ', 'Còn phải thu', '#f59e0b', `${allCustomers.length} khách hàng`)}
            ${kpiCard('📊', fmt(grossProfit)+'đ', 'Lợi nhuận gộp', grossProfit>=0?'#22c55e':'#ef4444', `Biên LN: ${profitMargin}%`)}
            ${kpiCard('🏦', fmt(totalExpense)+'đ', 'Tổng chi phí', '#ef4444', `${expenses.length} khoản chi`)}
            ${kpiCard('📅', fmt(monthlyRevArr)+'đ', 'Doanh thu tháng (MRR)', '#06b6d4', `${allCustomers.filter(c=>c.monthlyFee>0).length} KH có hợp đồng`)}
            ${kpiCard('📈', (monthlyRevArr*12)>0?fmt(monthlyRevArr*12)+'đ':'—', 'Doanh thu năm (ARR)', '#8b5cf6', 'Dự kiến theo MRR hiện tại')}
          </div>
        </div>

        <!-- ② KPI Row dự án -->
        <div>
          <div style="font-size:0.78rem;font-weight:700;color:var(--color-text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;display:flex;align-items:center;gap:6px;">
            <span style="width:3px;height:14px;background:#3b82f6;border-radius:2px;display:inline-block;"></span> TÌNH TRẠNG DỰ ÁN & CÔNG VIỆC
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;">
            ${kpiCard('🚀', activeProj, 'Dự án đang chạy', '#3b82f6', `Tổng: ${allProjects.length} dự án`)}
            ${kpiCard('✅', completedProj, 'Dự án hoàn thành', '#22c55e', `${allProjects.length>0?Math.round(completedProj/allProjects.length*100):0}% hoàn tất`)}
            ${kpiCard('⚠️', overdueProj, 'Dự án trễ hạn', overdueProj>0?'#ef4444':'#94a3b8', overdueProj>0?'Cần xử lý ngay':' ')}
            ${kpiCard('📋', doneTasks+'/'+totalTasks, 'Task hoàn thành', '#22c55e', `Tỉ lệ: ${taskDoneRate}%`)}
            ${kpiCard('🔴', overdueTasks, 'Task quá hạn', overdueTasks>0?'#ef4444':'#94a3b8', overdueTasks>0?'Cần theo dõi':' ')}
            ${kpiCard('👥', allEmployees.filter(e=>e.status==='active').length, 'Nhân sự hoạt động', '#a855f7', `Tổng: ${allEmployees.length} người`)}
          </div>
        </div>

        <!-- ③ Bảng dự án & doanh thu theo KH song song -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;flex-wrap:wrap;">

          <!-- Doanh thu theo KH -->
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
            <div style="padding:14px 16px;border-bottom:1px solid var(--color-border);font-weight:700;font-size:0.85rem;display:flex;align-items:center;gap:6px;">
              🏆 Top khách hàng theo doanh thu
            </div>
            <div style="padding:12px 16px;display:flex;flex-direction:column;gap:10px;">
              ${custRevenue.length === 0 ? '<div style="text-align:center;padding:20px;color:var(--color-text-tertiary);">Chưa có dữ liệu</div>' :
                custRevenue.map((c,i) => {
                  const maxRev = custRevenue[0].revenue || custRevenue[0].fee || 1;
                  const val = c.revenue || c.fee;
                  const pct = Math.round(val/maxRev*100);
                  const colors = ['#f59e0b','#3b82f6','#22c55e','#8b5cf6','#ef4444','#06b6d4','#ec4899','#84cc16'];
                  return `<div>
                    <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px;">
                      <span style="font-weight:600;color:var(--color-text);">#${i+1} ${ASMS.Utils.escapeHtml(c.name.length>28?c.name.substring(0,28)+'…':c.name)}</span>
                      <span style="font-weight:700;color:${colors[i%colors.length]};">${fmt(c.revenue||c.fee)}đ</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      ${pBar(pct, colors[i%colors.length])}
                      <span style="font-size:0.7rem;color:var(--color-text-tertiary);min-width:30px;">${pct}%</span>
                    </div>
                  </div>`;
                }).join('')}
            </div>
          </div>

          <!-- Bảng dự án -->
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
            <div style="padding:14px 16px;border-bottom:1px solid var(--color-border);font-weight:700;font-size:0.85rem;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <span>📁 Lợi nhuận theo dự án</span>
              ${_pcaInRange.length ? `<span style="font-size:0.72rem;font-weight:400;color:var(--color-text-secondary);">Chi phí lương: cộng dồn ${_pcaInRange.length} kỳ PCA${_latestAlloc?` · mới nhất T${_latestAlloc.month}/${_latestAlloc.year}`:''}</span>` : `<span style="font-size:0.72rem;color:var(--color-text-tertiary);">Chưa có dữ liệu lương trong kỳ — chạy Tính lương &amp; Phân bổ</span>`}
            </div>
            <div style="overflow-x:auto;overflow-y:auto;max-height:340px;">
              <table style="width:100%;border-collapse:collapse;font-size:0.78rem;">
                <thead style="position:sticky;top:0;background:var(--color-bg-tertiary);">
                  <tr style="color:var(--color-text-secondary);text-transform:uppercase;font-size:0.7rem;">
                    <th style="padding:8px 12px;text-align:left;">Dự án</th>
                    <th style="padding:8px 12px;text-align:right;">Doanh thu</th>
                    <th style="padding:8px 12px;text-align:right;" title="Lương phân bổ + chi phí chung (overhead)">Chi phí</th>
                    <th style="padding:8px 12px;text-align:right;">LN ròng</th>
                    <th style="padding:8px 12px;text-align:center;">Biên LN</th>
                    <th style="padding:8px 12px;">Tiến độ</th>
                    <th style="padding:8px 12px;text-align:center;">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  ${projRevenue.map(p => {
                    const progColor   = p.progress>=80?'#22c55e':p.progress>=50?'#f59e0b':'#ef4444';
                    const noCost      = p.cost === 0;
                    const profitColor = noCost ? 'var(--color-text-secondary)'
                                      : p.profit >= 0 ? '#22c55e' : '#ef4444';
                    const marginBg    = p.revenue === 0 ? 'transparent'
                                      : p.margin >= 30 ? '#22c55e22' : p.margin >= 0 ? '#f59e0b22' : '#ef444422';
                    const marginColor = p.revenue === 0 ? 'var(--color-text-tertiary)'
                                      : p.margin >= 30 ? '#22c55e' : p.margin >= 0 ? '#f59e0b' : '#ef4444';
                    return `<tr style="border-top:1px solid var(--color-border-light);">
                      <td style="padding:8px 12px;">
                        <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:140px;" title="${ASMS.Utils.escapeHtml(p.projectName)}">${ASMS.Utils.escapeHtml(p.projectName)}</div>
                        <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${ASMS.Utils.escapeHtml(p.customerName)}</div>
                      </td>
                      <td style="padding:8px 12px;text-align:right;color:#22c55e;font-weight:600;">${p.revenue > 0 ? fmt(p.revenue)+'đ' : '—'}</td>
                      <td style="padding:8px 12px;text-align:right;color:#ef4444;" title="Lương ${fmt(p.labor)}đ${p.overhead>0?` + Chung ${fmt(p.overhead)}đ`:''}">${p.cost > 0 ? fmt(p.cost)+'đ' : '—'}</td>
                      <td style="padding:8px 12px;text-align:right;font-weight:700;color:${profitColor};">
                        ${noCost ? '—' : (p.profit >= 0 ? '+' : '') + fmt(p.profit) + 'đ'}
                      </td>
                      <td style="padding:8px 12px;text-align:center;">
                        ${p.revenue === 0 ? '<span style="color:var(--color-text-tertiary);">—</span>'
                          : `<span style="padding:2px 7px;border-radius:8px;font-size:0.68rem;font-weight:700;background:${marginBg};color:${marginColor};">${p.margin}%</span>`}
                      </td>
                      <td style="padding:8px 12px;min-width:100px;">
                        <div style="display:flex;align-items:center;gap:6px;">
                          ${pBar(p.progress, progColor)}
                          <span style="font-size:0.72rem;font-weight:700;color:${progColor};min-width:28px;">${p.progress}%</span>
                        </div>
                      </td>
                      <td style="padding:8px 12px;text-align:center;">
                        <span style="padding:2px 7px;border-radius:8px;font-size:0.68rem;font-weight:700;
                          background:${p.status==='completed'?'#22c55e22':p.isOverdue?'#ef444422':'#3b82f622'};
                          color:${p.status==='completed'?'#22c55e':p.isOverdue?'#ef4444':'#3b82f6'};">
                          ${p.status==='completed'?'Xong':p.isOverdue?'Trễ':'Đang làm'}
                        </span>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ④ Phân bổ dịch vụ -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;">
          <div style="font-weight:700;font-size:0.85rem;margin-bottom:14px;display:flex;align-items:center;gap:6px;">
            🔧 Phân bổ theo loại dịch vụ
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${Object.entries(svcCount).sort((a,b)=>b[1]-a[1]).map(([svc,cnt],i) => {
              const colors = ['#06b6d4','#3b82f6','#8b5cf6','#ec4899','#f59e0b','#22c55e','#ef4444'];
              const c = colors[i%colors.length];
              const pct = Math.round(cnt/totalTasks*100);
              return `<div style="flex:1;min-width:130px;max-width:220px;background:${c}11;border:1px solid ${c}44;border-radius:8px;padding:12px 14px;">
                <div style="font-weight:700;font-size:1.1rem;color:${c};">${cnt}</div>
                <div style="font-size:0.78rem;font-weight:600;color:var(--color-text);">${ASMS.Utils.escapeHtml(svc)}</div>
                <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${pct}% tổng task</div>
              </div>`;
            }).join('')}
          </div>
        </div>

        <!-- ⑤ Tóm tắt thu-chi -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;">
          <div style="font-weight:700;font-size:0.85rem;margin-bottom:14px;">📊 Tổng kết Thu – Chi – Lợi nhuận</div>
          <div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap;">
            <div style="flex:1;min-width:200px;">
              <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:6px;"><span>Doanh thu đã thu</span><span style="font-weight:700;color:#22c55e;">+${fmt(totalRevenue)}đ</span></div>
              <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:6px;"><span>Còn phải thu</span><span style="font-weight:700;color:#f59e0b;">+${fmt(totalPending)}đ</span></div>
              <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:6px;border-top:1px solid var(--color-border-light);padding-top:6px;"><span>Tổng chi phí</span><span style="font-weight:700;color:#ef4444;">-${fmt(totalExpense)}đ</span></div>
              <div style="display:flex;justify-content:space-between;font-size:0.9rem;font-weight:700;border-top:2px solid var(--color-border);padding-top:8px;margin-top:4px;">
                <span>Lợi nhuận gộp</span>
                <span style="color:${grossProfit>=0?'#22c55e':'#ef4444'};">${grossProfit>=0?'+':''}${fmt(grossProfit)}đ</span>
              </div>
            </div>
            <div style="min-width:180px;text-align:center;background:${grossProfit>=0?'#22c55e':'#ef4444'}11;border-radius:8px;padding:16px 20px;border:1px solid ${grossProfit>=0?'#22c55e':'#ef4444'}33;">
              <div style="font-size:0.75rem;color:var(--color-text-secondary);margin-bottom:4px;">BIÊN LỢI NHUẬN</div>
              <div style="font-size:2.5rem;font-weight:700;color:${grossProfit>=0?'#22c55e':'#ef4444'};">${profitMargin}%</div>
              <div style="font-size:0.72rem;color:var(--color-text-tertiary);">Tỉ lệ thu: ${collectionRate}%</div>
            </div>
          </div>
        </div>

        ${this._formulaBox('tong-quan')}
      </div>`;

    if (window.lucide) lucide.createIcons();
  },

  // ============================================================
  // BÁO CÁO HIỆU SUẤT NHÂN SỰ TỔNG THỂ
  // ============================================================
  _renderHRPerformanceReport(container) {
    const { from, to } = this._getDateRange();
    const now = new Date();

    const allEmployees = ASMS.Store.getAll('employees');
    const allProjects  = ASMS.Store.getAll('projects');
    // Dự án thường trực (retainer) là kho việc định kỳ tự sinh theo KH — loại khỏi ma trận cột & số đếm dự án để không thừa hiển thị
    const realProjects = allProjects.filter(p => !p.isRetainer);
    const retainerProjectIds = new Set(allProjects.filter(p => p.isRetainer).map(p => p.id));
    const allTasks     = ASMS.Store.getAll('tasks');
    const parentTasks  = allTasks.filter(t => !t.parentId);

    const filterTask = t => {
      const d = t.createdAt || '';
      return (!from || d >= from) && (!to || d <= to + 'T23:59:59');
    };
    const tasks = parentTasks.filter(filterTask);

    // ── Tính stats cho từng nhân viên ─────────────────────────
    const empStats = {};
    allEmployees.forEach(e => {
      empStats[e.id] = {
        emp: e, assigned: 0, completed: 0, inProgress: 0, review: 0,
        pending: 0, overdue: 0, estH: 0, actH: 0, onTime: 0,
        projects: new Set(), subtasksCompleted: 0,
        historyActions: 0
      };
    });

    tasks.forEach(t => {
      const s = empStats[t.assigneeId];
      if (!s) return;
      s.assigned++;
      if (t.status === 'completed') {
        s.completed++;
        // Check on-time
        if (!t.dueDate || (t.updatedAt && new Date(t.updatedAt) <= new Date(t.dueDate))) s.onTime++;
      }
      if (t.status === 'in_progress') s.inProgress++;
      if (t.status === 'review')      s.review++;
      if (t.status === 'pending')     s.pending++;
      if (t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now) s.overdue++;
      s.estH += t.estimatedHours || 0;
      s.actH += t.actualHours    || 0;
      if (t.projectId && !retainerProjectIds.has(t.projectId)) s.projects.add(t.projectId);
      // Count history actions
      s.historyActions += (t.history||[]).filter(h => h.userId === (allEmployees.find(e=>e.id===t.assigneeId)?.id)).length;
    });

    // Subtasks completed
    allTasks.filter(t => t.parentId && t.status === 'completed').forEach(t => {
      if (empStats[t.assigneeId]) empStats[t.assigneeId].subtasksCompleted++;
    });

    // ── Xếp hạng ──────────────────────────────────────────────
    const ranked = Object.values(empStats)
      .filter(s => s.assigned > 0)
      .map(s => {
        const doneRate = s.assigned > 0 ? Math.round(s.completed/s.assigned*100) : 0;
        const onTimeRate = s.completed > 0 ? Math.round(s.onTime/s.completed*100) : 0;
        const efficiencyRate = s.estH > 0 ? Math.round(s.actH/s.estH*100) : null;
        // Composite score: 40% done rate + 35% on-time rate + 25% workload
        const score = Math.round(doneRate*0.4 + onTimeRate*0.35 + Math.min(100,s.assigned/Math.max(1,tasks.length/Math.max(1,Object.keys(empStats).length))*100)*0.25);
        return { ...s, doneRate, onTimeRate, efficiencyRate, score, projectCount: s.projects.size };
      })
      .sort((a,b) => b.score - a.score);

    // ── Team overview ─────────────────────────────────────────
    const activeStaff  = allEmployees.filter(e => e.status === 'active').length;
    const avgDoneRate  = ranked.length > 0 ? Math.round(ranked.reduce((s,r)=>s+r.doneRate,0)/ranked.length) : 0;
    const avgOnTimeRate= ranked.length > 0 ? Math.round(ranked.reduce((s,r)=>s+r.onTimeRate,0)/ranked.length) : 0;
    const totalActH    = ranked.reduce((s,r)=>s+r.actH,0);
    const topPerformer = ranked[0];

    const fmt   = n => new Intl.NumberFormat('vi-VN').format(n);
    const medal = i => i===0?'🥇':i===1?'🥈':i===2?'🥉':`#${i+1}`;
    const ratingLabel = score => score>=80?{l:'Xuất sắc',c:'#22c55e'}:score>=65?{l:'Tốt',c:'#3b82f6'}:score>=50?{l:'Trung bình',c:'#f59e0b'}:{l:'Cần cải thiện',c:'#ef4444'};

    // ── Phân bổ workload ───────────────────────────────────────
    const workloadData = ranked.map(r => ({
      name: r.emp.fullName.split(' ').pop(),
      fullName: r.emp.fullName,
      assigned: r.assigned, completed: r.completed, overdue: r.overdue
    }));

    container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:24px;">

        <!-- ① Team Overview -->
        <div>
          <div style="font-size:0.78rem;font-weight:700;color:var(--color-text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;display:flex;align-items:center;gap:6px;">
            <span style="width:3px;height:14px;background:#a855f7;border-radius:2px;display:inline-block;"></span> TỔNG QUAN HIỆU SUẤT ĐỘI NGŨ
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:12px;">
            ${[
              {icon:'👥', val:activeStaff, label:'Nhân sự hoạt động', color:'#a855f7', sub:`Tổng: ${allEmployees.length} người`},
              {icon:'✅', val:avgDoneRate+'%', label:'Tỉ lệ HT trung bình', color:'#22c55e', sub:'Trên toàn bộ task'},
              {icon:'⏱', val:avgOnTimeRate+'%', label:'Đúng hạn trung bình', color:'#3b82f6', sub:'Task hoàn thành đúng hạn'},
              {icon:'🕐', val:totalActH+'h', label:'Tổng giờ làm thực tế', color:'#f59e0b', sub:`Kỳ báo cáo`},
              {icon:'🏆', val:topPerformer?.emp.fullName.split(' ').pop()||'—', label:'Top performer', color:'#f59e0b', sub:`Score: ${topPerformer?.score||0}/100`},
              {icon:'📁', val:allProjects.filter(p=>p.status==='active').length, label:'Dự án đang chạy', color:'#06b6d4', sub:'Cần theo dõi hiệu suất'},
            ].map(k=>`
              <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;border-top:3px solid ${k.color};">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;">
                  <div style="font-size:0.72rem;color:var(--color-text-secondary);font-weight:600;text-transform:uppercase;">${k.label}</div>
                  <span style="font-size:1rem;">${k.icon}</span>
                </div>
                <div style="font-size:1.35rem;font-weight:700;color:${k.color};">${k.val}</div>
                <div style="font-size:0.7rem;color:var(--color-text-tertiary);margin-top:3px;">${k.sub}</div>
              </div>`).join('')}
          </div>
        </div>

        <!-- ② Bảng xếp hạng chi tiết -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
          <div style="padding:14px 16px;border-bottom:1px solid var(--color-border);font-weight:700;font-size:0.88rem;display:flex;align-items:center;justify-content:space-between;">
            <span>🏅 Bảng xếp hạng hiệu suất nhân sự</span>
            <span style="font-size:0.72rem;color:var(--color-text-tertiary);">Score = 40% hoàn thành + 35% đúng hạn + 25% khối lượng</span>
          </div>
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.8rem;">
              <thead>
                <tr style="background:var(--color-bg-tertiary);color:var(--color-text-secondary);font-size:0.72rem;text-transform:uppercase;">
                  <th style="padding:10px 14px;text-align:center;width:40px;">#</th>
                  <th style="padding:10px 14px;text-align:left;">Nhân sự</th>
                  <th style="padding:10px 14px;text-align:center;">Task giao</th>
                  <th style="padding:10px 14px;text-align:center;">Hoàn thành</th>
                  <th style="padding:10px 14px;text-align:center;">Đang làm</th>
                  <th style="padding:10px 14px;text-align:center;color:var(--color-danger);">Trễ</th>
                  <th style="padding:10px 14px;text-align:center;">Đúng hạn</th>
                  <th style="padding:10px 14px;text-align:center;">Giờ TT/DK</th>
                  <th style="padding:10px 14px;text-align:center;">Dự án</th>
                  <th style="padding:10px 14px;text-align:center;">Task con ✓</th>
                  <th style="padding:10px 14px;min-width:130px;">Score / Xếp loại</th>
                </tr>
              </thead>
              <tbody>
                ${ranked.length === 0 ? `<tr><td colspan="11" style="padding:30px;text-align:center;color:var(--color-text-tertiary);">Không có dữ liệu trong khoảng thời gian này</td></tr>` :
                  ranked.map((r,i) => {
                    const rating = ratingLabel(r.score);
                    return `
                      <tr style="border-top:1px solid var(--color-border-light);${i===0?'background:'+rating.c+'08;':''}">
                        <td style="padding:10px 14px;text-align:center;font-size:1.1rem;">${medal(i)}</td>
                        <td style="padding:10px 14px;">
                          <div style="display:flex;align-items:center;gap:8px;">
                            ${ASMS.Utils.getAvatarHtml(r.emp.avatar||r.emp.fullName.slice(0,2), r.emp.color||'#a855f7', 'sm')}
                            <div>
                              <div style="font-weight:700;">${ASMS.Utils.escapeHtml(r.emp.fullName)}</div>
                              <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${r.emp.position||r.emp.role||''}</div>
                            </div>
                          </div>
                        </td>
                        <td style="padding:10px 14px;text-align:center;font-weight:700;">${r.assigned}</td>
                        <td style="padding:10px 14px;text-align:center;">
                          <span style="color:#22c55e;font-weight:700;">${r.completed}</span>
                          <span style="color:var(--color-text-tertiary);font-size:0.72rem;"> (${r.doneRate}%)</span>
                        </td>
                        <td style="padding:10px 14px;text-align:center;color:#f59e0b;">${r.inProgress}</td>
                        <td style="padding:10px 14px;text-align:center;color:${r.overdue>0?'#ef4444':'inherit'};font-weight:${r.overdue>0?'700':'400'};">${r.overdue||'—'}</td>
                        <td style="padding:10px 14px;text-align:center;">
                          <div style="display:flex;align-items:center;gap:5px;justify-content:center;">
                            <div style="width:40px;background:var(--color-border);border-radius:3px;height:5px;overflow:hidden;">
                              <div style="height:100%;width:${r.onTimeRate}%;background:${r.onTimeRate>=80?'#22c55e':r.onTimeRate>=60?'#f59e0b':'#ef4444'};border-radius:3px;"></div>
                            </div>
                            <span style="font-size:0.75rem;font-weight:700;">${r.onTimeRate}%</span>
                          </div>
                        </td>
                        <td style="padding:10px 14px;text-align:center;font-size:0.78rem;">
                          ${r.actH}h <span style="color:var(--color-text-tertiary);">/ ${r.estH}h</span>
                          ${r.efficiencyRate!==null?`<div style="font-size:0.68rem;color:${r.efficiencyRate>120?'#ef4444':r.efficiencyRate>100?'#f59e0b':'#22c55e'};">${r.efficiencyRate}% kế hoạch</div>`:''}
                        </td>
                        <td style="padding:10px 14px;text-align:center;font-weight:600;">${r.projectCount}</td>
                        <td style="padding:10px 14px;text-align:center;color:#8b5cf6;font-weight:600;">${r.subtasksCompleted}</td>
                        <td style="padding:10px 14px;">
                          <div style="display:flex;align-items:center;gap:8px;">
                            <div style="flex:1;background:var(--color-border);border-radius:4px;height:8px;overflow:hidden;">
                              <div style="height:100%;width:${r.score}%;background:${rating.c};border-radius:4px;"></div>
                            </div>
                            <span style="font-weight:700;color:${rating.c};min-width:24px;font-size:0.8rem;">${r.score}</span>
                          </div>
                          <span style="padding:2px 7px;border-radius:8px;background:${rating.c}22;color:${rating.c};font-size:0.68rem;font-weight:700;">${rating.l}</span>
                        </td>
                      </tr>`;
                  }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- ③ Phân bổ công việc theo nhân sự (visual) -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">

          <!-- Workload bar chart -->
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;">
            <div style="font-weight:700;font-size:0.85rem;margin-bottom:14px;">📊 Phân bổ khối lượng công việc</div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${workloadData.slice(0,8).map(w => {
                const maxA = Math.max(...workloadData.map(d=>d.assigned),1);
                const pct = Math.round(w.assigned/maxA*100);
                const donePct = w.assigned>0?Math.round(w.completed/w.assigned*100):0;
                return `<div>
                  <div style="display:flex;justify-content:space-between;font-size:0.75rem;margin-bottom:3px;">
                    <span style="font-weight:600;" title="${w.fullName}">${w.name}</span>
                    <span style="color:var(--color-text-tertiary);">${w.completed}/${w.assigned} task ${w.overdue>0?'<span style="color:#ef4444;">· '+w.overdue+' trễ</span>':''}</span>
                  </div>
                  <div style="background:var(--color-border);border-radius:4px;height:10px;overflow:hidden;position:relative;">
                    <div style="position:absolute;left:0;top:0;height:100%;width:${pct}%;background:var(--color-border-light);border-radius:4px;"></div>
                    <div style="position:absolute;left:0;top:0;height:100%;width:${Math.round(donePct*pct/100)}%;background:#22c55e;border-radius:4px;"></div>
                  </div>
                </div>`;
              }).join('')}
              <div style="display:flex;gap:12px;font-size:0.7rem;color:var(--color-text-tertiary);margin-top:4px;">
                <span style="display:flex;align-items:center;gap:3px;"><span style="width:10px;height:4px;background:#22c55e;border-radius:2px;display:inline-block;"></span>Hoàn thành</span>
                <span style="display:flex;align-items:center;gap:3px;"><span style="width:10px;height:4px;background:var(--color-border-light);border-radius:2px;display:inline-block;"></span>Chưa xong</span>
              </div>
            </div>
          </div>

          <!-- Nhân sự cần chú ý -->
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;">
            <div style="font-weight:700;font-size:0.85rem;margin-bottom:14px;">⚠️ Nhân sự cần quan tâm</div>
            ${(() => {
              const atRisk = ranked.filter(r => r.overdue > 0 || r.doneRate < 50 || r.score < 50);
              if (atRisk.length === 0) return '<div style="text-align:center;padding:30px;color:#22c55e;font-size:0.9rem;">✅ Không có nhân sự nào cần cảnh báo</div>';
              return atRisk.slice(0,5).map(r => {
                const issues = [];
                if (r.overdue > 0) issues.push(`${r.overdue} task trễ hạn`);
                if (r.doneRate < 50) issues.push(`Tỉ lệ HT thấp (${r.doneRate}%)`);
                if (r.onTimeRate < 50 && r.completed > 0) issues.push(`Hay trễ hạn (${r.onTimeRate}% đúng hạn)`);
                return `<div style="display:flex;gap:10px;padding:10px;border-radius:8px;background:var(--color-bg);border:1px solid var(--color-border-light);margin-bottom:8px;">
                  ${ASMS.Utils.getAvatarHtml(r.emp.avatar||r.emp.fullName.slice(0,2), '#ef4444', 'sm')}
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;font-size:0.8rem;">${ASMS.Utils.escapeHtml(r.emp.fullName)}</div>
                    <div style="font-size:0.72rem;color:#ef4444;">${issues.join(' · ')}</div>
                    <div style="font-size:0.7rem;color:var(--color-text-tertiary);">Score: ${r.score}/100</div>
                  </div>
                </div>`;
              }).join('');
            })()}
          </div>
        </div>

        <!-- ④ Chi tiết theo dự án của từng nhân sự -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
          <div style="padding:14px 16px;border-bottom:1px solid var(--color-border);font-weight:700;font-size:0.85rem;">
            🗂 Phân tích nhân sự theo từng dự án
          </div>
          <div style="overflow-x:auto;max-height:400px;overflow-y:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.78rem;">
              <thead style="position:sticky;top:0;background:var(--color-bg-tertiary);z-index:1;">
                <tr style="color:var(--color-text-secondary);text-transform:uppercase;font-size:0.7rem;">
                  <th style="padding:8px 12px;text-align:left;">Nhân sự</th>
                  ${realProjects.map(p=>`<th style="padding:8px 12px;text-align:center;min-width:80px;" title="${ASMS.Utils.escapeHtml(p.name)}">${ASMS.Utils.escapeHtml(p.name.substring(0,12))}${p.name.length>12?'…':''}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${ranked.map(r => `
                  <tr style="border-top:1px solid var(--color-border-light);">
                    <td style="padding:8px 12px;">
                      <div style="display:flex;align-items:center;gap:6px;">
                        ${ASMS.Utils.getAvatarHtml(r.emp.avatar||r.emp.fullName.slice(0,2), r.emp.color||'#a855f7', 'sm')}
                        <span style="font-weight:600;white-space:nowrap;">${ASMS.Utils.escapeHtml(r.emp.fullName.split(' ').slice(-2).join(' '))}</span>
                      </div>
                    </td>
                    ${realProjects.map(p => {
                      const projTasks = tasks.filter(t => t.projectId === p.id && t.assigneeId === r.emp.id);
                      const done = projTasks.filter(t=>t.status==='completed').length;
                      if (projTasks.length === 0) return `<td style="padding:8px 12px;text-align:center;color:var(--color-text-tertiary);">—</td>`;
                      const pct = Math.round(done/projTasks.length*100);
                      return `<td style="padding:8px 12px;text-align:center;">
                        <div style="font-weight:700;font-size:0.8rem;">${done}/${projTasks.length}</div>
                        <div style="width:40px;background:var(--color-border);border-radius:3px;height:4px;overflow:hidden;margin:2px auto;">
                          <div style="height:100%;width:${pct}%;background:${pct>=80?'#22c55e':pct>=50?'#f59e0b':'#ef4444'};border-radius:3px;"></div>
                        </div>
                      </td>`;
                    }).join('')}
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        ${this._formulaBox('hieu-suat-tong-the', 'hieu-suat-nv')}
      </div>`;

    if (window.lucide) lucide.createIcons();
  }
};
