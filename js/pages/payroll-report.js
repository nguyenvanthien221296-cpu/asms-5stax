/* ========================================
   ASMS - Payroll Report
   Báo cáo tổng hợp quỹ lương
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.PayrollReport = {
  _currentMonth: new Date().getMonth() + 1,
  _currentYear: new Date().getFullYear(),

  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Báo Cáo Lương</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Tổng hợp chi phí nhân công và phúc lợi</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--secondary" id="report-export-btn">
            <i data-lucide="download"></i> Xuất Excel
          </button>
        </div>
      </div>

      <div class="page-content">
        <!-- Month/Year Selector -->
        <div class="filter-bar" style="margin-bottom:24px;">
          <div class="filter-group">
            <select class="form-select" id="report-month" style="width:120px;">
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
            <select class="form-select" id="report-year" style="width:100px;">
              <option value="2025">2025</option>
              <option value="2026" selected>2026</option>
            </select>
            <button class="btn btn--primary btn--sm" id="report-load-btn">
              <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i> Cập nhật
            </button>
          </div>
        </div>

        <!-- Summary Cards -->
        <div class="stats-grid stats-grid--4" id="report-summary-cards"></div>

        <!-- Breakdown by Position -->
        <div style="margin-top:32px;">
          <h3 style="margin-bottom:16px;">📊 Breakdown theo Chức vụ</h3>
          <div class="table-container" id="report-position-table">
            <p style="text-align:center;padding:40px;color:var(--text-muted);">Nhấn "Cập nhật" để tải báo cáo</p>
          </div>
        </div>

        <!-- Breakdown by Department -->
        <div style="margin-top:32px;">
          <h3 style="margin-bottom:16px;">🏢 Breakdown theo Phòng ban</h3>
          <div class="table-container" id="report-dept-table"></div>
        </div>

        <!-- Benefits Summary -->
        <div style="margin-top:32px;">
          <h3 style="margin-bottom:16px;">🎁 Tổng hợp Phúc lợi</h3>
          <div class="table-container" id="report-benefit-table"></div>
        </div>
      </div>
    `;
  },

  init() {
    document.getElementById('report-month')?.addEventListener('change', (e) => {
      this._currentMonth = parseInt(e.target.value);
    });
    document.getElementById('report-year')?.addEventListener('change', (e) => {
      this._currentYear = parseInt(e.target.value);
    });
    document.getElementById('report-load-btn')?.addEventListener('click', () => this._loadReport());
    document.getElementById('report-export-btn')?.addEventListener('click', () => this._exportReport());
  },

  _loadReport() {
    this._renderSummary();
    this._renderPositionBreakdown();
    this._renderDepartmentBreakdown();
    this._renderBenefitSummary();
  },

  _renderSummary() {
    const summary = ASMS.PayrollCalculator.calculatePayrollSummary(this._currentMonth, this._currentYear);
    const container = document.getElementById('report-summary-cards');

    const cards = `
      <div class="stat-card">
        <div class="stat-card__label">Nhân viên</div>
        <div class="stat-card__value">${summary.totalEmployees}</div>
        <div class="stat-card__detail">người</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">Tổng lương phát</div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(summary.totalGrossSalary)}</div>
        <div class="stat-card__detail">${ASMS.Utils.formatCurrency(Math.round(summary.totalGrossSalary / summary.totalEmployees))}/người</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">Chi phí phúc lợi</div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(summary.totalBenefitCost)}</div>
        <div class="stat-card__detail">${ASMS.Utils.formatCurrency(Math.round(summary.totalBenefitCost / summary.totalEmployees))}/người</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">Tổng chi phí HR</div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(summary.totalGrossSalary + summary.totalBenefitCost)}</div>
        <div class="stat-card__detail">Lương + Phúc lợi</div>
      </div>
    `;

    container.innerHTML = cards;
  },

  _renderPositionBreakdown() {
    const report = ASMS.PayrollCalculator.generatePayrollReport(this._currentMonth, this._currentYear, 'position');
    const container = document.getElementById('report-position-table');

    if (!report.rows || report.rows.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px;">Không có dữ liệu</p>';
      return;
    }

    const rows = report.rows.map(row => `
      <tr>
        <td><strong>${row.position}</strong></td>
        <td style="text-align:right;">${row.count}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.avgBaseSalary)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalBaseSalary)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalAllowances)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalSocialInsurance + row.totalIncomeTax)}</td>
      </tr>
    `).join('');

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Chức vụ</th>
            <th style="text-align:right;">Số người</th>
            <th style="text-align:right;">TB lương CB</th>
            <th style="text-align:right;">Tổng lương CB</th>
            <th style="text-align:right;">Phụ cấp</th>
            <th style="text-align:right;">Khấu trừ</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  },

  _renderDepartmentBreakdown() {
    const report = ASMS.PayrollCalculator.generatePayrollReport(this._currentMonth, this._currentYear, 'department');
    const container = document.getElementById('report-dept-table');

    if (!report.rows || report.rows.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px;">Không có dữ liệu</p>';
      return;
    }

    const rows = report.rows.map(row => `
      <tr>
        <td><strong>${row.department}</strong></td>
        <td style="text-align:right;">${row.count}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalBaseSalary)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalAllowances)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalSocialInsurance)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalIncomeTax)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalNetSalary)}</td>
      </tr>
    `).join('');

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Phòng ban</th>
            <th style="text-align:right;">Số người</th>
            <th style="text-align:right;">Tổng lương CB</th>
            <th style="text-align:right;">Phụ cấp</th>
            <th style="text-align:right;">BHXH</th>
            <th style="text-align:right;">Thuế</th>
            <th style="text-align:right;">Thực lãnh</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  },

  _renderBenefitSummary() {
    const report = ASMS.PayrollCalculator.generatePayrollReport(this._currentMonth, this._currentYear, 'benefit');
    const container = document.getElementById('report-benefit-table');

    if (!report.rows || report.rows.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px;">Không có dữ liệu phúc lợi</p>';
      return;
    }

    const rows = report.rows.map(row => `
      <tr>
        <td><strong>${row.name}</strong></td>
        <td style="font-size:0.8rem;color:var(--text-secondary);">${row.category}</td>
        <td style="text-align:right;">${row.enrolledCount}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(row.totalCost)}</td>
      </tr>
    `).join('');

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Phúc lợi</th>
            <th>Loại</th>
            <th style="text-align:right;">Số người dùng</th>
            <th style="text-align:right;">Tổng chi phí</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  },

  _exportReport() {
    const summary = ASMS.PayrollCalculator.calculatePayrollSummary(this._currentMonth, this._currentYear);
    const positionReport = ASMS.PayrollCalculator.generatePayrollReport(this._currentMonth, this._currentYear, 'position');
    const deptReport = ASMS.PayrollCalculator.generatePayrollReport(this._currentMonth, this._currentYear, 'department');

    const wb = XLSX.utils.book_new();

    // Sheet 1: Summary
    const summaryData = [
      ['BÁO CÁO LƯƠNG THÁNG ' + this._currentMonth + '/' + this._currentYear],
      [],
      ['Tổng nhân viên', summary.totalEmployees],
      ['Tổng lương phát', summary.totalGrossSalary],
      ['BHXH', summary.totalSocialInsurance],
      ['Thuế', summary.totalIncomeTax],
      ['Tổng thực lãnh', summary.totalNetSalary],
      ['Chi phí phúc lợi', summary.totalBenefitCost],
      ['Tổng chi phí HR', summary.totalGrossSalary + summary.totalBenefitCost]
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, ws1, 'Tóm tắt');

    // Sheet 2: By Position
    if (positionReport.rows) {
      const posData = [['Chức vụ', 'Số người', 'Tổng lương CB', 'Phụ cấp', 'Khấu trừ']];
      positionReport.rows.forEach(row => {
        posData.push([row.position, row.count, row.totalBaseSalary, row.totalAllowances, row.totalSocialInsurance + row.totalIncomeTax]);
      });
      const ws2 = XLSX.utils.aoa_to_sheet(posData);
      XLSX.utils.book_append_sheet(wb, ws2, 'Theo chức vụ');
    }

    // Sheet 3: By Department
    if (deptReport.rows) {
      const deptData = [['Phòng ban', 'Số người', 'Tổng lương', 'Phụ cấp', 'BHXH', 'Thuế', 'Thực lãnh']];
      deptReport.rows.forEach(row => {
        deptData.push([row.department, row.count, row.totalBaseSalary, row.totalAllowances, row.totalSocialInsurance, row.totalIncomeTax, row.totalNetSalary]);
      });
      const ws3 = XLSX.utils.aoa_to_sheet(deptData);
      XLSX.utils.book_append_sheet(wb, ws3, 'Theo phòng ban');
    }

    XLSX.writeFile(wb, `Báo cáo lương T${this._currentMonth}-${this._currentYear}.xlsx`);
    ASMS.Utils.showNotification('Đã xuất báo cáo!', 'success');
  }
};
