/* ========================================
   ASMS - Finance Management Page
   Doanh thu, Chi phí, Tổng hợp
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Finance = (() => {
  let charts = {};
  let currentTab = 'revenue';
  let invoiceFilters = { period: 'all', customer: '', category: '' };
  let expenseFilters = { period: 'all', category: '' };
  let summaryFilters = { customer: '' };
  let invoiceSortCol = 'issueDate';
  let invoiceSortDir = 'desc';
  let expenseSortCol = 'date';
  let expenseSortDir = 'desc';

  // ─── Helpers ─────────────────────────────────────────
  const { formatCurrency, formatDate, escapeHtml, showNotification, showConfirm, createModal, exportToExcel, getStatusBadge } = ASMS.Utils;

  function getCustomerName(id) {
    const c = ASMS.Store.getById('customers', id);
    return c ? c.name : '—';
  }

  function getMonthLabel(m) {
    return 'T' + String(m + 1);
  }

  function filterByPeriod(items, dateField, period) {
    if (period === 'all') return items;
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    if (period === 'month') {
      return items.filter(i => {
        const d = new Date(i[dateField]);
        return d.getFullYear() === y && d.getMonth() === m;
      });
    }
    if (period === 'quarter') {
      const q = Math.floor(m / 3);
      return items.filter(i => {
        const d = new Date(i[dateField]);
        return d.getFullYear() === y && Math.floor(d.getMonth() / 3) === q;
      });
    }
    if (period === 'year') {
      return items.filter(i => new Date(i[dateField]).getFullYear() === y);
    }
    return items;
  }

  function calcStats() {
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');
    const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
    const totalExpense = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    return { totalRevenue, totalExpense, profit: totalRevenue - totalExpense };
  }

  // ─── RENDER ──────────────────────────────────────────
  function render() {
    const stats = calcStats();
    return `
      <div class="page-header">
        <div>
          <h1 class="page-header__title">Quản lý Tài chính</h1>
          <p class="page-header__subtitle">Theo dõi doanh thu, chi phí và lợi nhuận</p>
        </div>
      </div>

      <div class="finance-summary">
        <div class="stat-card stat-card--success">
          <div class="stat-card__icon"><i data-lucide="trending-up"></i></div>
          <div class="stat-card__value" id="fin-total-revenue">${formatCurrency(stats.totalRevenue)}</div>
          <div class="stat-card__label">Tổng doanh thu (đã thu)</div>
        </div>
        <div class="stat-card stat-card--danger">
          <div class="stat-card__icon"><i data-lucide="trending-down"></i></div>
          <div class="stat-card__value" id="fin-total-expense">${formatCurrency(stats.totalExpense)}</div>
          <div class="stat-card__label">Tổng chi phí</div>
        </div>
        <div class="stat-card ${stats.profit >= 0 ? 'stat-card--info' : 'stat-card--warning'}">
          <div class="stat-card__icon"><i data-lucide="calculator"></i></div>
          <div class="stat-card__value" id="fin-profit">${formatCurrency(stats.profit)}</div>
          <div class="stat-card__label">Lợi nhuận ròng</div>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn tab-btn--active" data-tab="revenue">
          <i data-lucide="circle-dollar-sign" style="width:15px;height:15px"></i> Doanh thu
        </button>
        <button class="tab-btn" data-tab="expense">
          <i data-lucide="receipt" style="width:15px;height:15px"></i> Chi phí
        </button>
        <button class="tab-btn" data-tab="summary">
          <i data-lucide="bar-chart-3" style="width:15px;height:15px"></i> Tổng hợp
        </button>
      </div>

      <div class="tab-content" id="tab-revenue" style="display:block;">
        ${renderRevenueTab()}
      </div>
      <div class="tab-content" id="tab-expense" style="display:none;">
        ${renderExpenseTab()}
      </div>
      <div class="tab-content" id="tab-summary" style="display:none;">
        ${renderSummaryTab()}
      </div>
    `;
  }

  // ─── REVENUE TAB ─────────────────────────────────────
  function renderRevenueTab() {
    const invoices = getFilteredInvoices();
    const customers = ASMS.Store.getAll('customers');
    const categories = [...new Set(ASMS.Store.getAll('invoices').map(i => i.category).filter(Boolean))];

    return `
      <div class="filter-bar" style="margin-bottom: var(--space-4);">
        <div class="filter-group">
          <label class="form-label">Kỳ</label>
          <select class="form-select" id="inv-filter-period">
            <option value="all" ${invoiceFilters.period === 'all' ? 'selected' : ''}>Tất cả</option>
            <option value="month" ${invoiceFilters.period === 'month' ? 'selected' : ''}>Tháng này</option>
            <option value="quarter" ${invoiceFilters.period === 'quarter' ? 'selected' : ''}>Quý này</option>
            <option value="year" ${invoiceFilters.period === 'year' ? 'selected' : ''}>Năm nay</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="form-label">Khách hàng</label>
          <select class="form-select" id="inv-filter-customer">
            <option value="">Tất cả</option>
            ${customers.map(c => `<option value="${c.id}" ${invoiceFilters.customer === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <label class="form-label">Danh mục</label>
          <select class="form-select" id="inv-filter-category">
            <option value="">Tất cả</option>
            ${categories.map(c => `<option value="${c}" ${invoiceFilters.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group" style="margin-left:auto; align-self:flex-end; display:flex; gap:var(--space-2);">
          <button class="btn btn--primary btn--sm" id="btn-add-invoice"><i data-lucide="plus" style="width:14px;height:14px"></i> Tạo hóa đơn</button>
          <button class="btn btn--secondary btn--sm" id="btn-export-invoices"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:var(--space-4);">
        <table class="data-table" id="invoice-table">
          <thead>
            <tr>
              <th class="sortable" data-col="id">Mã HĐ</th>
              <th class="sortable" data-col="customerId">Khách hàng</th>
              <th class="sortable" data-col="description">Mô tả</th>
              <th class="sortable" data-col="amount">Số tiền</th>
              <th class="sortable" data-col="issueDate">Ngày phát hành</th>
              <th class="sortable" data-col="dueDate">Hạn thanh toán</th>
              <th class="sortable" data-col="status">Trạng thái</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            ${invoices.length === 0 ? `<tr><td colspan="8" class="empty-state" style="padding:var(--space-8);"><div class="empty-state__icon"><i data-lucide="file-x"></i></div><div class="empty-state__title">Không có hóa đơn</div></td></tr>` : ''}
            ${invoices.map(inv => `
              <tr>
                <td><strong>${escapeHtml(inv.id)}</strong></td>
                <td>${escapeHtml(getCustomerName(inv.customerId))}</td>
                <td>${escapeHtml(inv.description || '')}</td>
                <td style="text-align:right;">${formatCurrency(inv.amount)}</td>
                <td>${formatDate(inv.issueDate)}</td>
                <td>${formatDate(inv.dueDate)}</td>
                <td>${getStatusBadge(inv.status)}</td>
                <td>
                  <div style="display:flex;gap:var(--space-1);">
                    <button class="btn btn--icon btn--sm" data-edit-inv="${inv.id}" data-tooltip="Sửa"><i data-lucide="pencil" style="width:14px;height:14px"></i></button>
                    <button class="btn btn--icon btn--sm btn--danger" data-del-inv="${inv.id}" data-tooltip="Xóa"><i data-lucide="trash-2" style="width:14px;height:14px"></i></button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="card">
        <h3 style="margin-bottom:var(--space-3);">Doanh thu theo tháng</h3>
        <div class="chart-container" style="height:300px;">
          <canvas id="revenue-bar-chart"></canvas>
        </div>
      </div>
    `;
  }

  function getFilteredInvoices() {
    let invoices = ASMS.Store.getAll('invoices');
    invoices = filterByPeriod(invoices, 'issueDate', invoiceFilters.period);
    if (invoiceFilters.customer) invoices = invoices.filter(i => i.customerId === invoiceFilters.customer);
    if (invoiceFilters.category) invoices = invoices.filter(i => i.category === invoiceFilters.category);
    invoices.sort((a, b) => {
      let va = a[invoiceSortCol], vb = b[invoiceSortCol];
      if (invoiceSortCol === 'amount') { va = Number(va) || 0; vb = Number(vb) || 0; }
      if (invoiceSortCol === 'customerId') { va = getCustomerName(va); vb = getCustomerName(vb); }
      if (va < vb) return invoiceSortDir === 'asc' ? -1 : 1;
      if (va > vb) return invoiceSortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return invoices;
  }

  // ─── EXPENSE TAB ─────────────────────────────────────
  function renderExpenseTab() {
    const expenses = getFilteredExpenses();
    const allCategories = [...new Set(ASMS.Store.getAll('expenses').map(e => e.category).filter(Boolean))];

    return `
      <div class="filter-bar" style="margin-bottom: var(--space-4);">
        <div class="filter-group">
          <label class="form-label">Kỳ</label>
          <select class="form-select" id="exp-filter-period">
            <option value="all" ${expenseFilters.period === 'all' ? 'selected' : ''}>Tất cả</option>
            <option value="month" ${expenseFilters.period === 'month' ? 'selected' : ''}>Tháng này</option>
            <option value="quarter" ${expenseFilters.period === 'quarter' ? 'selected' : ''}>Quý này</option>
            <option value="year" ${expenseFilters.period === 'year' ? 'selected' : ''}>Năm nay</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="form-label">Danh mục</label>
          <select class="form-select" id="exp-filter-category">
            <option value="">Tất cả</option>
            ${allCategories.map(c => `<option value="${c}" ${expenseFilters.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group" style="margin-left:auto; align-self:flex-end; display:flex; gap:var(--space-2);">
          <button class="btn btn--primary btn--sm" id="btn-add-expense"><i data-lucide="plus" style="width:14px;height:14px"></i> Tạo chi phí</button>
          <button class="btn btn--secondary btn--sm" id="btn-export-expenses"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:var(--space-4);">
        <table class="data-table" id="expense-table">
          <thead>
            <tr>
              <th class="sortable" data-col="id">Mã</th>
              <th class="sortable" data-col="description">Mô tả</th>
              <th class="sortable" data-col="amount">Số tiền</th>
              <th class="sortable" data-col="date">Ngày</th>
              <th class="sortable" data-col="category">Danh mục</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            ${expenses.length === 0 ? `<tr><td colspan="6" class="empty-state" style="padding:var(--space-8);"><div class="empty-state__icon"><i data-lucide="file-x"></i></div><div class="empty-state__title">Không có chi phí</div></td></tr>` : ''}
            ${expenses.map(exp => `
              <tr>
                <td><strong>${escapeHtml(exp.id)}</strong></td>
                <td>${escapeHtml(exp.description || '')}</td>
                <td style="text-align:right;">${formatCurrency(exp.amount)}</td>
                <td>${formatDate(exp.date)}</td>
                <td><span class="badge badge--info">${escapeHtml(exp.category || '')}</span></td>
                <td>
                  <div style="display:flex;gap:var(--space-1);">
                    <button class="btn btn--icon btn--sm" data-edit-exp="${exp.id}" data-tooltip="Sửa"><i data-lucide="pencil" style="width:14px;height:14px"></i></button>
                    <button class="btn btn--icon btn--sm btn--danger" data-del-exp="${exp.id}" data-tooltip="Xóa"><i data-lucide="trash-2" style="width:14px;height:14px"></i></button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="card">
        <h3 style="margin-bottom:var(--space-3);">Chi phí theo danh mục</h3>
        <div class="chart-container" style="height:300px; max-width:400px; margin:0 auto;">
          <canvas id="expense-doughnut-chart"></canvas>
        </div>
      </div>
    `;
  }

  function getFilteredExpenses() {
    let expenses = ASMS.Store.getAll('expenses');
    expenses = filterByPeriod(expenses, 'date', expenseFilters.period);
    if (expenseFilters.category) expenses = expenses.filter(e => e.category === expenseFilters.category);
    expenses.sort((a, b) => {
      let va = a[expenseSortCol], vb = b[expenseSortCol];
      if (expenseSortCol === 'amount') { va = Number(va) || 0; vb = Number(vb) || 0; }
      if (va < vb) return expenseSortDir === 'asc' ? -1 : 1;
      if (va > vb) return expenseSortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return expenses;
  }

  // ─── SUMMARY TAB ─────────────────────────────────────
  function renderSummaryTab() {
    const customers = ASMS.Store.getAll('customers');
    const profitData = getProfitByCustomer();

    return `
      <div class="filter-bar" style="margin-bottom: var(--space-4);">
        <div class="filter-group">
          <label class="form-label">Khách hàng</label>
          <select class="form-select" id="sum-filter-customer">
            <option value="">Tất cả</option>
            ${customers.map(c => `<option value="${c.id}" ${summaryFilters.customer === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group" style="margin-left:auto; align-self:flex-end;">
          <button class="btn btn--secondary btn--sm" id="btn-export-summary"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:var(--space-4);">
        <h3 style="margin-bottom:var(--space-3);">Doanh thu vs Chi phí vs Lợi nhuận</h3>
        <div class="chart-container" style="height:320px;">
          <canvas id="summary-line-chart"></canvas>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:var(--space-3);">Lợi nhuận theo khách hàng</h3>
        <table class="data-table" id="profit-table">
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th style="text-align:right;">Doanh thu</th>
              <th style="text-align:right;">Chi phí phân bổ</th>
              <th style="text-align:right;">Lợi nhuận</th>
              <th style="text-align:right;">Tỷ suất LN%</th>
            </tr>
          </thead>
          <tbody>
            ${profitData.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:var(--space-6);color:var(--color-text-secondary);">Không có dữ liệu</td></tr>` : ''}
            ${profitData.map(row => {
              const marginClass = row.margin >= 30 ? 'color:var(--color-success)' : row.margin >= 0 ? 'color:var(--color-warning)' : 'color:var(--color-danger)';
              return `
                <tr>
                  <td>${escapeHtml(row.customerName)}</td>
                  <td style="text-align:right;">${formatCurrency(row.revenue)}</td>
                  <td style="text-align:right;">${formatCurrency(row.allocatedCost)}</td>
                  <td style="text-align:right;font-weight:600;${row.profit >= 0 ? 'color:var(--color-success)' : 'color:var(--color-danger)'}">${formatCurrency(row.profit)}</td>
                  <td style="text-align:right;font-weight:600;${marginClass}">${row.margin.toFixed(1)}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function getProfitByCustomer() {
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');
    const customers = ASMS.Store.getAll('customers').filter(c => c.contractStatus !== 'ended');

    // Total expense to allocate proportionally
    const totalExpense = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);

    let results = customers.map(c => {
      const custRevenue = invoices.filter(i => i.customerId === c.id && i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
      const revenueShare = totalRevenue > 0 ? custRevenue / totalRevenue : 0;
      const allocatedCost = Math.round(totalExpense * revenueShare);
      const profit = custRevenue - allocatedCost;
      const margin = custRevenue > 0 ? (profit / custRevenue) * 100 : 0;
      return { customerId: c.id, customerName: c.name, revenue: custRevenue, allocatedCost, profit, margin };
    });

    if (summaryFilters.customer) {
      results = results.filter(r => r.customerId === summaryFilters.customer);
    }

    return results.sort((a, b) => b.revenue - a.revenue);
  }

  // ─── CHARTS ──────────────────────────────────────────
  function destroyCharts() {
    Object.keys(charts).forEach(key => {
      if (charts[key]) {
        charts[key].destroy();
        charts[key] = null;
      }
    });
  }

  function renderRevenueChart() {
    const canvas = document.getElementById('revenue-bar-chart');
    if (!canvas) return;
    if (charts.revenueBar) { charts.revenueBar.destroy(); charts.revenueBar = null; }

    const invoices = ASMS.Store.getAll('invoices');
    const now = new Date();
    const year = now.getFullYear();
    const monthlyData = Array(12).fill(0);
    const monthlyPaid = Array(12).fill(0);

    invoices.forEach(inv => {
      const d = new Date(inv.issueDate);
      if (d.getFullYear() === year) {
        monthlyData[d.getMonth()] += inv.amount || 0;
        if (inv.status === 'paid') {
          monthlyPaid[d.getMonth()] += inv.amount || 0;
        }
      }
    });

    const labels = Array.from({ length: 12 }, (_, i) => getMonthLabel(i));
    const style = getComputedStyle(document.documentElement);
    const successColor = style.getPropertyValue('--color-success').trim() || '#3fb950';
    const accentColor = style.getPropertyValue('--color-accent').trim() || '#58a6ff';

    charts.revenueBar = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Phát hành',
            data: monthlyData,
            backgroundColor: accentColor + '80',
            borderColor: accentColor,
            borderWidth: 1,
            borderRadius: 4
          },
          {
            label: 'Đã thu',
            data: monthlyPaid,
            backgroundColor: successColor + '80',
            borderColor: successColor,
            borderWidth: 1,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: style.getPropertyValue('--color-text-secondary').trim() || '#8b949e', usePointStyle: true, padding: 16 } },
          tooltip: {
            callbacks: {
              label: ctx => ctx.dataset.label + ': ' + formatCurrency(ctx.raw)
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: v => formatCurrency(v),
              color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681'
            },
            grid: { color: style.getPropertyValue('--color-border-light').trim() || '#21262d' }
          },
          x: {
            ticks: { color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681' },
            grid: { display: false }
          }
        }
      }
    });
  }

  function renderExpenseChart() {
    const canvas = document.getElementById('expense-doughnut-chart');
    if (!canvas) return;
    if (charts.expenseDoughnut) { charts.expenseDoughnut.destroy(); charts.expenseDoughnut = null; }

    const expenses = ASMS.Store.getAll('expenses');
    const catMap = {};
    expenses.forEach(e => {
      const cat = e.category || 'Khác';
      catMap[cat] = (catMap[cat] || 0) + (e.amount || 0);
    });

    const labels = Object.keys(catMap);
    const data = Object.values(catMap);
    const colors = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#a371f7', '#79c0ff', '#f0883e', '#56d364'];

    const style = getComputedStyle(document.documentElement);

    charts.expenseDoughnut = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors.slice(0, labels.length),
          borderWidth: 2,
          borderColor: style.getPropertyValue('--color-card-bg').trim() || '#161b22'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: style.getPropertyValue('--color-text-secondary').trim() || '#8b949e',
              padding: 12,
              usePointStyle: true
            }
          },
          tooltip: {
            callbacks: {
              label: ctx => {
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? ((ctx.raw / total) * 100).toFixed(1) : 0;
                return `${ctx.label}: ${formatCurrency(ctx.raw)} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }

  function renderSummaryChart() {
    const canvas = document.getElementById('summary-line-chart');
    if (!canvas) return;
    if (charts.summaryLine) { charts.summaryLine.destroy(); charts.summaryLine = null; }

    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');
    const now = new Date();
    const year = now.getFullYear();
    const monthlyRev = Array(12).fill(0);
    const monthlyExp = Array(12).fill(0);
    const monthlyProfit = Array(12).fill(0);

    invoices.forEach(inv => {
      const d = new Date(inv.issueDate);
      if (d.getFullYear() === year && inv.status === 'paid') {
        monthlyRev[d.getMonth()] += inv.amount || 0;
      }
    });
    expenses.forEach(e => {
      const d = new Date(e.date);
      if (d.getFullYear() === year) {
        monthlyExp[d.getMonth()] += e.amount || 0;
      }
    });
    for (let i = 0; i < 12; i++) {
      monthlyProfit[i] = monthlyRev[i] - monthlyExp[i];
    }

    const labels = Array.from({ length: 12 }, (_, i) => getMonthLabel(i));
    const style = getComputedStyle(document.documentElement);

    charts.summaryLine = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Doanh thu',
            data: monthlyRev,
            borderColor: '#3fb950',
            backgroundColor: '#3fb95020',
            fill: false,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6
          },
          {
            label: 'Chi phí',
            data: monthlyExp,
            borderColor: '#f85149',
            backgroundColor: '#f8514920',
            fill: false,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6
          },
          {
            label: 'Lợi nhuận',
            data: monthlyProfit,
            borderColor: '#58a6ff',
            backgroundColor: '#58a6ff20',
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: style.getPropertyValue('--color-text-secondary').trim() || '#8b949e', usePointStyle: true, padding: 16 } },
          tooltip: {
            callbacks: {
              label: ctx => ctx.dataset.label + ': ' + formatCurrency(ctx.raw)
            }
          }
        },
        scales: {
          y: {
            ticks: {
              callback: v => formatCurrency(v),
              color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681'
            },
            grid: { color: style.getPropertyValue('--color-border-light').trim() || '#21262d' }
          },
          x: {
            ticks: { color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681' },
            grid: { display: false }
          }
        }
      }
    });
  }

  // ─── MODALS ──────────────────────────────────────────
  function showInvoiceModal(invoiceId) {
    const isEdit = !!invoiceId;
    const invoice = isEdit ? ASMS.Store.getById('invoices', invoiceId) : {};
    const customers = ASMS.Store.getAll('customers');
    const categories = ['Dịch vụ kế toán', 'Tư vấn thuế', 'Hoàn thuế GTGT', 'BCTC', 'Khác'];
    const statuses = [
      { value: 'pending', label: 'Chờ thanh toán' },
      { value: 'paid', label: 'Đã thanh toán' },
      { value: 'overdue', label: 'Quá hạn' },
      { value: 'partial', label: 'Thanh toán 1 phần' }
    ];

    const today = new Date().toISOString().split('T')[0];

    const content = `
      <div class="form-row">
        <div class="form-group" style="flex:1;">
          <label class="form-label">Khách hàng <span style="color:var(--color-danger)">*</span></label>
          <select class="form-select" id="inv-customerId" required>
            <option value="">Chọn khách hàng</option>
            ${customers.map(c => `<option value="${c.id}" ${invoice.customerId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="flex:1;">
          <label class="form-label">Danh mục</label>
          <select class="form-select" id="inv-category">
            ${categories.map(c => `<option value="${c}" ${invoice.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Mô tả <span style="color:var(--color-danger)">*</span></label>
        <input class="form-input" id="inv-description" value="${escapeHtml(invoice.description || '')}" placeholder="Phí dịch vụ kế toán..." required>
      </div>
      <div class="form-row">
        <div class="form-group" style="flex:1;">
          <label class="form-label">Số tiền (VND) <span style="color:var(--color-danger)">*</span></label>
          <input class="form-input" id="inv-amount" type="number" min="0" value="${invoice.amount || ''}" placeholder="0" required>
        </div>
        <div class="form-group" style="flex:1;">
          <label class="form-label">Trạng thái</label>
          <select class="form-select" id="inv-status">
            ${statuses.map(s => `<option value="${s.value}" ${(invoice.status || 'pending') === s.value ? 'selected' : ''}>${s.label}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group" style="flex:1;">
          <label class="form-label">Ngày phát hành</label>
          <input class="form-input" id="inv-issueDate" type="date" value="${invoice.issueDate || today}">
        </div>
        <div class="form-group" style="flex:1;">
          <label class="form-label">Hạn thanh toán</label>
          <input class="form-input" id="inv-dueDate" type="date" value="${invoice.dueDate || ''}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group" style="flex:1;">
          <label class="form-label">Ngày thanh toán</label>
          <input class="form-input" id="inv-paidDate" type="date" value="${invoice.paidDate || ''}">
        </div>
      </div>
    `;

    const modal = createModal({
      title: isEdit ? 'Sửa hóa đơn' : 'Tạo hóa đơn mới',
      content,
      size: 'lg',
      onSave: (overlay, hide) => {
        const customerId = overlay.querySelector('#inv-customerId').value;
        const description = overlay.querySelector('#inv-description').value.trim();
        const amount = parseInt(overlay.querySelector('#inv-amount').value, 10);
        const category = overlay.querySelector('#inv-category').value;
        const status = overlay.querySelector('#inv-status').value;
        const issueDate = overlay.querySelector('#inv-issueDate').value;
        const dueDate = overlay.querySelector('#inv-dueDate').value;
        const paidDate = overlay.querySelector('#inv-paidDate').value || null;

        if (!customerId || !description || !amount) {
          showNotification('Vui lòng điền đầy đủ thông tin bắt buộc', 'warning');
          return;
        }

        const data = { customerId, description, amount, category, status, issueDate, dueDate, paidDate };

        if (isEdit) {
          ASMS.Store.update('invoices', invoiceId, data);
          ASMS.ActivityLog.log('Cập nhật hóa đơn', 'finance', `Cập nhật hóa đơn ${invoiceId}: ${description}`, invoiceId);
          showNotification('Đã cập nhật hóa đơn', 'success');
        } else {
          const newInv = ASMS.Store.add('invoices', data);
          ASMS.ActivityLog.log('Tạo hóa đơn mới', 'finance', `Tạo hóa đơn ${newInv.id}: ${description} - ${formatCurrency(amount)}`, newInv.id);
          showNotification('Đã tạo hóa đơn mới', 'success');
        }

        hide();
        refreshCurrentTab();
      }
    });
    modal.show();
  }

  function showExpenseModal(expenseId) {
    const isEdit = !!expenseId;
    const expense = isEdit ? ASMS.Store.getById('expenses', expenseId) : {};
    const categories = ['Lương', 'Văn phòng', 'Phần mềm', 'Điện nước', 'Tiếp khách', 'VPP', 'Đào tạo', 'Vận chuyển', 'Bảo hiểm', 'Khác'];
    const today = new Date().toISOString().split('T')[0];

    const content = `
      <div class="form-group">
        <label class="form-label">Mô tả <span style="color:var(--color-danger)">*</span></label>
        <input class="form-input" id="exp-description" value="${escapeHtml(expense.description || '')}" placeholder="Mô tả chi phí..." required>
      </div>
      <div class="form-row">
        <div class="form-group" style="flex:1;">
          <label class="form-label">Số tiền (VND) <span style="color:var(--color-danger)">*</span></label>
          <input class="form-input" id="exp-amount" type="number" min="0" value="${expense.amount || ''}" placeholder="0" required>
        </div>
        <div class="form-group" style="flex:1;">
          <label class="form-label">Danh mục</label>
          <select class="form-select" id="exp-category">
            ${categories.map(c => `<option value="${c}" ${expense.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Ngày</label>
        <input class="form-input" id="exp-date" type="date" value="${expense.date || today}">
      </div>
    `;

    const modal = createModal({
      title: isEdit ? 'Sửa chi phí' : 'Tạo chi phí mới',
      content,
      onSave: (overlay, hide) => {
        const description = overlay.querySelector('#exp-description').value.trim();
        const amount = parseInt(overlay.querySelector('#exp-amount').value, 10);
        const category = overlay.querySelector('#exp-category').value;
        const date = overlay.querySelector('#exp-date').value;

        if (!description || !amount) {
          showNotification('Vui lòng điền đầy đủ thông tin bắt buộc', 'warning');
          return;
        }

        const data = { description, amount, category, date };

        if (isEdit) {
          ASMS.Store.update('expenses', expenseId, data);
          ASMS.ActivityLog.log('Cập nhật chi phí', 'finance', `Cập nhật chi phí ${expenseId}: ${description}`, expenseId);
          showNotification('Đã cập nhật chi phí', 'success');
        } else {
          const newExp = ASMS.Store.add('expenses', data);
          ASMS.ActivityLog.log('Tạo chi phí mới', 'finance', `Tạo chi phí ${newExp.id}: ${description} - ${formatCurrency(amount)}`, newExp.id);
          showNotification('Đã tạo chi phí mới', 'success');
        }

        hide();
        refreshCurrentTab();
      }
    });
    modal.show();
  }

  // ─── REFRESH ─────────────────────────────────────────
  function refreshCurrentTab() {
    // Update stat cards
    const stats = calcStats();
    const el1 = document.getElementById('fin-total-revenue');
    const el2 = document.getElementById('fin-total-expense');
    const el3 = document.getElementById('fin-profit');
    if (el1) el1.textContent = formatCurrency(stats.totalRevenue);
    if (el2) el2.textContent = formatCurrency(stats.totalExpense);
    if (el3) el3.textContent = formatCurrency(stats.profit);

    if (currentTab === 'revenue') {
      document.getElementById('tab-revenue').innerHTML = renderRevenueTab();
      bindRevenueEvents();
      renderRevenueChart();
    } else if (currentTab === 'expense') {
      document.getElementById('tab-expense').innerHTML = renderExpenseTab();
      bindExpenseEvents();
      renderExpenseChart();
    } else if (currentTab === 'summary') {
      document.getElementById('tab-summary').innerHTML = renderSummaryTab();
      bindSummaryEvents();
      renderSummaryChart();
    }
    if (window.lucide) lucide.createIcons();
  }

  // ─── EVENT BINDING ──────────────────────────────────
  function bindRevenueEvents() {
    // Filters
    document.getElementById('inv-filter-period')?.addEventListener('change', e => { invoiceFilters.period = e.target.value; refreshCurrentTab(); });
    document.getElementById('inv-filter-customer')?.addEventListener('change', e => { invoiceFilters.customer = e.target.value; refreshCurrentTab(); });
    document.getElementById('inv-filter-category')?.addEventListener('change', e => { invoiceFilters.category = e.target.value; refreshCurrentTab(); });

    // Add invoice
    document.getElementById('btn-add-invoice')?.addEventListener('click', () => showInvoiceModal(null));

    // Export
    document.getElementById('btn-export-invoices')?.addEventListener('click', () => {
      const data = getFilteredInvoices();
      exportToExcel(data, [
        { label: 'Mã HĐ', key: 'id' },
        { label: 'Khách hàng', value: i => getCustomerName(i.customerId) },
        { label: 'Mô tả', key: 'description' },
        { label: 'Số tiền', key: 'amount' },
        { label: 'Ngày phát hành', value: i => formatDate(i.issueDate) },
        { label: 'Hạn thanh toán', value: i => formatDate(i.dueDate) },
        { label: 'Trạng thái', key: 'status' }
      ], 'HoaDon_DoanhThu');
    });

    // Table actions
    document.querySelectorAll('[data-edit-inv]').forEach(btn => {
      btn.addEventListener('click', () => showInvoiceModal(btn.dataset.editInv));
    });
    document.querySelectorAll('[data-del-inv]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ok = await showConfirm('Bạn có chắc muốn xóa hóa đơn này?');
        if (ok) {
          ASMS.ActivityLog.log('Xóa hóa đơn', 'finance', `Xóa hóa đơn ${btn.dataset.delInv}`, btn.dataset.delInv);
          ASMS.Store.remove('invoices', btn.dataset.delInv);
          showNotification('Đã xóa hóa đơn', 'success');
          refreshCurrentTab();
        }
      });
    });

    // Sort
    document.querySelectorAll('#invoice-table .sortable').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (invoiceSortCol === col) {
          invoiceSortDir = invoiceSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          invoiceSortCol = col;
          invoiceSortDir = 'asc';
        }
        refreshCurrentTab();
      });
    });
  }

  function bindExpenseEvents() {
    document.getElementById('exp-filter-period')?.addEventListener('change', e => { expenseFilters.period = e.target.value; refreshCurrentTab(); });
    document.getElementById('exp-filter-category')?.addEventListener('change', e => { expenseFilters.category = e.target.value; refreshCurrentTab(); });

    document.getElementById('btn-add-expense')?.addEventListener('click', () => showExpenseModal(null));

    document.getElementById('btn-export-expenses')?.addEventListener('click', () => {
      const data = getFilteredExpenses();
      exportToExcel(data, [
        { label: 'Mã', key: 'id' },
        { label: 'Mô tả', key: 'description' },
        { label: 'Số tiền', key: 'amount' },
        { label: 'Ngày', value: e => formatDate(e.date) },
        { label: 'Danh mục', key: 'category' }
      ], 'ChiPhi');
    });

    document.querySelectorAll('[data-edit-exp]').forEach(btn => {
      btn.addEventListener('click', () => showExpenseModal(btn.dataset.editExp));
    });
    document.querySelectorAll('[data-del-exp]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ok = await showConfirm('Bạn có chắc muốn xóa chi phí này?');
        if (ok) {
          ASMS.ActivityLog.log('Xóa chi phí', 'finance', `Xóa chi phí ${btn.dataset.delExp}`, btn.dataset.delExp);
          ASMS.Store.remove('expenses', btn.dataset.delExp);
          showNotification('Đã xóa chi phí', 'success');
          refreshCurrentTab();
        }
      });
    });

    document.querySelectorAll('#expense-table .sortable').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (expenseSortCol === col) {
          expenseSortDir = expenseSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          expenseSortCol = col;
          expenseSortDir = 'asc';
        }
        refreshCurrentTab();
      });
    });
  }

  function bindSummaryEvents() {
    document.getElementById('sum-filter-customer')?.addEventListener('change', e => { summaryFilters.customer = e.target.value; refreshCurrentTab(); });

    document.getElementById('btn-export-summary')?.addEventListener('click', () => {
      const data = getProfitByCustomer();
      exportToExcel(data, [
        { label: 'Khách hàng', key: 'customerName' },
        { label: 'Doanh thu', key: 'revenue' },
        { label: 'Chi phí phân bổ', key: 'allocatedCost' },
        { label: 'Lợi nhuận', key: 'profit' },
        { label: 'Tỷ suất LN%', value: r => r.margin.toFixed(1) + '%' }
      ], 'TongHop_LoiNhuan');
    });
  }

  // ─── INIT ────────────────────────────────────────────
  function init() {
    if (window.lucide) lucide.createIcons();

    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        currentTab = tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('tab-btn--active'));
        btn.classList.add('tab-btn--active');
        document.querySelectorAll('.tab-content').forEach(tc => tc.style.display = 'none');
        const targetContent = document.getElementById('tab-' + tab);
        if (targetContent) targetContent.style.display = 'block';

        // Render chart for the active tab
        if (tab === 'revenue') {
          bindRevenueEvents();
          renderRevenueChart();
        } else if (tab === 'expense') {
          bindExpenseEvents();
          renderExpenseChart();
        } else if (tab === 'summary') {
          bindSummaryEvents();
          renderSummaryChart();
        }

        if (window.lucide) lucide.createIcons();
      });
    });

    // Init first tab
    bindRevenueEvents();
    renderRevenueChart();
  }

  // ─── DESTROY ─────────────────────────────────────────
  function destroy() {
    destroyCharts();
    currentTab = 'revenue';
    invoiceFilters = { period: 'all', customer: '', category: '' };
    expenseFilters = { period: 'all', category: '' };
    summaryFilters = { customer: '' };
    invoiceSortCol = 'issueDate';
    invoiceSortDir = 'desc';
    expenseSortCol = 'date';
    expenseSortDir = 'desc';
  }

  return { render, init, destroy };
})();
