/* ========================================
   ASMS - Debt / Accounts Receivable Page
   Quản lý Công nợ
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Debt = (() => {
  let charts = {};
  let filters = { customer: '', aging: '', status: '' };
  let sortCol = 'dueDate';
  let sortDir = 'asc';

  // ─── Helpers ─────────────────────────────────────────
  const { formatCurrency, formatDate, escapeHtml, showNotification, showConfirm, createModal, exportToExcel, getStatusBadge } = ASMS.Utils;

  function getCustomerName(id) {
    const c = ASMS.Store.getById('customers', id);
    return c ? (c.companyName || c.name) : '—';
  }

  function getDaysOverdue(dueDate) {
    if (!dueDate) return 0;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diff = Math.floor((now - due) / 86400000);
    return diff; // positive = overdue, negative = not yet due
  }

  function getAgingBucket(daysOverdue) {
    if (daysOverdue <= 0) return 'current';
    if (daysOverdue <= 30) return '1-30';
    if (daysOverdue <= 60) return '31-60';
    if (daysOverdue <= 90) return '61-90';
    return '>90';
  }

  function getAgingLabel(bucket) {
    const map = {
      'current': 'Chưa đến hạn',
      '1-30': '1-30 ngày',
      '31-60': '31-60 ngày',
      '61-90': '61-90 ngày',
      '>90': '>90 ngày'
    };
    return map[bucket] || bucket;
  }

  function getAgingColor(bucket) {
    const map = {
      'current': 'var(--color-success)',
      '1-30': 'var(--color-accent)',
      '31-60': 'var(--color-warning)',
      '61-90': '#f0883e',
      '>90': 'var(--color-danger)'
    };
    return map[bucket] || 'var(--color-text-secondary)';
  }

  function getAgingRowStyle(days) {
    if (days > 90) return 'border-left: 3px solid var(--color-danger); background: var(--color-danger-bg);';
    if (days > 60) return 'border-left: 3px solid #f0883e; background: rgba(240,136,62,0.08);';
    if (days > 30) return 'border-left: 3px solid var(--color-warning); background: var(--color-warning-bg);';
    if (days > 0) return 'border-left: 3px solid var(--color-accent); background: var(--color-accent-bg);';
    return '';
  }

  function getDebtInvoices() {
    return ASMS.Store.getAll('invoices').filter(i => i.status !== 'paid');
  }

  // ─── Calculations ────────────────────────────────────
  function calcAgingReport() {
    const unpaid = getDebtInvoices();
    const buckets = { 'current': { amount: 0, count: 0 }, '1-30': { amount: 0, count: 0 }, '31-60': { amount: 0, count: 0 }, '61-90': { amount: 0, count: 0 }, '>90': { amount: 0, count: 0 } };

    unpaid.forEach(inv => {
      const days = getDaysOverdue(inv.dueDate);
      const bucket = getAgingBucket(days);
      buckets[bucket].amount += inv.amount || 0;
      buckets[bucket].count += 1;
    });

    return buckets;
  }

  function calcStats() {
    const unpaid = getDebtInvoices();
    const totalDebt = unpaid.reduce((s, i) => s + (i.amount || 0), 0);

    // Collected this month
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    const paidInvoices = ASMS.Store.getAll('invoices').filter(i => {
      if (i.status !== 'paid' || !i.paidDate) return false;
      const pd = new Date(i.paidDate);
      return pd.getMonth() === thisMonth && pd.getFullYear() === thisYear;
    });
    const collectedThisMonth = paidInvoices.reduce((s, i) => s + (i.amount || 0), 0);

    // Overdue total
    const overdueTotal = unpaid.filter(i => getDaysOverdue(i.dueDate) > 0).reduce((s, i) => s + (i.amount || 0), 0);

    return { totalDebt, collectedThisMonth, overdueTotal };
  }

  function getFilteredDebtList() {
    let invoices = getDebtInvoices();

    if (filters.customer) {
      invoices = invoices.filter(i => i.customerId === filters.customer);
    }
    if (filters.aging) {
      invoices = invoices.filter(i => getAgingBucket(getDaysOverdue(i.dueDate)) === filters.aging);
    }
    if (filters.status) {
      if (filters.status === 'overdue') {
        invoices = invoices.filter(i => getDaysOverdue(i.dueDate) > 0);
      } else if (filters.status === 'pending') {
        invoices = invoices.filter(i => getDaysOverdue(i.dueDate) <= 0);
      } else {
        invoices = invoices.filter(i => i.status === filters.status);
      }
    }

    // Sort
    invoices.sort((a, b) => {
      let va, vb;
      if (sortCol === 'customerName') {
        va = getCustomerName(a.customerId);
        vb = getCustomerName(b.customerId);
      } else if (sortCol === 'daysOverdue') {
        va = getDaysOverdue(a.dueDate);
        vb = getDaysOverdue(b.dueDate);
      } else if (sortCol === 'amount') {
        va = a.amount || 0;
        vb = b.amount || 0;
      } else {
        va = a[sortCol] || '';
        vb = b[sortCol] || '';
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return invoices;
  }

  // ─── RENDER ──────────────────────────────────────────
  function render() {
    const aging = calcAgingReport();
    const stats = calcStats();
    const customers = ASMS.Store.getAll('customers');
    const debtList = getFilteredDebtList();
    const agingBuckets = ['current', '1-30', '31-60', '61-90', '>90'];
    const agingCardClasses = ['aging-card--current', 'aging-card--30', 'aging-card--60', 'aging-card--90', 'aging-card--over'];

    return `
      <div class="page-header">
        <div>
          <h1 class="page-header__title">Quản lý Công nợ</h1>
          <p class="page-header__subtitle">Theo dõi và thu hồi công nợ khách hàng</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--secondary btn--sm" id="btn-export-debt"><i data-lucide="download" style="width:14px;height:14px"></i> Xuất Excel</button>
        </div>
      </div>

      <!-- Aging Report Cards -->
      <div class="aging-report">
        ${agingBuckets.map((bucket, i) => `
          <div class="aging-card ${agingCardClasses[i]}" data-aging-filter="${bucket}" style="cursor:pointer;">
            <div class="aging-card__period">${getAgingLabel(bucket)}</div>
            <div class="aging-card__amount">${formatCurrency(aging[bucket].amount)}</div>
            <div class="aging-card__count">${aging[bucket].count} hóa đơn</div>
          </div>
        `).join('')}
      </div>

      <!-- Stat cards -->
      <div class="finance-summary">
        <div class="stat-card stat-card--warning">
          <div class="stat-card__icon"><i data-lucide="wallet"></i></div>
          <div class="stat-card__value" id="debt-total">${formatCurrency(stats.totalDebt)}</div>
          <div class="stat-card__label">Tổng công nợ</div>
        </div>
        <div class="stat-card stat-card--success">
          <div class="stat-card__icon"><i data-lucide="badge-check"></i></div>
          <div class="stat-card__value" id="debt-collected">${formatCurrency(stats.collectedThisMonth)}</div>
          <div class="stat-card__label">Đã thu tháng này</div>
        </div>
        <div class="stat-card stat-card--danger">
          <div class="stat-card__icon"><i data-lucide="alert-circle"></i></div>
          <div class="stat-card__value" id="debt-overdue">${formatCurrency(stats.overdueTotal)}</div>
          <div class="stat-card__label">Quá hạn cần thu</div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar" style="margin-bottom: var(--space-4);">
        <div class="filter-group">
          <label class="form-label">Khách hàng</label>
          <select class="form-select" id="debt-filter-customer">
            <option value="">Tất cả</option>
            ${customers.map(c => `<option value="${c.id}" ${filters.customer === c.id ? 'selected' : ''}>${escapeHtml(c.companyName||c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <label class="form-label">Nhóm tuổi nợ</label>
          <select class="form-select" id="debt-filter-aging">
            <option value="">Tất cả</option>
            ${agingBuckets.map(b => `<option value="${b}" ${filters.aging === b ? 'selected' : ''}>${getAgingLabel(b)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <label class="form-label">Trạng thái</label>
          <select class="form-select" id="debt-filter-status">
            <option value="">Tất cả</option>
            <option value="pending" ${filters.status === 'pending' ? 'selected' : ''}>Chưa đến hạn</option>
            <option value="overdue" ${filters.status === 'overdue' ? 'selected' : ''}>Quá hạn</option>
            <option value="partial" ${filters.status === 'partial' ? 'selected' : ''}>Thanh toán 1 phần</option>
          </select>
        </div>
      </div>

      <!-- Data Table -->
      <div class="card" style="margin-bottom:var(--space-4);">
        <table class="data-table" id="debt-table">
          <thead>
            <tr>
              <th class="sortable" data-col="id">Mã HĐ</th>
              <th class="sortable" data-col="customerName">Khách hàng</th>
              <th class="sortable" data-col="amount">Số tiền</th>
              <th class="sortable" data-col="issueDate">Ngày phát hành</th>
              <th class="sortable" data-col="dueDate">Hạn thanh toán</th>
              <th class="sortable" data-col="daysOverdue">Số ngày</th>
              <th>Trạng thái</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            ${debtList.length === 0
              ? `<tr><td colspan="8" class="empty-state" style="padding:var(--space-8);"><div class="empty-state__icon"><i data-lucide="check-circle"></i></div><div class="empty-state__title">Không có công nợ</div><div class="empty-state__text">Tất cả hóa đơn đã được thanh toán</div></td></tr>`
              : debtList.map(inv => {
                const days = getDaysOverdue(inv.dueDate);
                const bucket = getAgingBucket(days);
                const rowStyle = getAgingRowStyle(days);
                const daysLabel = days > 0
                  ? `<span style="color:${getAgingColor(bucket)};font-weight:600;">+${days} ngày</span>`
                  : days === 0
                    ? `<span style="color:var(--color-warning);font-weight:600;">Hôm nay</span>`
                    : `<span style="color:var(--color-success);">Còn ${Math.abs(days)} ngày</span>`;
                const statusDisplay = days > 0
                  ? `<span class="badge badge--dot badge--danger">Quá hạn</span>`
                  : inv.status === 'partial'
                    ? `<span class="badge badge--dot badge--warning">1 phần</span>`
                    : `<span class="badge badge--dot badge--info">Chờ thanh toán</span>`;

                return `
                  <tr style="${rowStyle}">
                    <td><strong>${escapeHtml(inv.id)}</strong></td>
                    <td>${escapeHtml(getCustomerName(inv.customerId))}</td>
                    <td style="text-align:right;font-weight:600;">${formatCurrency(inv.amount)}</td>
                    <td>${formatDate(inv.issueDate)}</td>
                    <td>${formatDate(inv.dueDate)}</td>
                    <td>${daysLabel}</td>
                    <td>${statusDisplay}</td>
                    <td>
                      ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--primary btn--sm" data-record-payment="${inv.id}">
                        <i data-lucide="banknote" style="width:14px;height:14px"></i> Thu tiền
                      </button>` : '<span style="color:var(--color-text-tertiary);font-size:0.75rem;">—</span>'}
                    </td>
                  </tr>
                `;
              }).join('')
            }
          </tbody>
        </table>
      </div>

      <!-- Charts -->
      <div class="finance-chart-row">
        <div class="card">
          <h3 style="margin-bottom:var(--space-3);">Phân bổ tuổi nợ</h3>
          <div class="chart-container" style="height:300px;">
            <canvas id="aging-bar-chart"></canvas>
          </div>
        </div>
        <div class="card">
          <h3 style="margin-bottom:var(--space-3);">Xu hướng công nợ</h3>
          <div class="chart-container" style="height:300px;">
            <canvas id="debt-trend-chart"></canvas>
          </div>
        </div>
      </div>
    `;
  }

  // ─── Payment Modal ───────────────────────────────────
  function showPaymentModal(invoiceId) {
    const invoice = ASMS.Store.getById('invoices', invoiceId);
    if (!invoice) {
      showNotification('Không tìm thấy hóa đơn', 'error');
      return;
    }
    const custName = getCustomerName(invoice.customerId);
    const today = new Date().toISOString().split('T')[0];

    const content = `
      <div style="background:var(--color-bg-tertiary);border-radius:var(--radius-md);padding:var(--space-4);margin-bottom:var(--space-4);">
        <div style="display:flex;justify-content:space-between;margin-bottom:var(--space-2);">
          <span style="color:var(--color-text-secondary);">Hóa đơn:</span>
          <strong>${escapeHtml(invoiceId)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:var(--space-2);">
          <span style="color:var(--color-text-secondary);">Khách hàng:</span>
          <strong>${escapeHtml(custName)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:var(--space-2);">
          <span style="color:var(--color-text-secondary);">Số tiền hóa đơn:</span>
          <strong style="color:var(--color-danger);">${formatCurrency(invoice.amount)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span style="color:var(--color-text-secondary);">Hạn thanh toán:</span>
          <strong>${formatDate(invoice.dueDate)}</strong>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Ngày thanh toán <span style="color:var(--color-danger)">*</span></label>
        <input class="form-input" id="pay-date" type="date" value="${today}" required>
      </div>
      <div class="form-group">
        <label class="form-label">Số tiền thanh toán (VND) <span style="color:var(--color-danger)">*</span></label>
        <input class="form-input" id="pay-amount" type="number" min="0" max="${invoice.amount}" value="${invoice.amount}" required>
        <div style="display:flex;gap:var(--space-2);margin-top:var(--space-2);">
          <button class="btn btn--secondary btn--sm pay-preset" data-amount="${invoice.amount}" type="button">Toàn bộ</button>
          <button class="btn btn--secondary btn--sm pay-preset" data-amount="${Math.round(invoice.amount / 2)}" type="button">50%</button>
          <button class="btn btn--secondary btn--sm pay-preset" data-amount="${Math.round(invoice.amount / 4)}" type="button">25%</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Ghi chú</label>
        <textarea class="form-textarea" id="pay-notes" rows="3" placeholder="Ghi chú thanh toán..."></textarea>
      </div>
    `;

    const modal = createModal({
      title: 'Ghi nhận thanh toán',
      content,
      saveText: 'Xác nhận thanh toán',
      onSave: (overlay, hide) => {
        const payDate = overlay.querySelector('#pay-date').value;
        const payAmount = parseInt(overlay.querySelector('#pay-amount').value, 10);
        const notes = overlay.querySelector('#pay-notes').value.trim();

        if (!payDate || !payAmount || payAmount <= 0) {
          showNotification('Vui lòng điền đầy đủ thông tin thanh toán', 'warning');
          return;
        }

        if (payAmount > invoice.amount) {
          showNotification('Số tiền thanh toán không thể lớn hơn số tiền hóa đơn', 'warning');
          return;
        }

        // Determine new status
        const isFullPayment = payAmount >= invoice.amount;
        const newStatus = isFullPayment ? 'paid' : 'partial';

        // Update invoice
        const updates = {
          status: newStatus,
          paidDate: payDate,
          paidAmount: payAmount
        };
        if (notes) updates.paymentNotes = notes;

        ASMS.Store.update('invoices', invoiceId, updates);

        // Record payment entry
        ASMS.Store.add('payments', {
          invoiceId: invoiceId,
          customerId: invoice.customerId,
          amount: payAmount,
          paymentDate: payDate,
          type: isFullPayment ? 'full' : 'partial',
          notes: notes
        });

        // Log
        const logMsg = isFullPayment
          ? `Thu đủ ${formatCurrency(payAmount)} cho hóa đơn ${invoiceId} - ${custName}`
          : `Thu 1 phần ${formatCurrency(payAmount)}/${formatCurrency(invoice.amount)} cho hóa đơn ${invoiceId} - ${custName}`;
        ASMS.ActivityLog.log('Ghi nhận thanh toán', 'debt', logMsg, invoiceId);

        showNotification(isFullPayment ? 'Đã ghi nhận thanh toán đầy đủ!' : 'Đã ghi nhận thanh toán một phần!', 'success');

        hide();
        refreshPage();
      }
    });

    const overlay = modal.show();

    // Preset buttons
    overlay.querySelectorAll('.pay-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        overlay.querySelector('#pay-amount').value = btn.dataset.amount;
      });
    });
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

  function renderAgingChart() {
    const canvas = document.getElementById('aging-bar-chart');
    if (!canvas) return;
    if (charts.agingBar) { charts.agingBar.destroy(); charts.agingBar = null; }

    const aging = calcAgingReport();
    const buckets = ['current', '1-30', '31-60', '61-90', '>90'];
    const labels = buckets.map(b => getAgingLabel(b));
    const data = buckets.map(b => aging[b].amount);
    const counts = buckets.map(b => aging[b].count);
    const colors = ['#3fb950', '#58a6ff', '#d29922', '#f0883e', '#f85149'];

    const style = getComputedStyle(document.documentElement);

    charts.agingBar = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Công nợ',
          data,
          backgroundColor: colors.map(c => c + 'CC'),
          borderColor: colors,
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => {
                const idx = ctx.dataIndex;
                return `${formatCurrency(ctx.raw)} (${counts[idx]} hóa đơn)`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              callback: v => formatCurrency(v),
              color: style.getPropertyValue('--color-text-tertiary').trim() || '#6e7681'
            },
            grid: { color: style.getPropertyValue('--color-border-light').trim() || '#21262d' }
          },
          y: {
            ticks: { color: style.getPropertyValue('--color-text-secondary').trim() || '#8b949e' },
            grid: { display: false }
          }
        }
      }
    });
  }

  function renderTrendChart() {
    const canvas = document.getElementById('debt-trend-chart');
    if (!canvas) return;
    if (charts.trendLine) { charts.trendLine.destroy(); charts.trendLine = null; }

    const invoices = ASMS.Store.getAll('invoices');
    const now = new Date();
    const year = now.getFullYear();

    // Monthly debt outstanding (invoices issued but not paid, cumulated)
    const monthlyDebt = Array(12).fill(0);
    const monthlyCollected = Array(12).fill(0);

    invoices.forEach(inv => {
      const issueD = new Date(inv.issueDate);
      if (issueD.getFullYear() === year) {
        // For each month from issue month onwards, add to debt
        for (let m = issueD.getMonth(); m < 12; m++) {
          monthlyDebt[m] += inv.amount || 0;
        }
      }
      if (inv.status === 'paid' && inv.paidDate) {
        const paidD = new Date(inv.paidDate);
        if (paidD.getFullYear() === year) {
          // Remove from debt from paid month onwards
          for (let m = paidD.getMonth(); m < 12; m++) {
            monthlyCollected[m] += inv.amount || 0;
          }
        }
      }
    });

    const outstanding = monthlyDebt.map((d, i) => d - monthlyCollected[i]);
    const labels = Array.from({ length: 12 }, (_, i) => 'T' + (i + 1));

    const style = getComputedStyle(document.documentElement);

    charts.trendLine = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Công nợ tồn',
          data: outstanding,
          borderColor: '#f0883e',
          backgroundColor: '#f0883e20',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#f0883e',
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => 'Công nợ: ' + formatCurrency(ctx.raw)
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

  // ─── Refresh ─────────────────────────────────────────
  function refreshPage() {
    const mainContent = document.getElementById('app-content');
    if (mainContent) {
      mainContent.innerHTML = render();
      init();
    }
  }

  // ─── INIT ────────────────────────────────────────────
  function init() {
    if (window.lucide) lucide.createIcons();

    // Filter events
    document.getElementById('debt-filter-customer')?.addEventListener('change', e => {
      filters.customer = e.target.value;
      refreshPage();
    });
    document.getElementById('debt-filter-aging')?.addEventListener('change', e => {
      filters.aging = e.target.value;
      refreshPage();
    });
    document.getElementById('debt-filter-status')?.addEventListener('change', e => {
      filters.status = e.target.value;
      refreshPage();
    });

    // Aging card click to filter
    document.querySelectorAll('[data-aging-filter]').forEach(card => {
      card.addEventListener('click', () => {
        const bucket = card.dataset.agingFilter;
        filters.aging = filters.aging === bucket ? '' : bucket;
        // Update select
        const select = document.getElementById('debt-filter-aging');
        if (select) select.value = filters.aging;
        refreshPage();
      });
    });

    // Payment buttons
    document.querySelectorAll('[data-record-payment]').forEach(btn => {
      btn.addEventListener('click', () => {
        showPaymentModal(btn.dataset.recordPayment);
      });
    });

    // Sort
    document.querySelectorAll('#debt-table .sortable').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (sortCol === col) {
          sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          sortCol = col;
          sortDir = 'asc';
        }
        refreshPage();
      });
    });

    // Export
    document.getElementById('btn-export-debt')?.addEventListener('click', () => {
      const data = getFilteredDebtList().map(inv => ({
        ...inv,
        customerName: getCustomerName(inv.customerId),
        daysOverdue: getDaysOverdue(inv.dueDate)
      }));
      exportToExcel(data, [
        { label: 'Mã HĐ', key: 'id' },
        { label: 'Khách hàng', key: 'customerName' },
        { label: 'Số tiền', key: 'amount' },
        { label: 'Ngày phát hành', value: i => formatDate(i.issueDate) },
        { label: 'Hạn thanh toán', value: i => formatDate(i.dueDate) },
        { label: 'Số ngày quá hạn', key: 'daysOverdue' },
        { label: 'Trạng thái', key: 'status' }
      ], 'CongNo');
    });

    // Render charts
    renderAgingChart();
    renderTrendChart();
  }

  // ─── DESTROY ─────────────────────────────────────────
  function destroy() {
    destroyCharts();
    filters = { customer: '', aging: '', status: '' };
    sortCol = 'dueDate';
    sortDir = 'asc';
  }

  return { render, init, destroy };
})();
