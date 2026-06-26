/* ========================================
   ASMS - Risk Assessment Page
   Customer risk evaluation & management
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Risk = {
  _radarChart: null,
  _selectedCustomers: [],

  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Đánh giá Rủi ro Khách hàng</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Phân tích và quản lý rủi ro tín dụng khách hàng</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--secondary" id="risk-import-btn">
            <i data-lucide="upload"></i> Nhập Excel
          </button>
          <input type="file" id="risk-import-file" accept=".xlsx,.xls" style="display:none;">
          <button class="btn btn--secondary" id="risk-export-btn">
            <i data-lucide="download"></i> Xuất báo cáo
          </button>
        </div>
      </div>

      <div class="page-content">
        <!-- Risk Summary Cards -->
        <div class="stats-grid stats-grid--3" id="risk-stats"></div>

        <!-- Filter Bar -->
        <div class="filter-bar" style="margin-top: 24px;">
          <div class="filter-group">
            <div class="search-box">
              <i data-lucide="search" style="width:16px;height:16px;color:var(--text-muted);"></i>
              <input type="text" class="form-input" placeholder="Tìm khách hàng..." id="risk-search">
            </div>
          </div>
          <div class="filter-group">
            <select class="form-select" id="risk-level-filter">
              <option value="">Tất cả mức rủi ro</option>
              <option value="low">Rủi ro thấp</option>
              <option value="medium">Rủi ro trung bình</option>
              <option value="high">Rủi ro cao</option>
            </select>
          </div>
        </div>

        <!-- Risk Data Table -->
        <div class="table-container" style="margin-top: 16px;">
          <table class="data-table" id="risk-table">
            <thead>
              <tr>
                <th><input type="checkbox" id="risk-select-all"></th>
                <th data-sort="customerName">Khách hàng</th>
                <th data-sort="latePaymentRate">Tỷ lệ trả trễ (%)</th>
                <th data-sort="avgDaysOverdue">Ngày nợ TB</th>
                <th data-sort="overdueToRevenueRatio">Nợ quá hạn/DT (%)</th>
                <th data-sort="issueFrequency">Tần suất vấn đề</th>
                <th data-sort="creditScore">Điểm tín dụng</th>
                <th>Mức rủi ro</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody id="risk-table-body"></tbody>
          </table>
        </div>

        <!-- Radar Chart Section -->
        <div style="margin-top: 32px;">
          <h3 style="margin-bottom: 16px;"><i data-lucide="radar" style="width:20px;height:20px;vertical-align:middle;"></i> So sánh chỉ số rủi ro</h3>
          <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:12px;">
            Chọn khách hàng từ bảng trên để so sánh trên biểu đồ radar
          </p>
          <div class="chart-container" style="max-width: 600px; margin: 0 auto;">
            <canvas id="risk-radar-chart"></canvas>
          </div>
          <div id="risk-radar-empty" class="empty-state" style="display:none;">
            <div class="empty-state__icon"><i data-lucide="mouse-pointer-click"></i></div>
            <p class="empty-state__text">Chọn ít nhất 1 khách hàng để hiển thị biểu đồ</p>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    this._selectedCustomers = [];
    this._sortField = 'creditScore';
    this._sortAsc = true;

    this._renderStats();
    this._renderTable();
    this._renderRadarChart();

    // Search
    const searchInput = document.getElementById('risk-search');
    if (searchInput) {
      searchInput.addEventListener('input', ASMS.Utils.debounce(() => this._renderTable(), 300));
    }

    // Level filter
    const levelFilter = document.getElementById('risk-level-filter');
    if (levelFilter) {
      levelFilter.addEventListener('change', () => this._renderTable());
    }

    // Select all
    const selectAll = document.getElementById('risk-select-all');
    if (selectAll) {
      selectAll.addEventListener('change', (e) => {
        const checkboxes = document.querySelectorAll('.risk-row-check');
        checkboxes.forEach(cb => { cb.checked = e.target.checked; });
        if (e.target.checked) {
          this._selectedCustomers = this._getFilteredRisks().map(r => r.customerId);
        } else {
          this._selectedCustomers = [];
        }
        this._renderRadarChart();
      });
    }

    // Sort headers
    document.querySelectorAll('#risk-table th[data-sort]').forEach(th => {
      th.style.cursor = 'pointer';
      th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (this._sortField === field) {
          this._sortAsc = !this._sortAsc;
        } else {
          this._sortField = field;
          this._sortAsc = true;
        }
        this._renderTable();
      });
    });

    // Export
    document.getElementById('risk-export-btn')?.addEventListener('click', () => this._exportToExcel());

    // Import
    document.getElementById('risk-import-btn')?.addEventListener('click', () => {
      document.getElementById('risk-import-file')?.click();
    });
    document.getElementById('risk-import-file')?.addEventListener('change', (e) => this._importFromExcel(e));

    if (window.lucide) lucide.createIcons();
  },

  destroy() {
    if (this._radarChart) {
      this._radarChart.destroy();
      this._radarChart = null;
    }
    this._selectedCustomers = [];
  },

  _getRiskLevelInfo(level) {
    const map = {
      low: { label: 'Thấp', class: 'badge--success', color: '#3fb950', icon: 'shield-check' },
      medium: { label: 'Trung bình', class: 'badge--warning', color: '#d29922', icon: 'shield-alert' },
      high: { label: 'Cao', class: 'badge--danger', color: '#f85149', icon: 'shield-x' }
    };
    return map[level] || map.medium;
  },

  _calculateRiskLevel(creditScore) {
    if (creditScore >= 80) return 'low';
    if (creditScore >= 60) return 'medium';
    return 'high';
  },

  _getScoreColor(score) {
    if (score >= 80) return 'var(--color-success)';
    if (score >= 60) return 'var(--color-warning)';
    return 'var(--color-danger)';
  },

  _renderStats() {
    const risks = ASMS.Store.getAll('risks');
    const low = risks.filter(r => r.riskLevel === 'low').length;
    const medium = risks.filter(r => r.riskLevel === 'medium').length;
    const high = risks.filter(r => r.riskLevel === 'high').length;

    const container = document.getElementById('risk-stats');
    if (!container) return;

    container.innerHTML = `
      <div class="stat-card stat-card--success">
        <div class="stat-card__icon"><i data-lucide="shield-check"></i></div>
        <div class="stat-card__value">${low}</div>
        <div class="stat-card__label">Rủi ro thấp</div>
      </div>
      <div class="stat-card stat-card--warning">
        <div class="stat-card__icon"><i data-lucide="shield-alert"></i></div>
        <div class="stat-card__value">${medium}</div>
        <div class="stat-card__label">Rủi ro trung bình</div>
      </div>
      <div class="stat-card stat-card--danger">
        <div class="stat-card__icon"><i data-lucide="shield-x"></i></div>
        <div class="stat-card__value">${high}</div>
        <div class="stat-card__label">Rủi ro cao</div>
      </div>
    `;
  },

  _getFilteredRisks() {
    let risks = ASMS.Store.getAll('risks');
    const search = document.getElementById('risk-search')?.value?.toLowerCase() || '';
    const levelFilter = document.getElementById('risk-level-filter')?.value || '';

    // Enrich with customer name
    risks = risks.map(r => {
      const customer = ASMS.Store.getById('customers', r.customerId);
      return { ...r, customerName: customer ? (customer.companyName||customer.name) : 'Không xác định' };
    });

    if (search) {
      risks = risks.filter(r => r.customerName.toLowerCase().includes(search));
    }
    if (levelFilter) {
      risks = risks.filter(r => r.riskLevel === levelFilter);
    }

    // Sort
    if (this._sortField) {
      risks.sort((a, b) => {
        let va = a[this._sortField];
        let vb = b[this._sortField];
        if (typeof va === 'string') va = va.toLowerCase();
        if (typeof vb === 'string') vb = vb.toLowerCase();
        if (va < vb) return this._sortAsc ? -1 : 1;
        if (va > vb) return this._sortAsc ? 1 : -1;
        return 0;
      });
    }

    return risks;
  },

  _renderTable() {
    const tbody = document.getElementById('risk-table-body');
    if (!tbody) return;

    const risks = this._getFilteredRisks();

    if (risks.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align:center; padding:40px; color:var(--text-muted);">
            <i data-lucide="search-x" style="width:32px;height:32px;margin-bottom:8px;"></i>
            <p>Không tìm thấy dữ liệu rủi ro</p>
          </td>
        </tr>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    tbody.innerHTML = risks.map(r => {
      const info = this._getRiskLevelInfo(r.riskLevel);
      const isSelected = this._selectedCustomers.includes(r.customerId);
      return `
        <tr>
          <td><input type="checkbox" class="risk-row-check" data-customer-id="${r.customerId}" ${isSelected ? 'checked' : ''}></td>
          <td><strong>${ASMS.Utils.escapeHtml(r.customerName)}</strong></td>
          <td><span style="color:${r.latePaymentRate > 30 ? 'var(--color-danger)' : r.latePaymentRate > 15 ? 'var(--color-warning)' : 'var(--color-success)'}">${r.latePaymentRate}%</span></td>
          <td>${r.avgDaysOverdue} ngày</td>
          <td><span style="color:${r.overdueToRevenueRatio > 20 ? 'var(--color-danger)' : r.overdueToRevenueRatio > 10 ? 'var(--color-warning)' : 'var(--color-success)'}">${r.overdueToRevenueRatio}%</span></td>
          <td>${r.issueFrequency}</td>
          <td><strong style="color:${this._getScoreColor(r.creditScore)}">${r.creditScore}</strong></td>
          <td><span class="badge ${info.class}">${info.label}</span></td>
          <td>
            ${ASMS.Auth.canEdit('customers') ? `<button class="btn btn--sm btn--secondary risk-edit-btn" data-id="${r.id}" title="Sửa đánh giá">
              <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
            </button>` : '<span style="color:var(--color-text-tertiary);font-size:0.75rem;">—</span>'}
          </td>
        </tr>
      `;
    }).join('');

    // Checkbox listeners
    tbody.querySelectorAll('.risk-row-check').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const custId = e.target.dataset.customerId;
        if (e.target.checked) {
          if (!this._selectedCustomers.includes(custId)) this._selectedCustomers.push(custId);
        } else {
          this._selectedCustomers = this._selectedCustomers.filter(id => id !== custId);
        }
        this._renderRadarChart();
      });
    });

    // Edit buttons
    tbody.querySelectorAll('.risk-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => this._showEditModal(btn.dataset.id));
    });

    if (window.lucide) lucide.createIcons();
  },

  _renderRadarChart() {
    const canvas = document.getElementById('risk-radar-chart');
    const emptyState = document.getElementById('risk-radar-empty');
    if (!canvas) return;

    if (this._radarChart) {
      this._radarChart.destroy();
      this._radarChart = null;
    }

    if (this._selectedCustomers.length === 0) {
      canvas.style.display = 'none';
      if (emptyState) emptyState.style.display = '';
      return;
    }

    canvas.style.display = '';
    if (emptyState) emptyState.style.display = 'none';

    const chartColors = ['#58a6ff', '#f85149', '#3fb950', '#d29922', '#a371f7', '#f778ba', '#79c0ff'];
    const datasets = this._selectedCustomers.map((custId, idx) => {
      const risk = ASMS.Store.query('risks', r => r.customerId === custId)[0];
      const customer = ASMS.Store.getById('customers', custId);
      if (!risk) return null;
      const color = chartColors[idx % chartColors.length];
      return {
        label: customer ? (customer.companyName||customer.name) : custId,
        data: [
          risk.latePaymentRate,
          risk.avgDaysOverdue,
          risk.overdueToRevenueRatio,
          risk.issueFrequency * 10,
          100 - risk.creditScore
        ],
        borderColor: color,
        backgroundColor: color + '33',
        pointBackgroundColor: color,
        pointBorderColor: '#fff',
        pointBorderWidth: 1,
        borderWidth: 2
      };
    }).filter(Boolean);

    const ctx = canvas.getContext('2d');
    this._radarChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: ['Tỷ lệ trả trễ', 'Ngày nợ TB', 'Nợ QH/DT', 'Tần suất VĐ', 'Rủi ro tín dụng'],
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim(), padding: 16, font: { size: 12 } }
          }
        },
        scales: {
          r: {
            beginAtZero: true,
            ticks: {
              color: getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim(),
              backdropColor: 'transparent'
            },
            grid: { color: getComputedStyle(document.documentElement).getPropertyValue('--border-primary').trim() },
            pointLabels: {
              color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim(),
              font: { size: 11 }
            }
          }
        }
      }
    });
  },

  _showEditModal(riskId) {
    const risk = ASMS.Store.getById('risks', riskId);
    if (!risk) return;
    const customer = ASMS.Store.getById('customers', risk.customerId);
    const customerName = customer ? (customer.companyName||customer.name) : 'Không xác định';

    const content = `
      <div style="margin-bottom:12px;padding:12px;background:var(--bg-tertiary);border-radius:8px;">
        <strong>${ASMS.Utils.escapeHtml(customerName)}</strong>
        <span class="badge ${this._getRiskLevelInfo(risk.riskLevel).class}" style="margin-left:8px;">${this._getRiskLevelInfo(risk.riskLevel).label}</span>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Tỷ lệ trả trễ (%)</label>
          <input type="number" class="form-input" id="edit-late-rate" value="${risk.latePaymentRate}" min="0" max="100" step="1">
        </div>
        <div class="form-group">
          <label class="form-label">Ngày nợ trung bình</label>
          <input type="number" class="form-input" id="edit-avg-days" value="${risk.avgDaysOverdue}" min="0" step="1">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Nợ quá hạn/Doanh thu (%)</label>
          <input type="number" class="form-input" id="edit-overdue-ratio" value="${risk.overdueToRevenueRatio}" min="0" max="100" step="1">
        </div>
        <div class="form-group">
          <label class="form-label">Tần suất vấn đề</label>
          <input type="number" class="form-input" id="edit-issue-freq" value="${risk.issueFrequency}" min="0" step="1">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Điểm tín dụng (0-100)</label>
          <input type="number" class="form-input" id="edit-credit-score" value="${risk.creditScore}" min="0" max="100" step="1">
          <small style="color:var(--text-muted);">≥80: Thấp | ≥60: Trung bình | &lt;60: Cao</small>
        </div>
        <div class="form-group">
          <label class="form-label">Mức rủi ro (tự tính)</label>
          <div id="edit-risk-level-preview" style="margin-top:8px;">
            <span class="badge ${this._getRiskLevelInfo(risk.riskLevel).class}">${this._getRiskLevelInfo(risk.riskLevel).label}</span>
          </div>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Ghi chú</label>
        <textarea class="form-textarea" id="edit-risk-notes" rows="3">${ASMS.Utils.escapeHtml(risk.notes || '')}</textarea>
      </div>
    `;

    const modal = ASMS.Utils.createModal({
      title: 'Chỉnh sửa Đánh giá Rủi ro',
      content,
      size: 'lg',
      saveText: 'Cập nhật',
      onSave: (overlay, hide) => {
        const lateRate = parseFloat(document.getElementById('edit-late-rate').value) || 0;
        const avgDays = parseFloat(document.getElementById('edit-avg-days').value) || 0;
        const overdueRatio = parseFloat(document.getElementById('edit-overdue-ratio').value) || 0;
        const issueFreq = parseInt(document.getElementById('edit-issue-freq').value) || 0;
        const creditScore = Math.min(100, Math.max(0, parseFloat(document.getElementById('edit-credit-score').value) || 0));
        const notes = document.getElementById('edit-risk-notes').value.trim();
        const riskLevel = this._calculateRiskLevel(creditScore);

        ASMS.Store.update('risks', riskId, {
          latePaymentRate: lateRate,
          avgDaysOverdue: avgDays,
          overdueToRevenueRatio: overdueRatio,
          issueFrequency: issueFreq,
          creditScore,
          riskLevel,
          notes,
          lastAssessment: new Date().toISOString().split('T')[0]
        });

        ASMS.ActivityLog.log(
          'Cập nhật đánh giá rủi ro',
          'risk',
          `Cập nhật rủi ro KH "${customerName}": Điểm ${creditScore}, Mức ${this._getRiskLevelInfo(riskLevel).label}`,
          riskId
        );

        ASMS.Utils.showNotification('Đã cập nhật đánh giá rủi ro thành công!', 'success');
        hide();
        this._renderStats();
        this._renderTable();
        this._renderRadarChart();
      }
    });

    modal.show();

    // Live preview risk level on credit score change
    setTimeout(() => {
      const scoreInput = document.getElementById('edit-credit-score');
      const preview = document.getElementById('edit-risk-level-preview');
      if (scoreInput && preview) {
        scoreInput.addEventListener('input', () => {
          const score = Math.min(100, Math.max(0, parseFloat(scoreInput.value) || 0));
          const level = this._calculateRiskLevel(score);
          const info = this._getRiskLevelInfo(level);
          preview.innerHTML = `<span class="badge ${info.class}">${info.label}</span>`;
        });
      }
    }, 150);

    if (window.lucide) lucide.createIcons();
  },

  _exportToExcel() {
    const risks = this._getFilteredRisks();
    const columns = [
      { label: 'Khách hàng', value: r => r.customerName },
      { label: 'Tỷ lệ trả trễ (%)', key: 'latePaymentRate' },
      { label: 'Ngày nợ TB', key: 'avgDaysOverdue' },
      { label: 'Nợ quá hạn/DT (%)', key: 'overdueToRevenueRatio' },
      { label: 'Tần suất vấn đề', key: 'issueFrequency' },
      { label: 'Điểm tín dụng', key: 'creditScore' },
      { label: 'Mức rủi ro', value: r => this._getRiskLevelInfo(r.riskLevel).label },
      { label: 'Đánh giá lần cuối', value: r => ASMS.Utils.formatDate(r.lastAssessment) },
      { label: 'Ghi chú', key: 'notes' }
    ];
    ASMS.Utils.exportToExcel(risks, columns, 'BaoCao_RuiRo_KhachHang');
  },

  async _importFromExcel(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const data = await ASMS.Utils.importFromExcel(file);
      let imported = 0;
      let updated = 0;

      data.forEach(row => {
        // Try to match by customer name or ID
        const customerName = row['Khách hàng'] || row['customerName'] || '';
        const customers = ASMS.Store.getAll('customers');
        const matched = customers.find(c =>
          (c.companyName||c.name||'').toLowerCase() === customerName.toLowerCase() ||
          c.id === (row['customerId'] || row['Mã KH'] || '')
        );

        if (!matched) return;

        const creditScore = parseFloat(row['Điểm tín dụng'] || row['creditScore'] || 0);
        const riskData = {
          customerId: matched.id,
          latePaymentRate: parseFloat(row['Tỷ lệ trả trễ (%)'] || row['latePaymentRate'] || 0),
          avgDaysOverdue: parseFloat(row['Ngày nợ TB'] || row['avgDaysOverdue'] || 0),
          overdueToRevenueRatio: parseFloat(row['Nợ quá hạn/DT (%)'] || row['overdueToRevenueRatio'] || 0),
          issueFrequency: parseInt(row['Tần suất vấn đề'] || row['issueFrequency'] || 0),
          creditScore,
          riskLevel: this._calculateRiskLevel(creditScore),
          lastAssessment: new Date().toISOString().split('T')[0],
          notes: row['Ghi chú'] || row['notes'] || ''
        };

        // Check if risk assessment exists for this customer
        const existing = ASMS.Store.query('risks', r => r.customerId === matched.id);
        if (existing.length > 0) {
          ASMS.Store.update('risks', existing[0].id, riskData);
          updated++;
        } else {
          ASMS.Store.add('risks', riskData);
          imported++;
        }
      });

      ASMS.ActivityLog.log(
        'Nhập dữ liệu rủi ro từ Excel',
        'risk',
        `Nhập ${imported} mới, cập nhật ${updated} đánh giá rủi ro từ file Excel`,
        null
      );

      ASMS.Utils.showNotification(`Nhập thành công! ${imported} mới, ${updated} cập nhật.`, 'success');
      this._renderStats();
      this._renderTable();
      this._renderRadarChart();
    } catch (err) {
      ASMS.Utils.showNotification('Lỗi nhập file: ' + err, 'error');
    }

    // Reset file input
    event.target.value = '';
  }
};
