/* ========================================
   ASMS - Payroll History & Audit
   Lịch sử tính lương và phê duyệt
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.PayrollHistory = {
  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Lịch Sử Lương</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Audit trail và quản lý phê duyệt bảng lương</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--primary" id="history-calculate-btn">
            <i data-lucide="calculator"></i> Tính lương tháng này
          </button>
        </div>
      </div>

      <div class="page-content">
        <!-- Filter Bar -->
        <div class="filter-bar" style="margin-bottom:24px;">
          <div class="filter-group">
            <select class="form-select" id="history-month" style="width:120px;">
              <option value="1">Tháng 1</option>
              <option value="2">Tháng 2</option>
              <option value="3">Tháng 3</option>
              <option value="4">Tháng 4</option>
              <option value="5" selected>Tháng 5</option>
              <option value="6">Tháng 6</option>
              <option value="7">Tháng 7</option>
              <option value="8">Tháng 8</option>
              <option value="9">Tháng 9</option>
              <option value="10">Tháng 10</option>
              <option value="11">Tháng 11</option>
              <option value="12">Tháng 12</option>
            </select>
            <select class="form-select" id="history-year" style="width:100px;">
              <option value="2025">2025</option>
              <option value="2026" selected>2026</option>
            </select>
            <select class="form-select" id="history-status" style="width:120px;">
              <option value="">Tất cả trạng thái</option>
              <option value="draft">📝 Nháp</option>
              <option value="calculated">✅ Đã tính</option>
              <option value="approved">👍 Đã duyệt</option>
              <option value="paid">💳 Đã thanh toán</option>
            </select>
            <button class="btn btn--primary btn--sm" id="history-load-btn">
              <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i> Tải
            </button>
          </div>
        </div>

        <!-- Payroll Records Table -->
        <div class="table-container" id="history-table-container">
          <p style="text-align:center;padding:40px;color:var(--text-muted);">Nhấn "Tải" để xem lịch sử lương</p>
        </div>
      </div>
    `;
  },

  init() {
    document.getElementById('history-load-btn')?.addEventListener('click', () => this._loadHistory());
    document.getElementById('history-calculate-btn')?.addEventListener('click', () => this._calculateAllPayrolls());
  },

  _loadHistory() {
    const month = parseInt(document.getElementById('history-month').value);
    const year = parseInt(document.getElementById('history-year').value);
    const statusFilter = document.getElementById('history-status').value;

    let records = ASMS.Store.getAll('payrollRecords');

    // Filter by month/year
    records = records.filter(r => r.month === month && r.year === year);

    // Filter by status
    if (statusFilter) {
      records = records.filter(r => r.status === statusFilter);
    }

    // Sort by employee
    records.sort((a, b) => a.employeeId.localeCompare(b.employeeId));

    this._renderTable(records, month, year);
  },

  _renderTable(records, month, year) {
    const container = document.getElementById('history-table-container');

    if (!records || records.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px;color:var(--text-muted);">Không có dữ liệu</p>';
      return;
    }

    const rows = records.map(rec => {
      const emp = ASMS.Store.getById('employees', rec.employeeId);
      const statusIcon = rec.status === 'draft' ? '📝' : rec.status === 'calculated' ? '✅' : rec.status === 'approved' ? '👍' : '💳';
      const statusLabel = rec.status === 'draft' ? 'Nháp' : rec.status === 'calculated' ? 'Đã tính' : rec.status === 'approved' ? 'Đã duyệt' : 'Đã thanh toán';

      return `
        <tr>
          <td>${emp?.fullName || rec.employeeId}</td>
          <td style="text-align:right;">${ASMS.Utils.formatCurrency(rec.baseSalary)}</td>
          <td style="text-align:right;">${ASMS.Utils.formatCurrency(Object.values(rec.allowances || {}).reduce((s, v) => s + v, 0))}</td>
          <td style="text-align:right;">${ASMS.Utils.formatCurrency(rec.socialInsurance)}</td>
          <td style="text-align:right;">${ASMS.Utils.formatCurrency(rec.taxes)}</td>
          <td style="text-align:right;"><strong>${ASMS.Utils.formatCurrency(rec.netSalary)}</strong></td>
          <td><span style="padding:3px 8px;border-radius:3px;font-size:0.75rem;background:var(--color-bg-tertiary);color:var(--color-text-secondary);">${statusIcon} ${statusLabel}</span></td>
          <td>
            ${rec.status === 'calculated' ? `<button class="btn btn--sm btn--primary history-approve-btn" data-id="${rec.id}">Duyệt</button>` : ''}
            ${rec.status === 'approved' ? `<button class="btn btn--sm btn--success history-mark-paid-btn" data-id="${rec.id}">Thanh toán</button>` : ''}
            <button class="btn btn--sm btn--secondary history-view-btn" data-id="${rec.id}">Xem</button>
          </td>
        </tr>
      `;
    }).join('');

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Nhân viên</th>
            <th style="text-align:right;">Lương CB</th>
            <th style="text-align:right;">Phụ cấp</th>
            <th style="text-align:right;">BHXH</th>
            <th style="text-align:right;">Thuế</th>
            <th style="text-align:right;">Thực lãnh</th>
            <th>Trạng thái</th>
            <th style="text-align:right;">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;

    container.querySelectorAll('.history-approve-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ASMS.Store.update('payrollRecords', btn.dataset.id, { status: 'approved' });
        this._loadHistory();
        ASMS.Utils.showNotification('Đã duyệt bảng lương!', 'success');
      });
    });

    container.querySelectorAll('.history-mark-paid-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ASMS.Store.update('payrollRecords', btn.dataset.id, { status: 'paid', paidDate: new Date().toISOString().split('T')[0] });
        this._loadHistory();
        ASMS.Utils.showNotification('Đã đánh dấu thanh toán!', 'success');
      });
    });

    container.querySelectorAll('.history-view-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const record = ASMS.Store.getById('payrollRecords', btn.dataset.id);
        const emp = ASMS.Store.getById('employees', record.employeeId);
        alert(`Thông tin lương của ${emp?.fullName}\n\nLương cơ bản: ${ASMS.Utils.formatCurrency(record.baseSalary)}\nThực lãnh: ${ASMS.Utils.formatCurrency(record.netSalary)}\nTrạng thái: ${record.status}`);
      });
    });
  },

  _calculateAllPayrolls() {
    const month = parseInt(document.getElementById('history-month').value);
    const year = parseInt(document.getElementById('history-year').value);

    const employees = ASMS.Store.getAll('employees');
    let count = 0;

    employees.forEach(emp => {
      if (emp.status === 'active' || emp.status === 'on_leave') {
        const result = ASMS.PayrollCalculator.savePayrollRecord(emp.id, month, year);
        if (result) count++;
      }
    });

    ASMS.Utils.showNotification(`Đã tính lương cho ${count} nhân viên!`, 'success');
    this._loadHistory();
  }
};
