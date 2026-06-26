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
  let planFilters = { year: new Date().getFullYear() };
  let invoiceSortCol = 'issueDate';
  let invoiceSortDir = 'desc';
  let expenseSortCol = 'date';
  let expenseSortDir = 'desc';

  // ─── Helpers ─────────────────────────────────────────
  const { formatCurrency, formatDate, escapeHtml, showNotification, showConfirm, createModal, exportToExcel, getStatusBadge } = ASMS.Utils;

  function getCustomerName(id) {
    const c = ASMS.Store.getById('customers', id);
    return c ? (c.companyName || c.name) : '—';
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
          <i data-lucide="bar-chart-3" style="width:15px;height:15px"></i> Tổng hợp (KQKD)
        </button>
        <button class="tab-btn" data-tab="position">
          <i data-lucide="scale" style="width:15px;height:15px"></i> Tình hình TC
        </button>
        <button class="tab-btn" data-tab="plan">
          <i data-lucide="target" style="width:15px;height:15px"></i> Doanh thu kế hoạch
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
      <div class="tab-content" id="tab-position" style="display:none;">
        ${renderPositionTab()}
      </div>
      <div class="tab-content" id="tab-plan" style="display:none;">
        ${renderPlanTab()}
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
            ${customers.map(c => `<option value="${c.id}" ${invoiceFilters.customer === c.id ? 'selected' : ''}>${escapeHtml(c.companyName||c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <label class="form-label">Danh mục</label>
          <select class="form-select" id="inv-filter-category">
            <option value="">Tất cả</option>
            ${categories.map(c => `<option value="${c}" ${invoiceFilters.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group" style="margin-left:auto; align-self:flex-end; display:flex; gap:var(--space-2); flex-wrap:wrap;">
          ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--primary btn--sm" id="btn-add-invoice"><i data-lucide="plus" style="width:14px;height:14px"></i> Tạo hóa đơn</button>` : ''}
          <button class="btn btn--secondary btn--sm" id="btn-inv-template" style="border-color:var(--color-success);color:var(--color-success);" title="Tải file Excel mẫu"><i data-lucide="file-down" style="width:14px;height:14px"></i> Tải mẫu</button>
          ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--secondary btn--sm" id="btn-inv-import" title="Nhập hóa đơn hàng loạt từ Excel"><i data-lucide="upload" style="width:14px;height:14px"></i> Nhập Excel</button>
          <input type="file" id="inv-import-file" accept=".xlsx,.xls" style="display:none">` : ''}
          <button class="btn btn--secondary btn--sm" id="btn-export-invoices"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:var(--space-4);">
        <h3 style="margin-bottom:var(--space-3);">Doanh thu theo tháng</h3>
        <div class="chart-container" style="height:300px;">
          <canvas id="revenue-bar-chart"></canvas>
        </div>
      </div>

      ${renderRevenueStructureCard()}

      ${renderServiceRevenueBreakdownCard()}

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
                    ${ASMS.Auth.canEdit('finance') ? `
                    ${inv.status !== 'paid' ? `<button class="btn btn--icon btn--sm" data-pay-inv="${inv.id}" data-tooltip="Thu tiền" style="color:var(--color-success);"><i data-lucide="hand-coins" style="width:14px;height:14px"></i></button>` : ''}
                    <button class="btn btn--icon btn--sm" data-edit-inv="${inv.id}" data-tooltip="Sửa"><i data-lucide="pencil" style="width:14px;height:14px"></i></button>
                    <button class="btn btn--icon btn--sm btn--danger" data-del-inv="${inv.id}" data-tooltip="Xóa"><i data-lucide="trash-2" style="width:14px;height:14px"></i></button>` : '<span style="color:var(--color-text-tertiary);font-size:0.75rem;">—</span>'}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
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
        <div class="filter-group" style="margin-left:auto; align-self:flex-end; display:flex; gap:var(--space-2); flex-wrap:wrap;">
          ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--primary btn--sm" id="btn-add-expense"><i data-lucide="plus" style="width:14px;height:14px"></i> Tạo chi phí</button>` : ''}
          <button class="btn btn--secondary btn--sm" id="btn-exp-template" style="border-color:var(--color-success);color:var(--color-success);" title="Tải file Excel mẫu"><i data-lucide="file-down" style="width:14px;height:14px"></i> Tải mẫu</button>
          ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--secondary btn--sm" id="btn-exp-import" title="Nhập chi phí hàng loạt từ Excel"><i data-lucide="upload" style="width:14px;height:14px"></i> Nhập Excel</button>
          <input type="file" id="exp-import-file" accept=".xlsx,.xls" style="display:none">` : ''}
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
                    ${ASMS.Auth.canEdit('finance') ? `
                    <button class="btn btn--icon btn--sm" data-edit-exp="${exp.id}" data-tooltip="Sửa"><i data-lucide="pencil" style="width:14px;height:14px"></i></button>
                    <button class="btn btn--icon btn--sm btn--danger" data-del-exp="${exp.id}" data-tooltip="Xóa"><i data-lucide="trash-2" style="width:14px;height:14px"></i></button>` : '<span style="color:var(--color-text-tertiary);font-size:0.75rem;">—</span>'}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      ${renderExpenseStructureCard()}

      <div class="card" style="margin-bottom:var(--space-4);">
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
            ${customers.map(c => `<option value="${c.id}" ${summaryFilters.customer === c.id ? 'selected' : ''}>${escapeHtml(c.companyName||c.name)}</option>`).join('')}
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
        ${renderSummaryMonthlyTable()}
      </div>

      ${renderPnLCard()}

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
      return { customerId: c.id, customerName: c.companyName || c.name, revenue: custRevenue, allocatedCost, profit, margin };
    });

    if (summaryFilters.customer) {
      results = results.filter(r => r.customerId === summaryFilters.customer);
    }

    return results.sort((a, b) => b.revenue - a.revenue);
  }

  // ─── AGGREGATIONS cho báo cáo mở rộng ────────────────
  function getYear() { return new Date().getFullYear(); }
  function currentMonthIdx() { return new Date().getMonth(); }

  function revenueComposition(by) {
    const invoices = ASMS.Store.getAll('invoices');
    const map = {};
    invoices.forEach(i => {
      const key = by === 'customer' ? (i.customerId || '—') : (i.category || 'Khác');
      const label = by === 'customer' ? getCustomerName(i.customerId) : (i.category || 'Khác');
      if (!map[key]) map[key] = { key, label, amount: 0, count: 0 };
      map[key].amount += i.amount || 0;
      map[key].count++;
    });
    const total = Object.values(map).reduce((s, x) => s + x.amount, 0);
    const rows = Object.values(map).map(x => ({ ...x, pct: total > 0 ? x.amount / total * 100 : 0 })).sort((a, b) => b.amount - a.amount);
    return { rows, total };
  }

  function expenseComposition() {
    const expenses = ASMS.Store.getAll('expenses');
    const map = {};
    expenses.forEach(e => {
      const c = e.category || 'Khác';
      if (!map[c]) map[c] = { category: c, amount: 0, count: 0 };
      map[c].amount += e.amount || 0;
      map[c].count++;
    });
    const total = Object.values(map).reduce((s, x) => s + x.amount, 0);
    const rows = Object.values(map).map(x => ({ ...x, pct: total > 0 ? x.amount / total * 100 : 0 })).sort((a, b) => b.amount - a.amount);
    return { rows, total };
  }

  function monthlyPnL() {
    const year = getYear();
    const upTo = currentMonthIdx();
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');
    const months = []; for (let m = 0; m <= upTo; m++) months.push(m);
    const rev = Array(12).fill(0);
    invoices.forEach(i => { const d = new Date(i.issueDate); if (d.getFullYear() === year) rev[d.getMonth()] += i.amount || 0; });
    const cats = [...new Set(expenses.map(e => e.category || 'Khác'))];
    const expCat = {}; cats.forEach(c => expCat[c] = Array(12).fill(0));
    const expTotal = Array(12).fill(0);
    expenses.forEach(e => { const d = new Date(e.date); if (d.getFullYear() === year) { const c = e.category || 'Khác'; expCat[c][d.getMonth()] += e.amount || 0; expTotal[d.getMonth()] += e.amount || 0; } });
    const profit = rev.map((r, m) => r - expTotal[m]);
    return { year, months, rev, cats, expCat, expTotal, profit };
  }

  function financialPosition() {
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');
    const issued = invoices.reduce((s, i) => s + (i.amount || 0), 0);
    const collected = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
    const receivable = issued - collected;
    const totalExpense = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const profitAccrual = issued - totalExpense;
    const cash = Math.max(0, collected - totalExpense);
    const totalAssets = cash + receivable;
    const liabilities = 0;
    const equity = totalAssets - liabilities;
    const collectionRate = issued > 0 ? collected / issued * 100 : 0;
    const byCust = {};
    invoices.filter(i => i.status !== 'paid').forEach(i => {
      const k = i.customerId || '—';
      if (!byCust[k]) byCust[k] = { customerId: k, name: getCustomerName(i.customerId), amount: 0 };
      byCust[k].amount += i.amount || 0;
    });
    const receivablesByCustomer = Object.values(byCust).sort((a, b) => b.amount - a.amount);
    return { issued, collected, receivable, totalExpense, profitAccrual, cash, totalAssets, liabilities, equity, collectionRate, receivablesByCustomer };
  }

  function summaryMonthlySeries() {
    const year = getYear();
    const invoices = ASMS.Store.getAll('invoices');
    const expenses = ASMS.Store.getAll('expenses');
    const rev = Array(12).fill(0), exp = Array(12).fill(0);
    invoices.forEach(i => { const d = new Date(i.issueDate); if (d.getFullYear() === year && i.status === 'paid') rev[d.getMonth()] += i.amount || 0; });
    expenses.forEach(e => { const d = new Date(e.date); if (d.getFullYear() === year) exp[d.getMonth()] += e.amount || 0; });
    const profit = rev.map((r, m) => r - exp[m]);
    return { year, rev, exp, profit };
  }

  // ─── RENDER báo cáo mở rộng ──────────────────────────
  function renderRevenueStructureCard() {
    const byCat = revenueComposition('category');
    const byCust = revenueComposition('customer');
    const tbl = (title, comp, firstCol) => `
      <div style="flex:1;min-width:280px;">
        <h4 style="margin:0 0 8px;font-size:0.9rem;">${title}</h4>
        <table class="data-table" style="font-size:0.82rem;">
          <thead><tr><th>${firstCol}</th><th style="text-align:right;">Doanh thu</th><th style="text-align:right;">%</th></tr></thead>
          <tbody>${comp.rows.map(r => `<tr><td>${escapeHtml(r.label)}</td><td style="text-align:right;">${formatCurrency(r.amount)}</td><td style="text-align:right;"><span style="background:var(--color-accent-bg);color:var(--color-accent);padding:2px 6px;border-radius:8px;font-weight:600;">${r.pct.toFixed(1)}%</span></td></tr>`).join('')}</tbody>
          <tfoot><tr style="font-weight:700;"><td>Tổng</td><td style="text-align:right;">${formatCurrency(comp.total)}</td><td style="text-align:right;">100%</td></tr></tfoot>
        </table>
      </div>`;
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-3);flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;">Cơ cấu doanh thu</h3>
          <button class="btn btn--secondary btn--sm" id="btn-export-rev-structure"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
        <div style="display:flex;gap:20px;flex-wrap:wrap;">
          ${tbl('Theo loại dịch vụ', byCat, 'Loại dịch vụ')}
          ${tbl('Theo khách hàng', byCust, 'Khách hàng')}
        </div>
        <p style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:8px;">Tính trên doanh thu phát hành (tất cả hóa đơn).</p>
      </div>`;
  }

  // Bóc tách doanh thu ĐÃ THU theo dịch vụ × loại phí (định kỳ / phát sinh)
  function serviceRevenueBreakdown() {
    const invoices = ASMS.Store.getAll('invoices').filter(i => i.status === 'paid');
    const map = {};
    let totRec = 0, totOne = 0, totOther = 0;
    invoices.forEach(i => {
      const amt = i.amount || 0;
      const name = (i.serviceName && i.serviceName.trim()) ? i.serviceName.trim() : '(Không gắn dịch vụ)';
      if (!map[name]) map[name] = { name, recurring: 0, onetime: 0, other: 0, total: 0, count: 0 };
      const bucket = i.billingType === 'monthly' ? 'recurring' : i.billingType === 'one-time' ? 'onetime' : 'other';
      map[name][bucket] += amt;
      map[name].total += amt;
      map[name].count++;
      if (bucket === 'recurring') totRec += amt; else if (bucket === 'onetime') totOne += amt; else totOther += amt;
    });
    const rows = Object.values(map).sort((a, b) => b.total - a.total);
    return { rows, totRec, totOne, totOther, total: totRec + totOne + totOther };
  }

  function renderServiceRevenueBreakdownCard() {
    const d = serviceRevenueBreakdown();
    if (!d.rows.length) {
      return `
        <div class="card" style="margin-bottom:var(--space-4);">
          <h3 style="margin:0 0 8px;">Doanh thu theo dịch vụ &amp; loại phí</h3>
          <p style="font-size:0.82rem;color:var(--color-text-tertiary);">Chưa có hóa đơn đã thanh toán nào để bóc tách. Hãy lập hóa đơn từ dịch vụ KH và thu tiền.</p>
        </div>`;
    }
    const hasOther = d.totOther > 0;
    const money = v => formatCurrency(v);
    const stat = (label, val, color) => `
      <div style="flex:1;min-width:180px;background:var(--color-bg-tertiary);border-radius:var(--radius-md);padding:12px 14px;">
        <div style="font-size:0.74rem;color:var(--color-text-secondary);text-transform:uppercase;font-weight:700;">${label}</div>
        <div style="font-size:1.2rem;font-weight:800;color:${color};margin-top:2px;">${money(val)}</div>
      </div>`;
    return `
      <div class="card" style="margin-bottom:var(--space-4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-3);flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;">Doanh thu theo dịch vụ &amp; loại phí</h3>
          <button class="btn btn--secondary btn--sm" id="btn-export-svc-rev"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:var(--space-3);">
          ${stat('📅 Định kỳ (đã thu)', d.totRec, 'var(--color-success)')}
          ${stat('⚡ Phát sinh (đã thu)', d.totOne, 'var(--color-accent)')}
          ${hasOther ? stat('❓ Chưa phân loại', d.totOther, 'var(--color-text-secondary)') : ''}
        </div>
        <table class="data-table" style="font-size:0.84rem;">
          <thead><tr>
            <th>Dịch vụ</th>
            <th style="text-align:right;">📅 Định kỳ</th>
            <th style="text-align:right;">⚡ Phát sinh</th>
            ${hasOther ? '<th style="text-align:right;">Chưa PL</th>' : ''}
            <th style="text-align:right;">Tổng</th>
            <th style="text-align:right;">Số HĐ</th>
          </tr></thead>
          <tbody>
            ${d.rows.map(r => `<tr>
              <td>${escapeHtml(r.name)}</td>
              <td style="text-align:right;">${r.recurring ? money(r.recurring) : '—'}</td>
              <td style="text-align:right;">${r.onetime ? money(r.onetime) : '—'}</td>
              ${hasOther ? `<td style="text-align:right;">${r.other ? money(r.other) : '—'}</td>` : ''}
              <td style="text-align:right;font-weight:600;">${money(r.total)}</td>
              <td style="text-align:right;">${r.count}</td>
            </tr>`).join('')}
          </tbody>
          <tfoot><tr style="font-weight:700;">
            <td>Tổng cộng</td>
            <td style="text-align:right;">${money(d.totRec)}</td>
            <td style="text-align:right;">${money(d.totOne)}</td>
            ${hasOther ? `<td style="text-align:right;">${money(d.totOther)}</td>` : ''}
            <td style="text-align:right;">${money(d.total)}</td>
            <td style="text-align:right;">${d.rows.reduce((s, r) => s + r.count, 0)}</td>
          </tr></tfoot>
        </table>
        <p style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:8px;">Tính trên hóa đơn <b>đã thanh toán</b> (thực thu). Định kỳ = phí hàng tháng · Phát sinh = phí 1 lần · Chưa PL = hóa đơn nhập tay không gắn loại phí.</p>
      </div>`;
  }

  function renderExpenseStructureCard() {
    const comp = expenseComposition();
    return `
      <div class="card" style="margin-bottom:var(--space-4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-3);flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;">Cơ cấu chi phí (bảng kê)</h3>
          <button class="btn btn--secondary btn--sm" id="btn-export-exp-structure"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
        <table class="data-table" style="font-size:0.85rem;">
          <thead><tr><th>Danh mục</th><th style="text-align:right;">Số khoản</th><th style="text-align:right;">Số tiền</th><th style="text-align:right;">Tỷ trọng %</th></tr></thead>
          <tbody>${comp.rows.map(r => `<tr><td>${escapeHtml(r.category)}</td><td style="text-align:right;">${r.count}</td><td style="text-align:right;">${formatCurrency(r.amount)}</td><td style="text-align:right;"><span style="background:var(--color-accent-bg);color:var(--color-accent);padding:2px 6px;border-radius:8px;font-weight:600;">${r.pct.toFixed(1)}%</span></td></tr>`).join('')}</tbody>
          <tfoot><tr style="font-weight:700;"><td>Tổng cộng</td><td style="text-align:right;">${comp.rows.reduce((s, r) => s + r.count, 0)}</td><td style="text-align:right;">${formatCurrency(comp.total)}</td><td style="text-align:right;">100%</td></tr></tfoot>
        </table>
      </div>`;
  }

  function renderPnLCard() {
    const d = monthlyPnL();
    const cum = arr => d.months.reduce((s, m) => s + arr[m], 0);
    const revCum = cum(d.rev);
    const monthCols = d.months.map(m => `<th style="text-align:right;white-space:nowrap;">T${m + 1}</th>`).join('');
    const cellRow = arr => d.months.map(m => `<td style="text-align:right;white-space:nowrap;">${formatCurrency(arr[m])}</td>`).join('');
    const pct = v => revCum > 0 ? (v / revCum * 100).toFixed(1) + '%' : '—';
    const expRows = d.cats.map(c => { const cu = cum(d.expCat[c]); return `<tr><td style="padding-left:24px;color:var(--color-text-secondary);">${escapeHtml(c)}</td>${cellRow(d.expCat[c])}<td style="text-align:right;">${formatCurrency(cu)}</td><td style="text-align:right;color:var(--color-text-secondary);">${pct(cu)}</td></tr>`; }).join('');
    const expTotalCum = cum(d.expTotal);
    const profitCum = cum(d.profit);
    return `
      <div class="card" style="margin-bottom:var(--space-4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-3);flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;">Báo cáo Kết quả Kinh doanh ${d.year} — theo tháng &amp; lũy kế</h3>
          <button class="btn btn--secondary btn--sm" id="btn-export-pnl"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
        <div style="overflow-x:auto;">
          <table class="data-table" style="font-size:0.82rem;">
            <thead><tr><th style="text-align:left;min-width:150px;">Chỉ tiêu</th>${monthCols}<th style="text-align:right;">Lũy kế</th><th style="text-align:right;">%</th></tr></thead>
            <tbody>
              <tr style="font-weight:700;background:var(--color-bg-tertiary);"><td>Doanh thu</td>${cellRow(d.rev)}<td style="text-align:right;">${formatCurrency(revCum)}</td><td style="text-align:right;">100%</td></tr>
              ${expRows}
              <tr style="font-weight:600;border-top:1px solid var(--color-border);"><td>Tổng chi phí</td>${cellRow(d.expTotal)}<td style="text-align:right;">${formatCurrency(expTotalCum)}</td><td style="text-align:right;">${pct(expTotalCum)}</td></tr>
              <tr style="font-weight:700;border-top:2px solid var(--color-border);"><td>Lợi nhuận</td>${d.months.map(m => `<td style="text-align:right;${d.profit[m] >= 0 ? 'color:var(--color-success)' : 'color:var(--color-danger)'}">${formatCurrency(d.profit[m])}</td>`).join('')}<td style="text-align:right;${profitCum >= 0 ? 'color:var(--color-success)' : 'color:var(--color-danger)'}">${formatCurrency(profitCum)}</td><td style="text-align:right;">${pct(profitCum)}</td></tr>
            </tbody>
          </table>
        </div>
        <p style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:8px;">Doanh thu ghi nhận theo ngày phát hành hóa đơn (cơ sở dồn tích). Cột % = tỷ trọng trên doanh thu lũy kế.</p>
      </div>`;
  }

  function renderSummaryMonthlyTable() {
    const s = summaryMonthlySeries();
    const cols = Array.from({ length: 12 }, (_, i) => `<th style="text-align:right;white-space:nowrap;">T${i + 1}</th>`).join('');
    const sum = a => a.reduce((x, y) => x + y, 0);
    const cells = (arr, colorize) => arr.map(v => `<td style="text-align:right;white-space:nowrap;${colorize ? (v >= 0 ? 'color:var(--color-success)' : 'color:var(--color-danger)') : ''}">${formatCurrency(v)}</td>`).join('');
    return `
      <div style="overflow-x:auto;margin-top:18px;">
        <table class="data-table" style="font-size:0.8rem;">
          <thead><tr><th style="text-align:left;min-width:140px;">Chỉ tiêu</th>${cols}<th style="text-align:right;">Cả năm</th></tr></thead>
          <tbody>
            <tr style="font-weight:600;"><td>Doanh thu (đã thu)</td>${cells(s.rev)}<td style="text-align:right;font-weight:700;">${formatCurrency(sum(s.rev))}</td></tr>
            <tr><td>Chi phí</td>${cells(s.exp)}<td style="text-align:right;font-weight:700;">${formatCurrency(sum(s.exp))}</td></tr>
            <tr style="font-weight:700;border-top:1px solid var(--color-border);"><td>Lợi nhuận</td>${cells(s.profit, true)}<td style="text-align:right;${sum(s.profit) >= 0 ? 'color:var(--color-success)' : 'color:var(--color-danger)'}">${formatCurrency(sum(s.profit))}</td></tr>
          </tbody>
        </table>
      </div>
      <p style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:6px;">Doanh thu theo số tiền đã thu — khớp với biểu đồ phía trên. (Bảng KQKD bên dưới dùng doanh thu phát hành.)</p>`;
  }

  function renderPositionTab() {
    const p = financialPosition();
    const card = (cls, icon, val, label) => `<div class="stat-card ${cls}"><div class="stat-card__icon"><i data-lucide="${icon}"></i></div><div class="stat-card__value">${val}</div><div class="stat-card__label">${label}</div></div>`;
    const recRows = p.receivablesByCustomer.map(r => `<tr><td>${escapeHtml(r.name)}</td><td style="text-align:right;">${formatCurrency(r.amount)}</td><td style="text-align:right;color:var(--color-text-secondary);">${p.receivable > 0 ? (r.amount / p.receivable * 100).toFixed(1) : '0'}%</td></tr>`).join('');
    return `
      <div class="finance-summary" style="margin-bottom:var(--space-4);">
        ${card('stat-card--info', 'file-text', formatCurrency(p.issued), 'Doanh thu phát hành')}
        ${card('stat-card--success', 'banknote', formatCurrency(p.collected), 'Đã thu')}
        ${card('stat-card--warning', 'clock', formatCurrency(p.receivable), 'Phải thu (chưa thu)')}
        ${card('stat-card--info', 'percent', p.collectionRate.toFixed(1) + '%', 'Tỷ lệ thu hồi')}
      </div>
      <div class="card" style="margin-bottom:var(--space-4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-3);flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;">Báo cáo Tình hình Tài chính (rút gọn)</h3>
          <button class="btn btn--secondary btn--sm" id="btn-export-position"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
          <table class="data-table"><thead><tr><th>TÀI SẢN</th><th style="text-align:right;">Giá trị</th></tr></thead>
            <tbody>
              <tr><td>Tiền &amp; tương đương (ước tính)</td><td style="text-align:right;">${formatCurrency(p.cash)}</td></tr>
              <tr><td>Phải thu khách hàng</td><td style="text-align:right;">${formatCurrency(p.receivable)}</td></tr>
            </tbody>
            <tfoot><tr style="font-weight:700;"><td>TỔNG TÀI SẢN</td><td style="text-align:right;">${formatCurrency(p.totalAssets)}</td></tr></tfoot>
          </table>
          <table class="data-table"><thead><tr><th>NGUỒN VỐN</th><th style="text-align:right;">Giá trị</th></tr></thead>
            <tbody>
              <tr><td>Nợ phải trả</td><td style="text-align:right;">${formatCurrency(p.liabilities)}</td></tr>
              <tr><td>Vốn chủ / LN lũy kế (ước tính)</td><td style="text-align:right;">${formatCurrency(p.equity)}</td></tr>
            </tbody>
            <tfoot><tr style="font-weight:700;"><td>TỔNG NGUỒN VỐN</td><td style="text-align:right;">${formatCurrency(p.liabilities + p.equity)}</td></tr></tfoot>
          </table>
        </div>
        <p style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:10px;">⚠ Báo cáo rút gọn ước tính từ dữ liệu hóa đơn &amp; chi phí (chưa có sổ cái đầy đủ). Tiền ≈ Đã thu − Tổng chi phí; Vốn chủ = Tổng tài sản − Nợ phải trả.</p>
      </div>
      <div class="card">
        <h3 style="margin-bottom:var(--space-3);">Công nợ phải thu theo khách hàng</h3>
        <table class="data-table">
          <thead><tr><th>Khách hàng</th><th style="text-align:right;">Phải thu</th><th style="text-align:right;">Tỷ trọng</th></tr></thead>
          <tbody>${recRows || `<tr><td colspan="3" style="text-align:center;padding:var(--space-6);color:var(--color-text-secondary);">Không có công nợ phải thu</td></tr>`}</tbody>
          <tfoot><tr style="font-weight:700;"><td>Tổng</td><td style="text-align:right;">${formatCurrency(p.receivable)}</td><td style="text-align:right;">100%</td></tr></tfoot>
        </table>
      </div>`;
  }

  // ─── IMPORT EXCEL (mẫu do phần mềm thiết kế) ─────────
  function parseNum(v) { if (typeof v === 'number') return v; if (v == null) return 0; return parseFloat(String(v).replace(/[^\d-]/g, '')) || 0; }
  function parseDateCell(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') { const d = new Date(Math.round((v - 25569) * 86400000)); return isNaN(d) ? null : d.toISOString().split('T')[0]; }
    const s = String(v).trim();
    let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); if (m) return `${m[3]}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
    m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/); if (m) return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
    const d = new Date(s); return isNaN(d) ? null : d.toISOString().split('T')[0];
  }
  function pick(row, keys) { for (const k of keys) { if (row[k] != null && row[k] !== '') return row[k]; } return ''; }
  function resolveCustomer(val) {
    if (!val) return null;
    const s = String(val).trim().toLowerCase();
    return ASMS.Store.getAll('customers').find(c => (c.id || '').toLowerCase() === s || (c.name || '').toLowerCase() === s || (c.companyName || '').toLowerCase() === s || (c.shortName || '').toLowerCase() === s) || null;
  }
  const INV_STATUS_MAP = { 'đã thanh toán': 'paid', 'da thanh toan': 'paid', 'paid': 'paid', 'chờ thanh toán': 'pending', 'cho thanh toan': 'pending', 'pending': 'pending', '': 'pending', 'quá hạn': 'overdue', 'qua han': 'overdue', 'overdue': 'overdue', 'thanh toán 1 phần': 'partial', 'partial': 'partial' };

  function downloadInvoiceTemplate() {
    const sampleCust = (ASMS.Store.getAll('customers')[0] || {}).name || 'Công ty TNHH ABC';
    const sample = [
      { kh: sampleCust, mt: 'Phí dịch vụ kế toán T6/2026', st: 8000000, dm: 'Dịch vụ kế toán', tt: 'Chờ thanh toán', nph: '2026-06-30', htt: '2026-07-15', ntt: '' },
      { kh: sampleCust, mt: 'Phí tư vấn thuế', st: 5000000, dm: 'Tư vấn thuế', tt: 'Đã thanh toán', nph: '2026-06-10', htt: '2026-06-20', ntt: '2026-06-18' }
    ];
    exportToExcel(sample, [
      { label: 'Khách hàng', key: 'kh' }, { label: 'Mô tả', key: 'mt' }, { label: 'Số tiền', key: 'st' }, { label: 'Danh mục', key: 'dm' },
      { label: 'Trạng thái', key: 'tt' }, { label: 'Ngày phát hành', key: 'nph' }, { label: 'Hạn thanh toán', key: 'htt' }, { label: 'Ngày thanh toán', key: 'ntt' }
    ], 'Mau_NhapDoanhThu');
  }

  function downloadExpenseTemplate() {
    const sample = [
      { mt: 'Thuê văn phòng T6/2026', st: 15000000, dm: 'Văn phòng', ng: '2026-06-01' },
      { mt: 'Phí phần mềm kế toán', st: 3000000, dm: 'Phần mềm', ng: '2026-06-01' }
    ];
    exportToExcel(sample, [{ label: 'Mô tả', key: 'mt' }, { label: 'Số tiền', key: 'st' }, { label: 'Danh mục', key: 'dm' }, { label: 'Ngày', key: 'ng' }], 'Mau_NhapChiPhi');
  }

  function importInvoiceRows(rows) {
    let ok = 0, fail = 0; const errors = [];
    rows.forEach((row, idx) => {
      const ln = idx + 2;
      const cust = resolveCustomer(pick(row, ['Khách hàng', 'Khach hang', 'Mã KH', 'Customer']));
      const amount = parseNum(pick(row, ['Số tiền', 'So tien', 'Amount']));
      if (!cust) { fail++; errors.push(`Dòng ${ln}: không tìm thấy khách hàng "${pick(row, ['Khách hàng', 'Khach hang', 'Mã KH'])}"`); return; }
      if (!amount || amount <= 0) { fail++; errors.push(`Dòng ${ln}: số tiền không hợp lệ`); return; }
      const category = String(pick(row, ['Danh mục', 'Danh muc', 'Category'])).trim() || 'Dịch vụ kế toán';
      const status = INV_STATUS_MAP[String(pick(row, ['Trạng thái', 'Trang thai', 'Status'])).trim().toLowerCase()] || 'pending';
      const issueDate = parseDateCell(pick(row, ['Ngày phát hành', 'Ngay phat hanh'])) || new Date().toISOString().split('T')[0];
      const dueDate = parseDateCell(pick(row, ['Hạn thanh toán', 'Han thanh toan'])) || '';
      let paidDate = parseDateCell(pick(row, ['Ngày thanh toán', 'Ngay thanh toan']));
      if (!paidDate && status === 'paid') paidDate = issueDate;
      const description = String(pick(row, ['Mô tả', 'Mo ta', 'Description'])).trim() || category;
      ASMS.Store.add('invoices', { customerId: cust.id, description, amount, category, status, issueDate, dueDate, paidDate: paidDate || null });
      ok++;
    });
    if (ok) ASMS.ActivityLog.log('Nhập hóa đơn từ Excel', 'finance', `Nhập ${ok} hóa đơn từ Excel`);
    return { ok, fail, errors };
  }

  function importExpenseRows(rows) {
    let ok = 0, fail = 0; const errors = [];
    rows.forEach((row, idx) => {
      const ln = idx + 2;
      const amount = parseNum(pick(row, ['Số tiền', 'So tien', 'Amount']));
      if (!amount || amount <= 0) { fail++; errors.push(`Dòng ${ln}: số tiền không hợp lệ`); return; }
      const description = String(pick(row, ['Mô tả', 'Mo ta', 'Description'])).trim() || 'Chi phí';
      const category = String(pick(row, ['Danh mục', 'Danh muc', 'Category'])).trim() || 'Khác';
      const date = parseDateCell(pick(row, ['Ngày', 'Ngay', 'Date'])) || new Date().toISOString().split('T')[0];
      ASMS.Store.add('expenses', { description, amount, category, date });
      ok++;
    });
    if (ok) ASMS.ActivityLog.log('Nhập chi phí từ Excel', 'finance', `Nhập ${ok} chi phí từ Excel`);
    return { ok, fail, errors };
  }

  function reportImport(res, label) {
    if (res.ok) showNotification(`Đã nhập ${res.ok} ${label}${res.fail ? ` · ${res.fail} dòng lỗi` : ''}`, res.fail ? 'warning' : 'success');
    else showNotification(`Không nhập được dòng nào${res.fail ? ` (${res.fail} dòng lỗi)` : ''}`, 'error');
    if (res.errors.length) {
      createModal({
        title: '<i data-lucide="alert-triangle" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Chi tiết dòng lỗi',
        size: 'lg', saveText: 'Đóng',
        content: `<div style="max-height:340px;overflow:auto;font-size:0.82rem;">${res.errors.map(e => `<div style="padding:5px 0;border-bottom:1px solid var(--color-border);">⚠ ${escapeHtml(e)}</div>`).join('')}</div>`,
        onSave: (ov, hide) => hide()
      }).show();
      if (window.lucide) lucide.createIcons();
    }
  }

  let _importBusy = false;
  async function handleImport(file, type) {
    if (!file) return;
    if (_importBusy) return;
    _importBusy = true;
    try {
      const rows = await ASMS.Utils.importFromExcel(file);
      if (!rows || rows.length === 0) { showNotification('File Excel trống hoặc sai định dạng', 'warning'); return; }
      const res = type === 'invoice' ? importInvoiceRows(rows) : importExpenseRows(rows);
      reportImport(res, type === 'invoice' ? 'hóa đơn' : 'chi phí');
      refreshCurrentTab();
    } catch (err) { showNotification(String(err), 'error'); }
    finally { _importBusy = false; }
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

    const { rev: monthlyRev, exp: monthlyExp, profit: monthlyProfit } = summaryMonthlySeries();
    const labels = Array.from({ length: 12 }, (_, i) => getMonthLabel(i));
    const style = getComputedStyle(document.documentElement);

    charts.summaryLine = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: 'Doanh thu',
            data: monthlyRev,
            backgroundColor: '#3fb95099',
            borderColor: '#3fb950',
            borderWidth: 1,
            borderRadius: 4,
            order: 2
          },
          {
            type: 'bar',
            label: 'Chi phí',
            data: monthlyExp,
            backgroundColor: '#f8514999',
            borderColor: '#f85149',
            borderWidth: 1,
            borderRadius: 4,
            order: 2
          },
          {
            type: 'line',
            label: 'Lợi nhuận',
            data: monthlyProfit,
            borderColor: '#58a6ff',
            backgroundColor: '#58a6ff22',
            fill: false,
            tension: 0.3,
            borderWidth: 2.5,
            pointRadius: 3,
            pointHoverRadius: 6,
            pointBackgroundColor: '#58a6ff',
            order: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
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

  // ─── PLAN TAB (Doanh thu kế hoạch — Kế hoạch vs Thực hiện) ───────────
  function getPlanData(year) {
    const plans = ASMS.Store.query('revenuePlans', p => p.year === year);
    const months = Array(12).fill(0);
    const byCustomer = {}, byService = {};
    plans.forEach(p => {
      let custAnnual = 0;
      (p.lines || []).forEach(l => {
        const lineAnnual = (l.months || []).reduce((s, m) => s + (+m || 0), 0);
        (l.months || []).forEach((m, i) => months[i] += (+m || 0));
        byService[l.service] = (byService[l.service] || 0) + lineAnnual;
        custAnnual += lineAnnual;
      });
      byCustomer[p.customerId] = (byCustomer[p.customerId] || 0) + custAnnual;
    });
    return { months, byCustomer, byService, total: months.reduce((s, m) => s + m, 0) };
  }

  function getActualData(year) {
    const invoices = ASMS.Store.getAll('invoices').filter(i => i.issueDate && new Date(i.issueDate).getFullYear() === year);
    const months = Array(12).fill(0);
    const byCustomer = {}, byService = {};
    invoices.forEach(i => {
      const amt = i.amount || 0;
      months[new Date(i.issueDate).getMonth()] += amt;
      byCustomer[i.customerId] = (byCustomer[i.customerId] || 0) + amt;
      const cat = i.category || 'Khác';
      byService[cat] = (byService[cat] || 0) + amt;
    });
    return { months, byCustomer, byService, total: months.reduce((s, m) => s + m, 0) };
  }

  function planPct(actual, plan) {
    if (plan > 0) return actual / plan * 100;
    return actual > 0 ? 100 : 0;
  }

  function planPctCell(actual, plan) {
    const pct = planPct(actual, plan);
    const color = pct >= 100 ? 'var(--color-success)' : pct >= 70 ? 'var(--color-warning)' : 'var(--color-danger)';
    return `<span style="font-weight:700;color:${color};">${pct.toFixed(1)}%</span>`;
  }

  function varianceCell(actual, plan) {
    const v = actual - plan;
    const color = v >= 0 ? 'var(--color-success)' : 'var(--color-danger)';
    return `<span style="color:${color};">${v >= 0 ? '+' : ''}${formatCurrency(v)}</span>`;
  }

  function renderPlanTab() {
    const year = planFilters.year;
    const plan = getPlanData(year);
    const actual = getActualData(year);
    const pct = planPct(actual.total, plan.total);

    const years = Array.from(new Set([year - 2, year - 1, year, year + 1])).sort((a, b) => a - b);
    const yearOpts = years.map(y => `<option value="${y}" ${y === year ? 'selected' : ''}>Năm ${y}</option>`).join('');

    // Bảng theo khách hàng (chính xác theo customerId)
    const custIds = Array.from(new Set([...Object.keys(plan.byCustomer), ...Object.keys(actual.byCustomer)]));
    custIds.sort((a, b) => (plan.byCustomer[b] || 0) - (plan.byCustomer[a] || 0));
    const custRows = custIds.map(id => {
      const pl = plan.byCustomer[id] || 0, ac = actual.byCustomer[id] || 0;
      return `<tr>
        <td>${escapeHtml(getCustomerName(id))}</td>
        <td style="text-align:right;">${formatCurrency(pl)}</td>
        <td style="text-align:right;">${formatCurrency(ac)}</td>
        <td style="text-align:right;">${varianceCell(ac, pl)}</td>
        <td style="text-align:right;">${planPctCell(ac, pl)}</td>
      </tr>`;
    }).join('');

    // Bảng theo dịch vụ (best-effort: kế hoạch theo tên dịch vụ, thực hiện theo danh mục hóa đơn)
    const svcKeys = Array.from(new Set([...Object.keys(plan.byService), ...Object.keys(actual.byService)]));
    svcKeys.sort((a, b) => (plan.byService[b] || 0) - (plan.byService[a] || 0));
    const svcRows = svcKeys.map(s => {
      const pl = plan.byService[s] || 0, ac = actual.byService[s] || 0;
      return `<tr>
        <td>${escapeHtml(s)}</td>
        <td style="text-align:right;">${formatCurrency(pl)}</td>
        <td style="text-align:right;">${formatCurrency(ac)}</td>
        <td style="text-align:right;">${varianceCell(ac, pl)}</td>
        <td style="text-align:right;">${planPctCell(ac, pl)}</td>
      </tr>`;
    }).join('');

    // Bảng theo tháng
    const monthRows = Array.from({ length: 12 }, (_, i) => {
      const pl = plan.months[i], ac = actual.months[i];
      return `<tr>
        <td>${getMonthLabel(i)}</td>
        <td style="text-align:right;">${formatCurrency(pl)}</td>
        <td style="text-align:right;">${formatCurrency(ac)}</td>
        <td style="text-align:right;">${varianceCell(ac, pl)}</td>
        <td style="text-align:right;">${planPctCell(ac, pl)}</td>
      </tr>`;
    }).join('');

    return `
      <div class="filter-bar" style="margin-bottom:var(--space-4);">
        <div class="filter-group">
          <label class="form-label">Năm kế hoạch</label>
          <select class="form-select" id="plan-filter-year">${yearOpts}</select>
        </div>
        <div class="filter-group" style="margin-left:auto;align-self:flex-end;">
          <button class="btn btn--secondary btn--sm" id="btn-export-plan"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
      </div>

      <div class="finance-summary" style="margin-bottom:var(--space-4);">
        <div class="stat-card stat-card--info">
          <div class="stat-card__icon"><i data-lucide="target"></i></div>
          <div class="stat-card__value">${formatCurrency(plan.total)}</div>
          <div class="stat-card__label">Doanh thu kế hoạch ${year}</div>
        </div>
        <div class="stat-card stat-card--success">
          <div class="stat-card__icon"><i data-lucide="circle-dollar-sign"></i></div>
          <div class="stat-card__value">${formatCurrency(actual.total)}</div>
          <div class="stat-card__label">Thực hiện (hóa đơn phát hành)</div>
        </div>
        <div class="stat-card ${pct >= 100 ? 'stat-card--success' : pct >= 70 ? 'stat-card--warning' : 'stat-card--danger'}">
          <div class="stat-card__icon"><i data-lucide="percent"></i></div>
          <div class="stat-card__value">${pct.toFixed(1)}%</div>
          <div class="stat-card__label">Tỷ lệ hoàn thành kế hoạch</div>
        </div>
        <div class="stat-card ${actual.total - plan.total >= 0 ? 'stat-card--success' : 'stat-card--danger'}">
          <div class="stat-card__icon"><i data-lucide="trending-up"></i></div>
          <div class="stat-card__value">${formatCurrency(actual.total - plan.total)}</div>
          <div class="stat-card__label">Chênh lệch TH - KH</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:var(--space-4);">
        <h3 style="margin-bottom:var(--space-3);">Kế hoạch vs Thực hiện theo tháng</h3>
        <div class="chart-container" style="height:300px;">
          <canvas id="plan-combo-chart"></canvas>
        </div>
      </div>

      ${plan.total === 0 ? `
        <div class="card" style="margin-bottom:var(--space-4);">
          <div class="empty-state" style="padding:var(--space-6);">
            <div class="empty-state__icon"><i data-lucide="target"></i></div>
            <div class="empty-state__title">Chưa có ngân sách doanh thu cho năm ${year}</div>
            <div class="empty-state__text">Vào Khách hàng → chọn KH → tab "Ngân sách DT" để lập kế hoạch doanh thu theo dịch vụ.</div>
          </div>
        </div>` : ''}

      <div class="card" style="margin-bottom:var(--space-4);">
        <h3 style="margin-bottom:var(--space-3);">Theo khách hàng</h3>
        <table class="data-table" style="font-size:0.85rem;">
          <thead><tr><th>Khách hàng</th><th style="text-align:right;">Kế hoạch</th><th style="text-align:right;">Thực hiện</th><th style="text-align:right;">Chênh lệch</th><th style="text-align:right;">% đạt</th></tr></thead>
          <tbody>${custRows || `<tr><td colspan="5" style="text-align:center;padding:var(--space-4);color:var(--color-text-tertiary);">Chưa có dữ liệu</td></tr>`}</tbody>
        </table>
      </div>

      <div class="card" style="margin-bottom:var(--space-4);">
        <h3 style="margin-bottom:var(--space-3);">Theo dịch vụ</h3>
        <p style="font-size:0.72rem;color:var(--color-text-tertiary);margin-bottom:8px;">
          Thực hiện đối chiếu theo danh mục hóa đơn; danh mục không trùng tên dịch vụ kế hoạch được liệt kê riêng.
        </p>
        <table class="data-table" style="font-size:0.85rem;">
          <thead><tr><th>Dịch vụ / Danh mục</th><th style="text-align:right;">Kế hoạch</th><th style="text-align:right;">Thực hiện</th><th style="text-align:right;">Chênh lệch</th><th style="text-align:right;">% đạt</th></tr></thead>
          <tbody>${svcRows || `<tr><td colspan="5" style="text-align:center;padding:var(--space-4);color:var(--color-text-tertiary);">Chưa có dữ liệu</td></tr>`}</tbody>
        </table>
      </div>

      <div class="card">
        <h3 style="margin-bottom:var(--space-3);">Chi tiết theo tháng</h3>
        <table class="data-table" style="font-size:0.85rem;">
          <thead><tr><th>Tháng</th><th style="text-align:right;">Kế hoạch</th><th style="text-align:right;">Thực hiện</th><th style="text-align:right;">Chênh lệch</th><th style="text-align:right;">% đạt</th></tr></thead>
          <tbody>${monthRows}</tbody>
          <tfoot><tr style="font-weight:700;background:var(--color-bg-tertiary);">
            <td>Cả năm</td>
            <td style="text-align:right;">${formatCurrency(plan.total)}</td>
            <td style="text-align:right;">${formatCurrency(actual.total)}</td>
            <td style="text-align:right;">${varianceCell(actual.total, plan.total)}</td>
            <td style="text-align:right;">${planPctCell(actual.total, plan.total)}</td>
          </tr></tfoot>
        </table>
      </div>`;
  }

  function renderPlanChart() {
    const canvas = document.getElementById('plan-combo-chart');
    if (!canvas) return;
    if (charts.planCombo) { charts.planCombo.destroy(); charts.planCombo = null; }

    const year = planFilters.year;
    const plan = getPlanData(year);
    const actual = getActualData(year);
    const labels = Array.from({ length: 12 }, (_, i) => getMonthLabel(i));
    const style = getComputedStyle(document.documentElement);

    charts.planCombo = new Chart(canvas, {
      data: {
        labels,
        datasets: [
          { type: 'bar', label: 'Kế hoạch', data: plan.months, backgroundColor: '#58a6ff99', borderColor: '#58a6ff', borderWidth: 1, borderRadius: 4, order: 2 },
          { type: 'bar', label: 'Thực hiện', data: actual.months, backgroundColor: '#3fb95099', borderColor: '#3fb950', borderWidth: 1, borderRadius: 4, order: 2 },
          { type: 'line', label: '% đạt', data: plan.months.map((p, i) => planPct(actual.months[i], p)), borderColor: '#d29922', backgroundColor: '#d2992222', fill: false, tension: 0.3, borderWidth: 2.5, pointRadius: 3, pointHoverRadius: 6, pointBackgroundColor: '#d29922', yAxisID: 'y1', order: 0 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', labels: { color: style.getPropertyValue('--color-text-secondary').trim() || '#8b949e', usePointStyle: true, padding: 16 } },
          tooltip: { callbacks: { label: ctx => ctx.dataset.label === '% đạt' ? `% đạt: ${ctx.raw.toFixed(1)}%` : ctx.dataset.label + ': ' + formatCurrency(ctx.raw) } }
        },
        scales: {
          y: { ticks: { callback: v => formatCurrency(v), color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681' }, grid: { color: style.getPropertyValue('--color-border-light').trim() || '#21262d' } },
          y1: { position: 'right', ticks: { callback: v => v + '%', color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681' }, grid: { display: false }, min: 0 },
          x: { ticks: { color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681' }, grid: { display: false } }
        }
      }
    });
  }

  function bindPlanEvents() {
    document.getElementById('plan-filter-year')?.addEventListener('change', e => {
      planFilters.year = +e.target.value;
      refreshCurrentTab();
    });
    document.getElementById('btn-export-plan')?.addEventListener('click', () => {
      const year = planFilters.year;
      const plan = getPlanData(year), actual = getActualData(year);
      const rows = [];
      const custIds = Array.from(new Set([...Object.keys(plan.byCustomer), ...Object.keys(actual.byCustomer)]));
      custIds.forEach(id => rows.push({ nhom: 'Theo khách hàng', ten: getCustomerName(id), kh: plan.byCustomer[id] || 0, th: actual.byCustomer[id] || 0, pct: planPct(actual.byCustomer[id] || 0, plan.byCustomer[id] || 0).toFixed(1) + '%' }));
      Array.from({ length: 12 }).forEach((_, i) => rows.push({ nhom: 'Theo tháng', ten: getMonthLabel(i), kh: plan.months[i], th: actual.months[i], pct: planPct(actual.months[i], plan.months[i]).toFixed(1) + '%' }));
      exportToExcel(rows, [{ label: 'Nhóm', key: 'nhom' }, { label: 'Tên', key: 'ten' }, { label: 'Kế hoạch', key: 'kh' }, { label: 'Thực hiện', key: 'th' }, { label: '% đạt', key: 'pct' }], `DoanhThuKeHoach_${year}`);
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
            ${customers.map(c => `<option value="${c.id}" ${invoice.customerId === c.id ? 'selected' : ''}>${escapeHtml(c.companyName||c.name)}</option>`).join('')}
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

  // ─── Thu tiền hóa đơn (Finance) ──────────────────────
  function showInvoicePaymentModal(invoiceId) {
    const invoice = ASMS.Store.getById('invoices', invoiceId);
    if (!invoice) { showNotification('Không tìm thấy hóa đơn', 'error'); return; }
    const custName = getCustomerName(invoice.customerId);
    const today = new Date().toISOString().split('T')[0];
    const remaining = Math.max(0, (invoice.amount || 0) - (invoice.paidAmount || 0));

    const content = `
      <div style="background:var(--color-bg-tertiary);border-radius:var(--radius-md);padding:var(--space-4);margin-bottom:var(--space-4);">
        <div style="display:flex;justify-content:space-between;margin-bottom:var(--space-2);">
          <span style="color:var(--color-text-secondary);">Hóa đơn:</span><strong>${escapeHtml(invoiceId)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:var(--space-2);">
          <span style="color:var(--color-text-secondary);">Khách hàng:</span><strong>${escapeHtml(custName)}</strong>
        </div>
        ${invoice.description ? `<div style="margin-bottom:var(--space-2);color:var(--color-text-secondary);font-size:0.85rem;">${escapeHtml(invoice.description)}</div>` : ''}
        <div style="display:flex;justify-content:space-between;">
          <span style="color:var(--color-text-secondary);">Còn phải thu:</span>
          <strong style="color:var(--color-danger);">${formatCurrency(remaining)}</strong>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Ngày thu tiền <span style="color:var(--color-danger)">*</span></label>
        <input class="form-input" id="pay-date" type="date" value="${today}" required>
      </div>
      <div class="form-group">
        <label class="form-label">Số tiền thu (VND) <span style="color:var(--color-danger)">*</span></label>
        <input class="form-input" id="pay-amount" type="number" min="0" max="${remaining}" value="${remaining}" required>
        <div style="display:flex;gap:var(--space-2);margin-top:var(--space-2);">
          <button class="btn btn--secondary btn--sm pay-preset" data-amount="${remaining}" type="button">Toàn bộ</button>
          <button class="btn btn--secondary btn--sm pay-preset" data-amount="${Math.round(remaining / 2)}" type="button">50%</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Ghi chú</label>
        <textarea class="form-textarea" id="pay-notes" rows="2" placeholder="Ghi chú thu tiền..."></textarea>
      </div>`;

    const modal = createModal({
      title: '<i data-lucide="hand-coins" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;color:var(--color-success);"></i>Thu tiền hóa đơn',
      content,
      saveText: 'Xác nhận thu tiền',
      onSave: (overlay, hide) => {
        const payDate = overlay.querySelector('#pay-date').value;
        const payAmount = parseInt(overlay.querySelector('#pay-amount').value, 10);
        const notes = overlay.querySelector('#pay-notes').value.trim();
        if (!payDate || !payAmount || payAmount <= 0) { showNotification('Vui lòng điền đủ thông tin thu tiền', 'warning'); return; }
        if (payAmount > remaining) { showNotification('Số tiền thu không thể lớn hơn số còn phải thu', 'warning'); return; }

        const newPaid = (invoice.paidAmount || 0) + payAmount;
        const isFull = newPaid >= (invoice.amount || 0);
        const updates = { status: isFull ? 'paid' : 'partial', paidDate: payDate, paidAmount: newPaid };
        if (notes) updates.paymentNotes = notes;
        ASMS.Store.update('invoices', invoiceId, updates);
        ASMS.Store.add('payments', {
          invoiceId, customerId: invoice.customerId, amount: payAmount, paymentDate: payDate,
          type: isFull ? 'full' : 'partial', notes
        });
        ASMS.ActivityLog.log('Thu tiền hóa đơn', 'finance',
          `Thu ${formatCurrency(payAmount)} cho hóa đơn ${invoiceId} - ${custName}`, invoiceId);
        showNotification(isFull ? 'Đã thu đủ hóa đơn!' : 'Đã thu một phần!', 'success');
        hide();
        refreshCurrentTab();
      }
    });
    const overlay = modal.show();
    if (window.lucide) lucide.createIcons({ nodes: [overlay] });
    overlay.querySelectorAll('.pay-preset').forEach(btn => {
      btn.addEventListener('click', () => { overlay.querySelector('#pay-amount').value = btn.dataset.amount; });
    });
  }

  // ─── Danh mục chi phí (mặc định + đã dùng + tùy chỉnh) ─────
  const DEFAULT_EXP_CATEGORIES = ['Lương', 'Văn phòng', 'Phần mềm', 'Điện nước', 'Tiếp khách', 'VPP', 'Đào tạo', 'Vận chuyển', 'Bảo hiểm', 'Khác'];
  const EXP_CAT_KEY = 'asms_exp_categories_custom';
  function getCustomExpCategories() { try { const a = JSON.parse(localStorage.getItem(EXP_CAT_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } }
  function saveCustomExpCategories(list) { localStorage.setItem(EXP_CAT_KEY, JSON.stringify([...new Set(list.filter(Boolean))])); }
  function getUsedExpCategories() { return ASMS.Store.getAll('expenses').map(e => e.category).filter(Boolean); }
  function getAllExpCategories() { return [...new Set([...DEFAULT_EXP_CATEGORIES, ...getCustomExpCategories(), ...getUsedExpCategories()])]; }
  function addCustomExpCategory(name) {
    name = (name || '').trim(); if (!name) return false;
    if (getAllExpCategories().includes(name)) return false;
    const c = getCustomExpCategories(); c.push(name); saveCustomExpCategories(c); return true;
  }

  // Modal quản lý danh mục tùy chỉnh (sửa tên / xóa). onClose để refresh dropdown.
  function showExpenseCategoryManager(onClose) {
    const render = () => {
      const custom = getCustomExpCategories();
      const usedCount = (cat) => ASMS.Store.query('expenses', e => e.category === cat).length;
      const rows = custom.length === 0
        ? `<p style="color:var(--color-text-secondary);font-size:0.85rem;padding:10px 0;">Chưa có danh mục tùy chỉnh. Danh mục mặc định không thể sửa/xóa.</p>`
        : custom.map(c => `
            <div class="exp-cat-row" data-cat="${escapeHtml(c)}" style="display:flex;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid var(--color-border);">
              <input class="form-input exp-cat-name" value="${escapeHtml(c)}" style="flex:1;">
              <span style="font-size:0.72rem;color:var(--color-text-tertiary);white-space:nowrap;">${usedCount(c)} khoản</span>
              <button class="btn btn--icon btn--sm exp-cat-save" title="Lưu tên"><i data-lucide="check" style="width:14px;height:14px;"></i></button>
              <button class="btn btn--icon btn--sm btn--danger exp-cat-del" title="Xóa"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>
            </div>`).join('');
      const defaults = DEFAULT_EXP_CATEGORIES.map(c => `<span class="badge badge--neutral" style="font-size:0.72rem;">${escapeHtml(c)}</span>`).join(' ');
      return `
        <p style="font-size:0.82rem;color:var(--color-text-secondary);margin:0 0 10px;">Danh mục tùy chỉnh (có thể đổi tên / xóa). Đổi tên sẽ cập nhật cả các khoản chi phí đang dùng.</p>
        <div id="exp-cat-list">${rows}</div>
        <div style="margin-top:14px;padding-top:10px;border-top:1px dashed var(--color-border);">
          <div style="font-size:0.74rem;color:var(--color-text-tertiary);margin-bottom:6px;">Danh mục mặc định (cố định):</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">${defaults}</div>
        </div>`;
    };

    const modal = createModal({
      title: '<i data-lucide="tags" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Quản lý danh mục chi phí',
      content: render(),
      hideFooter: true
    });
    modal.show();
    setTimeout(() => {
      if (window.lucide) lucide.createIcons();
      const overlay = document.querySelector('.modal-overlay:last-of-type');
      if (!overlay) return;
      const rebind = () => { const o = document.querySelector('.modal-overlay:last-of-type'); if (o) { o.querySelector('.modal__body').innerHTML = render(); if (window.lucide) lucide.createIcons(); wire(o); } };
      const wire = (o) => {
        o.querySelectorAll('.exp-cat-save').forEach(btn => btn.addEventListener('click', () => {
          const row = btn.closest('.exp-cat-row'); const oldName = row.dataset.cat; const newName = row.querySelector('.exp-cat-name').value.trim();
          if (!newName || newName === oldName) return;
          // cập nhật danh sách custom
          const list = getCustomExpCategories().map(x => x === oldName ? newName : x); saveCustomExpCategories(list);
          // cập nhật các khoản chi phí đang dùng
          ASMS.Store.query('expenses', e => e.category === oldName).forEach(e => ASMS.Store.update('expenses', e.id, { category: newName }));
          showNotification(`Đã đổi "${oldName}" → "${newName}"`, 'success'); rebind();
        }));
        o.querySelectorAll('.exp-cat-del').forEach(btn => btn.addEventListener('click', async () => {
          const row = btn.closest('.exp-cat-row'); const name = row.dataset.cat;
          const used = ASMS.Store.query('expenses', e => e.category === name).length;
          const ok = await showConfirm(`Xóa danh mục "${name}"?`, used > 0 ? `Có ${used} khoản chi phí đang dùng danh mục này (chúng sẽ chuyển về "Khác").` : '', { okLabel: 'Xóa', cancelLabel: 'Hủy', okClass: 'btn--danger' });
          if (!ok) return;
          saveCustomExpCategories(getCustomExpCategories().filter(x => x !== name));
          if (used > 0) ASMS.Store.query('expenses', e => e.category === name).forEach(e => ASMS.Store.update('expenses', e.id, { category: 'Khác' }));
          showNotification(`Đã xóa danh mục "${name}"`, 'success'); rebind();
        }));
      };
      wire(overlay);
    }, 60);

    // khi đóng manager → refresh
    const _origRemove = () => { if (typeof onClose === 'function') onClose(); };
    const ov = document.querySelector('.modal-overlay:last-of-type');
    if (ov) ov.addEventListener('click', (e) => { if (e.target.closest('#modal-close-btn') || e.target === ov) setTimeout(_origRemove, 50); });
  }

  function showExpenseModal(expenseId) {
    const isEdit = !!expenseId;
    const expense = isEdit ? ASMS.Store.getById('expenses', expenseId) : {};
    const categories = getAllExpCategories();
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
          <label class="form-label" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span>Danh mục</span>
            <button type="button" id="exp-cat-manage" class="btn btn--xs btn--ghost" style="font-size:0.68rem;border:1px solid var(--color-border);border-radius:5px;padding:1px 7px;">⚙ Quản lý</button>
          </label>
          <select class="form-select" id="exp-category">
            ${categories.map(c => `<option value="${escapeHtml(c)}" ${expense.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            <option value="__new__">➕ Thêm danh mục mới…</option>
          </select>
          <input class="form-input" id="exp-new-cat" placeholder="Nhập tên danh mục mới" style="display:none;margin-top:6px;">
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
        let category = overlay.querySelector('#exp-category').value;
        const date = overlay.querySelector('#exp-date').value;

        if (category === '__new__') {
          category = (overlay.querySelector('#exp-new-cat').value || '').trim();
          if (!category) { showNotification('Vui lòng nhập tên danh mục mới', 'warning'); return; }
          addCustomExpCategory(category);
        }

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

    setTimeout(() => {
      const sel = document.getElementById('exp-category');
      const newInput = document.getElementById('exp-new-cat');
      sel?.addEventListener('change', () => {
        const isNew = sel.value === '__new__';
        if (newInput) { newInput.style.display = isNew ? '' : 'none'; if (isNew) newInput.focus(); }
      });
      document.getElementById('exp-cat-manage')?.addEventListener('click', () => {
        const prev = sel ? sel.value : '';
        showExpenseCategoryManager(() => {
          // refresh dropdown options sau khi quản lý danh mục
          if (!sel) return;
          const cats = getAllExpCategories();
          const keep = cats.includes(prev) ? prev : (cats[0] || '');
          sel.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}" ${c === keep ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('') + '<option value="__new__">➕ Thêm danh mục mới…</option>';
        });
      });
      if (window.lucide) lucide.createIcons();
    }, 60);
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
    } else if (currentTab === 'position') {
      document.getElementById('tab-position').innerHTML = renderPositionTab();
      bindPositionEvents();
    } else if (currentTab === 'plan') {
      document.getElementById('tab-plan').innerHTML = renderPlanTab();
      bindPlanEvents();
      renderPlanChart();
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

    // Excel template + import + export cơ cấu
    document.getElementById('btn-inv-template')?.addEventListener('click', downloadInvoiceTemplate);
    document.getElementById('btn-inv-import')?.addEventListener('click', () => document.getElementById('inv-import-file')?.click());
    document.getElementById('inv-import-file')?.addEventListener('change', async (e) => { await handleImport(e.target.files[0], 'invoice'); e.target.value = ''; });
    document.getElementById('btn-export-rev-structure')?.addEventListener('click', () => {
      const byCat = revenueComposition('category'), byCust = revenueComposition('customer');
      const data = [
        ...byCat.rows.map(r => ({ nhom: 'Theo dịch vụ', ten: r.label, amount: r.amount, pct: r.pct.toFixed(1) + '%' })),
        ...byCust.rows.map(r => ({ nhom: 'Theo khách hàng', ten: r.label, amount: r.amount, pct: r.pct.toFixed(1) + '%' }))
      ];
      exportToExcel(data, [{ label: 'Nhóm', key: 'nhom' }, { label: 'Tên', key: 'ten' }, { label: 'Doanh thu', key: 'amount' }, { label: 'Tỷ trọng', key: 'pct' }], 'CoCau_DoanhThu');
    });
    document.getElementById('btn-export-svc-rev')?.addEventListener('click', () => {
      const d = serviceRevenueBreakdown();
      const data = d.rows.map(r => ({
        dichvu: r.name, dinhky: r.recurring, phatsinh: r.onetime, chuaPL: r.other, tong: r.total, soHD: r.count
      }));
      data.push({ dichvu: 'TỔNG CỘNG', dinhky: d.totRec, phatsinh: d.totOne, chuaPL: d.totOther, tong: d.total, soHD: d.rows.reduce((s, r) => s + r.count, 0) });
      exportToExcel(data, [
        { label: 'Dịch vụ', key: 'dichvu' },
        { label: 'Định kỳ (đã thu)', key: 'dinhky' },
        { label: 'Phát sinh (đã thu)', key: 'phatsinh' },
        { label: 'Chưa phân loại', key: 'chuaPL' },
        { label: 'Tổng', key: 'tong' },
        { label: 'Số HĐ', key: 'soHD' }
      ], 'DoanhThu_TheoDichVu');
    });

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
    document.querySelectorAll('[data-pay-inv]').forEach(btn => {
      btn.addEventListener('click', () => showInvoicePaymentModal(btn.dataset.payInv));
    });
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

    // Excel template + import + export cơ cấu
    document.getElementById('btn-exp-template')?.addEventListener('click', downloadExpenseTemplate);
    document.getElementById('btn-exp-import')?.addEventListener('click', () => document.getElementById('exp-import-file')?.click());
    document.getElementById('exp-import-file')?.addEventListener('change', async (e) => { await handleImport(e.target.files[0], 'expense'); e.target.value = ''; });
    document.getElementById('btn-export-exp-structure')?.addEventListener('click', () => {
      const comp = expenseComposition();
      exportToExcel(comp.rows, [{ label: 'Danh mục', key: 'category' }, { label: 'Số khoản', key: 'count' }, { label: 'Số tiền', key: 'amount' }, { label: 'Tỷ trọng', value: r => r.pct.toFixed(1) + '%' }], 'CoCau_ChiPhi');
    });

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

    // Export KQKD theo tháng
    document.getElementById('btn-export-pnl')?.addEventListener('click', () => {
      const d = monthlyPnL();
      const cum = arr => d.months.reduce((s, m) => s + arr[m], 0);
      const revCum = cum(d.rev);
      const pct = v => revCum > 0 ? (v / revCum * 100).toFixed(1) + '%' : '—';
      const mkRow = (ct, arr, isRev) => { const row = { ct }; d.months.forEach(m => row['m' + m] = arr[m]); row.luyke = cum(arr); row.pct = isRev ? '100%' : pct(cum(arr)); return row; };
      const rows = [mkRow('Doanh thu', d.rev, true)];
      d.cats.forEach(c => rows.push(mkRow('  ' + c, d.expCat[c])));
      rows.push(mkRow('Tổng chi phí', d.expTotal));
      rows.push(mkRow('Lợi nhuận', d.profit));
      exportToExcel(rows, [{ label: 'Chỉ tiêu', key: 'ct' }, ...d.months.map(m => ({ label: 'T' + (m + 1), key: 'm' + m })), { label: 'Lũy kế', key: 'luyke' }, { label: '%', key: 'pct' }], `KQKD_${d.year}`);
    });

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

  function bindPositionEvents() {
    document.getElementById('btn-export-position')?.addEventListener('click', () => {
      const p = financialPosition();
      const data = p.receivablesByCustomer.map(r => ({ name: r.name, amount: r.amount, pct: (p.receivable > 0 ? (r.amount / p.receivable * 100).toFixed(1) : '0') + '%' }));
      exportToExcel(data, [{ label: 'Khách hàng', key: 'name' }, { label: 'Phải thu', key: 'amount' }, { label: 'Tỷ trọng', key: 'pct' }], 'TinhHinhTaiChinh_CongNo');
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
        } else if (tab === 'position') {
          bindPositionEvents();
        } else if (tab === 'plan') {
          bindPlanEvents();
          renderPlanChart();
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
    planFilters = { year: new Date().getFullYear() };
    invoiceSortCol = 'issueDate';
    invoiceSortDir = 'desc';
    expenseSortCol = 'date';
    expenseSortDir = 'desc';
  }

  return { render, init, destroy };
})();
