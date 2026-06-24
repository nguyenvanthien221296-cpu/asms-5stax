window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Customers = {
  _filters: { search: '', status: '' },
  _sortField: 'companyName',
  _sortDir: 'asc',
  _detailCustomerId: null,
  _detailTab: 'info',
  _clickHandler: null,   // stored so we can remove it in destroy()
  _modalStaff: [],       // transient: assignedStaffIds đang chọn trong customer modal

  render() {
    if (this._detailCustomerId) return this._renderDetailView(this._detailCustomerId);
    return `
      <div class="page-header">
        <div>
          <h1><i data-lucide="building-2"></i> Quản lý Khách hàng</h1>
          <p>Quản lý thông tin và hợp đồng khách hàng</p>
        </div>
        <div class="page-actions">
          ${ASMS.Auth.canDo('export_data') ? `<button class="btn btn--secondary btn--sm" id="btn-export-customers">
            <i data-lucide="download"></i> Xuất Excel
          </button>` : ''}
          ${ASMS.Auth.canEdit('customers') ? `<button class="btn btn--primary" id="btn-add-customer">
            <i data-lucide="plus"></i> Thêm khách hàng
          </button>` : ''}
        </div>
      </div>
      <div class="page-content">
        <div class="stats-grid" id="customer-stats">${this._renderStatCards()}</div>
        <div class="filter-bar">
          <div class="filter-bar__left">
            <div class="filter-group">
              <input type="text" class="form-input form-input--sm" placeholder="Tìm kiếm khách hàng..." id="cust-filter-search" value="${ASMS.Utils.escapeHtml(this._filters.search)}">
            </div>
            <div class="filter-group">
              <select class="form-select form-select--sm" id="cust-filter-status">
                <option value="">Tất cả trạng thái</option>
                <option value="active" ${this._filters.status === 'active' ? 'selected' : ''}>Đang hoạt động</option>
                <option value="inactive" ${this._filters.status === 'inactive' ? 'selected' : ''}>Tạm ngưng</option>
                <option value="suspended" ${this._filters.status === 'suspended' ? 'selected' : ''}>Đã ngưng</option>
              </select>
            </div>
          </div>
        </div>
        <div id="customers-table-container">${this._renderTable()}</div>
      </div>`;
  },

  init() {
    if (typeof lucide !== 'undefined') lucide.createIcons();
    this._bindEvents();
  },

  destroy() {
    this._detailCustomerId = null;
    this._detailTab = 'info';
    // Remove the global listeners to avoid stacking on re-navigation
    if (this._clickHandler) {
      document.removeEventListener('click', this._clickHandler);
      this._clickHandler = null;
    }
    if (this._inputHandler) {
      document.removeEventListener('input', this._inputHandler);
      this._inputHandler = null;
    }
    if (this._changeHandler) {
      document.removeEventListener('change', this._changeHandler);
      this._changeHandler = null;
    }
    this._budgetDraft = null;
  },

  // ─── Data Helpers ──────────────────────────────────────────────────────

  _getFilteredCustomers() {
    return ASMS.Store.getAll('customers').filter(c => {
      // Pha 4: nhân viên bị giới hạn chỉ thấy KH thuộc dự án được giao
      if (ASMS.Scope && ASMS.Scope.isScoped() && !ASMS.Scope.canSeeCustomer(c.id)) return false;
      if (this._filters.search) {
        const s = this._filters.search.toLowerCase();
        if (![ c.companyName, c.shortName, c.taxCode, c.contactPerson, c.id ]
          .some(v => (v||'').toLowerCase().includes(s))) return false;
      }
      if (this._filters.status && c.status !== this._filters.status) return false;
      return true;
    });
  },

  _getSortedCustomers(customers) {
    const dir = this._sortDir === 'asc' ? 1 : -1;
    return [...customers].sort((a, b) => {
      let va = a[this._sortField] || '', vb = b[this._sortField] || '';
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va).localeCompare(String(vb), 'vi') * dir;
    });
  },

  // ─── Độ phức tạp (4 cấp) & phần hành ────────────────────────────────────
  COMPLEXITY_LEVELS: {
    1: { label: 'Cấp 1 — Đơn giản',     short: 'C1', color: '#22c55e' },
    2: { label: 'Cấp 2 — Trung bình',   short: 'C2', color: '#3b82f6' },
    3: { label: 'Cấp 3 — Phức tạp',     short: 'C3', color: '#f59e0b' },
    4: { label: 'Cấp 4 — Rất phức tạp', short: 'C4', color: '#ef4444' },
  },

  WORKLOAD_CATALOG: [
    { key: 'inv_in',    label: 'Hóa đơn đầu vào' },
    { key: 'inv_out',   label: 'Hóa đơn đầu ra' },
    { key: 'bank',      label: 'Giao dịch ngân hàng' },
    { key: 'inventory', label: 'Kho / Giá thành' },
    { key: 'payroll',   label: 'Lương & BHXH' },
    { key: 'xnk',       label: 'Xuất nhập khẩu' },
    { key: 'asset',     label: 'TSCĐ / CCDC' },
    { key: 'other',     label: 'Khác' },
  ],

  _complexityBadge(level, compact = false) {
    const lv = this.COMPLEXITY_LEVELS[level];
    if (!lv) return '<span style="color:var(--color-text-tertiary);font-size:0.78rem;">Chưa ĐG</span>';
    return `<span class="badge" style="background:${lv.color}1a;color:${lv.color};border:1px solid ${lv.color}55;" title="${lv.label}">${compact ? lv.short : lv.label}</span>`;
  },

  _getStatusBadge(status) {
    const map = {
      active:    { cls: 'badge--success', label: 'Đang HĐ' },
      inactive:  { cls: 'badge--warning', label: 'Tạm ngưng' },
      suspended: { cls: 'badge--danger',  label: 'Đã ngưng' }
    };
    const s = map[status] || map.active;
    return `<span class="badge ${s.cls}">${s.label}</span>`;
  },

  _getBusinessStatusBadge(bs) {
    const map = {
      operating:  { cls: 'badge--success', label: 'Đang hoạt động' },
      suspended:  { cls: 'badge--warning', label: 'Tạm ngưng' },
      dissolved:  { cls: 'badge--danger',  label: 'Giải thể' },
      bankrupt:   { cls: 'badge--danger',  label: 'Phá sản' }
    };
    const s = map[bs] || { cls: 'badge--secondary', label: bs || 'Chưa xác định' };
    return `<span class="badge ${s.cls}">${s.label}</span>`;
  },

  _getContractStatusBadge(cs) {
    const map = {
      active:   { cls: 'badge--success', label: 'Còn hiệu lực' },
      expired:  { cls: 'badge--warning', label: 'Hết hạn' },
      pending:  { cls: 'badge--info',    label: 'Chờ ký' },
      canceled: { cls: 'badge--danger',  label: 'Đã hủy' }
    };
    const s = map[cs] || { cls: 'badge--secondary', label: cs || '—' };
    return `<span class="badge ${s.cls}">${s.label}</span>`;
  },

  _getCustomerTasks(customerId) {
    return ASMS.Store.query('tasks', t => t.customerId === customerId && !t.parentId);
  },

  _getCustomerStaff(customerId) {
    const tasks = this._getCustomerTasks(customerId);
    const empIds = new Set(tasks.filter(t => t.assigneeId).map(t => t.assigneeId));
    const employees = ASMS.Store.getAll('employees');
    return employees.filter(e => empIds.has(e.id));
  },

  _getCustomerServiceCount(customerId) {
    const serviceTypes = new Set(this._getCustomerTasks(customerId).map(t => t.serviceType).filter(Boolean));
    return serviceTypes.size;
  },

  // ─── Stat Cards ─────────────────────────────────────────────────────────

  _renderStatCards() {
    const customers = ASMS.Store.getAll('customers');
    const total    = customers.length;
    const active   = customers.filter(c => c.status === 'active').length;
    const inactive = customers.filter(c => c.status === 'inactive' || c.status === 'suspended').length;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const monthlyRevenue = ASMS.Store.getAll('invoices')
      .filter(inv => { const d = new Date(inv.issueDate); return inv.status === 'paid' && d >= monthStart && d <= monthEnd; })
      .reduce((s, inv) => s + (inv.amount || 0), 0);

    return `
      <div class="stat-card stat-card--info">
        <div class="stat-card__icon"><i data-lucide="building-2"></i></div>
        <div class="stat-card__value">${total}</div>
        <div class="stat-card__label">Tổng khách hàng</div>
      </div>
      <div class="stat-card stat-card--success">
        <div class="stat-card__icon"><i data-lucide="check-circle"></i></div>
        <div class="stat-card__value">${active}</div>
        <div class="stat-card__label">Đang hoạt động</div>
      </div>
      <div class="stat-card stat-card--warning">
        <div class="stat-card__icon"><i data-lucide="pause-circle"></i></div>
        <div class="stat-card__value">${inactive}</div>
        <div class="stat-card__label">Tạm ngưng</div>
      </div>
      <div class="stat-card stat-card--success">
        <div class="stat-card__icon"><i data-lucide="dollar-sign"></i></div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(monthlyRevenue)}</div>
        <div class="stat-card__label">Doanh thu tháng từ KH</div>
      </div>`;
  },

  // ─── Table ──────────────────────────────────────────────────────────────

  _renderTable() {
    const customers = this._getSortedCustomers(this._getFilteredCustomers());
    if (customers.length === 0) return `
      <div class="empty-state">
        <div class="empty-state__icon"><i data-lucide="users"></i></div>
        <div class="empty-state__title">Không tìm thấy khách hàng</div>
        <div class="empty-state__text">Thêm khách hàng mới hoặc thay đổi bộ lọc</div>
      </div>`;

    const si = (f) => {
      if (this._sortField !== f) return '<i data-lucide="arrow-up-down" style="width:14px;height:14px;opacity:0.3"></i>';
      return this._sortDir === 'asc'
        ? '<i data-lucide="arrow-up" style="width:14px;height:14px"></i>'
        : '<i data-lucide="arrow-down" style="width:14px;height:14px"></i>';
    };
    const showFees = ASMS.Auth.canViewSection('customers_fees');
    const showContacts = ASMS.Auth.canViewSection('customers_contacts');
    const canFinance = ASMS.Auth.canEdit('finance');

    // Công nợ theo KH = tổng hóa đơn chưa thanh toán (còn lại sau trừ đã thu 1 phần)
    const debtByCust = {};
    if (canFinance) {
      ASMS.Store.getAll('invoices').forEach(inv => {
        if (inv.status === 'paid') return;
        const rem = (inv.amount || 0) - (inv.paidAmount || 0);
        if (rem > 0) debtByCust[inv.customerId] = (debtByCust[inv.customerId] || 0) + rem;
      });
    }

    return `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th class="sortable" data-sort="id">Mã KH ${si('id')}</th>
              <th class="sortable" data-sort="companyName">Tên công ty ${si('companyName')}</th>
              <th class="sortable" data-sort="taxCode">MST ${si('taxCode')}</th>
              <th class="sortable" data-sort="complexityLevel" style="text-align:center" title="Độ phức tạp (4 cấp)">Độ PT ${si('complexityLevel')}</th>
              ${showContacts ? `<th>Người liên hệ</th>` : ''}
              ${showFees ? `<th class="sortable" data-sort="monthlyFee" style="text-align:right">Phí hàng tháng ${si('monthlyFee')}</th>` : ''}
              <th>Trạng thái HĐ</th>
              <th style="text-align:center">Dịch vụ</th>
              <th style="text-align:center">Nhân sự</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            ${customers.map(cust => {
              const staffCount = this._getCustomerStaff(cust.id).length;
              const svcCount   = this._getCustomerServiceCount(cust.id);
              return `
                <tr>
                  <td><code>${ASMS.Utils.escapeHtml(cust.id)}</code></td>
                  <td>
                    <a href="#" class="link-view-customer" data-id="${cust.id}">
                      <strong>${ASMS.Utils.escapeHtml(cust.companyName)}</strong>
                    </a>
                    ${cust.shortName ? `<div style="font-size:0.72rem;color:var(--color-text-tertiary);">${ASMS.Utils.escapeHtml(cust.shortName)}</div>` : ''}
                  </td>
                  <td>${ASMS.Utils.escapeHtml(cust.taxCode || '—')}</td>
                  <td style="text-align:center">${this._complexityBadge(cust.complexityLevel, true)}</td>
                  ${showContacts ? `<td>
                    <div>${ASMS.Utils.escapeHtml(cust.contactPerson || '—')}</div>
                    ${cust.contactPhone ? `<small style="color:var(--color-text-secondary)">${ASMS.Utils.escapeHtml(cust.contactPhone)}</small>` : ''}
                  </td>` : ''}
                  ${showFees ? `<td style="text-align:right;font-weight:600">${cust.monthlyFee ? ASMS.Utils.formatCurrency(cust.monthlyFee) : '—'}</td>` : ''}
                  <td>${this._getStatusBadge(cust.status || 'active')}</td>
                  <td style="text-align:center"><span class="badge badge--info">${svcCount}</span></td>
                  <td style="text-align:center">
                    <span class="badge ${staffCount > 0 ? 'badge--info' : 'badge--secondary'}">${staffCount}</span>
                  </td>
                  <td>
                    <div class="btn-group" style="gap:4px;">
                      <button class="btn btn--sm btn--icon btn-view-customer" data-id="${cust.id}" title="Xem chi tiết"><i data-lucide="eye"></i></button>
                      ${canFinance ? `
                      <button class="btn btn--sm btn--icon btn-gen-invoice" data-id="${cust.id}" title="Xuất hóa đơn từ dịch vụ"><i data-lucide="file-text"></i></button>
                      ${(debtByCust[cust.id] || 0) > 0 ? `<button class="btn btn--sm btn--icon btn-collect-payment" data-id="${cust.id}" title="Thu tiền & gạch nợ (${ASMS.Utils.formatCurrency(debtByCust[cust.id])})" style="color:var(--color-success);"><i data-lucide="hand-coins"></i></button>` : ''}` : ''}
                      ${ASMS.Auth.canEdit('customers') ? `
                      <button class="btn btn--sm btn--icon btn-edit-customer" data-id="${cust.id}" title="Sửa"><i data-lucide="pencil"></i></button>
                      <button class="btn btn--sm btn--icon btn--danger btn-delete-customer" data-id="${cust.id}" title="Xóa"><i data-lucide="trash-2"></i></button>` : ''}
                    </div>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  },

  // ─── Detail View ────────────────────────────────────────────────────────

  _renderDetailView(customerId) {
    const customer = ASMS.Store.getById('customers', customerId);
    if (!customer) { this._detailCustomerId = null; return this.render(); }
    // Pha 4: chặn xem chi tiết KH ngoài phạm vi được giao
    if (ASMS.Scope && ASMS.Scope.isScoped() && !ASMS.Scope.canSeeCustomer(customerId)) {
      this._detailCustomerId = null;
      ASMS.Utils.showNotification('Bạn không có quyền xem khách hàng này.', 'error');
      return this.render();
    }

    const tasks     = this._getCustomerTasks(customerId);
    const projects  = ASMS.Store.query('projects', p => p.customerId === customerId);
    const invoices  = ASMS.Store.query('invoices', inv => inv.customerId === customerId);
    const employees = ASMS.Store.getAll('employees');
    const staff     = this._getCustomerStaff(customerId);

    const showFin = ASMS.Auth.canViewSection('customers_financials');
    const totalRevenue  = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount||0), 0);
    const totalExpenses = ASMS.Store.query('expenses', e => e.customerId === customerId).reduce((s, e) => s + (e.amount||0), 0);
    const profit = totalRevenue - totalExpenses;

    // Tab có số liệu tài chính KH (chi phí, ngân sách DT) chỉ hiện khi có quyền xem số liệu tài chính.
    const tabs = [
      { id: 'info',      label: 'Thông tin',      icon: 'info' },
      { id: 'contracts', label: 'Hợp đồng',       icon: 'file-signature' },
      { id: 'services',  label: 'Dịch vụ',        icon: 'briefcase' },
      { id: 'budget',    label: 'Ngân sách DT',   icon: 'target',   fin: true },
      { id: 'projects',  label: 'Dự án',          icon: 'folder-open' },
      { id: 'staff',     label: 'Nhân sự',        icon: 'users' },
      { id: 'costs',     label: 'Chi phí',        icon: 'receipt',  fin: true },
      { id: 'analytics', label: 'Phân tích',      icon: 'bar-chart-2' },
    ].filter(t => showFin || !t.fin);
    // Nếu tab đang mở bị ẩn do thiếu quyền -> quay về tab Thông tin
    if (!tabs.some(t => t.id === this._detailTab)) this._detailTab = 'info';

    return `
      <div class="page-header" style="flex-wrap:wrap;gap:8px;">
        <div>
          <button class="btn btn--secondary btn--sm" id="btn-back-to-list">
            <i data-lucide="arrow-left"></i> Quay lại
          </button>
          <h1 style="margin-top:8px"><i data-lucide="building-2"></i> ${ASMS.Utils.escapeHtml(customer.companyName)}
            ${customer.shortName ? `<span style="font-size:0.65em;font-weight:400;color:var(--color-text-tertiary);margin-left:8px;">(${ASMS.Utils.escapeHtml(customer.shortName)})</span>` : ''}
          </h1>
          <p>Mã KH: <strong>${ASMS.Utils.escapeHtml(customer.id)}</strong> · MST: ${ASMS.Utils.escapeHtml(customer.taxCode || 'N/A')}
            · ${this._getStatusBadge(customer.status||'active')}
            ${customer.businessStatus ? ' · ' + this._getBusinessStatusBadge(customer.businessStatus) : ''}
          </p>
        </div>
        <div class="page-actions">
          <button class="btn btn--secondary btn--sm btn-edit-customer" data-id="${customer.id}">
            <i data-lucide="pencil"></i> Chỉnh sửa
          </button>
        </div>
      </div>

      <div class="page-content">
        <!-- KPI Cards -->
        <div class="stats-grid" style="margin-bottom:16px;">
          ${showFin ? `
          <div class="stat-card stat-card--success">
            <div class="stat-card__icon"><i data-lucide="trending-up"></i></div>
            <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalRevenue)}</div>
            <div class="stat-card__label">Tổng doanh thu</div>
          </div>
          <div class="stat-card stat-card--warning">
            <div class="stat-card__icon"><i data-lucide="trending-down"></i></div>
            <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalExpenses)}</div>
            <div class="stat-card__label">Chi phí khác</div>
          </div>
          <div class="stat-card ${profit >= 0 ? 'stat-card--info' : 'stat-card--danger'}">
            <div class="stat-card__icon"><i data-lucide="wallet"></i></div>
            <div class="stat-card__value">${ASMS.Utils.formatCurrency(profit)}</div>
            <div class="stat-card__label">Lợi nhuận ước tính</div>
          </div>` : ''}
          <div class="stat-card stat-card--info">
            <div class="stat-card__icon"><i data-lucide="clipboard-list"></i></div>
            <div class="stat-card__value">${tasks.length}</div>
            <div class="stat-card__label">Tổng công việc</div>
          </div>
          <div class="stat-card stat-card--info">
            <div class="stat-card__icon"><i data-lucide="folder-open"></i></div>
            <div class="stat-card__value">${projects.length}</div>
            <div class="stat-card__label">Dự án</div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="tabs" style="flex-wrap:wrap;">
          ${tabs.map(t => `
            <button class="tab-btn ${this._detailTab === t.id ? 'tab-btn--active' : ''}" data-tab="${t.id}">
              <i data-lucide="${t.icon}" style="width:13px;height:13px;"></i> ${t.label}
            </button>`).join('')}
        </div>

        ${tabs.map(t => `
          <div class="tab-content ${this._detailTab === t.id ? 'tab-content--active' : ''}" id="tab-${t.id}" style="display:${this._detailTab === t.id ? 'block' : 'none'}">
            ${this['_renderTab' + t.id.charAt(0).toUpperCase() + t.id.slice(1)](customer, { tasks, projects, invoices, employees, staff })}
          </div>`).join('')}
      </div>`;
  },

  // ─── Tab: Thông tin ─────────────────────────────────────────────────────

  _renderTabInfo(customer) {
    const showFees = ASMS.Auth.canViewSection('customers_fees');
    const showContacts = ASMS.Auth.canViewSection('customers_contacts');
    return `
      <div class="detail-info-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;">
        <!-- Thông tin chung -->
        <div class="detail-info-card">
          <h4><i data-lucide="building-2"></i> Thông tin doanh nghiệp</h4>
          <div class="detail-info-rows">
            ${[
              ['Tên công ty',      customer.companyName],
              ['Tên viết tắt',    customer.shortName || '—'],
              ['Mã số thuế',      customer.taxCode || '—'],
              ['Địa chỉ',         customer.address || '—'],
              ['Văn phòng QL',    customer.managingOffice || '—'],
              ['Trạng thái HĐ',   this._getStatusBadge(customer.status || 'active')],
              ['Trạng thái DN',   this._getBusinessStatusBadge(customer.businessStatus || 'operating')],
              ['Độ phức tạp',     this._complexityBadge(customer.complexityLevel)],
              ...(showFees ? [['Phí hàng tháng',  `<strong style="color:var(--color-success)">${customer.monthlyFee ? ASMS.Utils.formatCurrency(customer.monthlyFee) : '—'}</strong>`]] : []),
              ['Ngày bắt đầu HĐ', customer.contractStart ? ASMS.Utils.formatDate(customer.contractStart) : '—'],
              ['Ngày kết thúc HĐ',customer.contractEnd ? ASMS.Utils.formatDate(customer.contractEnd) : '—'],
            ].map(([l,v]) => `
              <div class="detail-info-row">
                <span class="detail-info-row__label">${l}</span>
                <span class="detail-info-row__value">${v}</span>
              </div>`).join('')}
          </div>
        </div>

        <!-- Liên lạc -->
        ${showContacts ? `
        <div class="detail-info-card">
          <h4><i data-lucide="phone"></i> Thông tin liên lạc</h4>
          <div class="detail-info-rows">
            ${[
              ['Người liên hệ', customer.contactPerson || '—'],
              ['Chức vụ',       customer.contactTitle || '—'],
              ['Email',         customer.contactEmail ? `<a href="mailto:${ASMS.Utils.escapeHtml(customer.contactEmail)}" style="color:var(--color-accent);">${ASMS.Utils.escapeHtml(customer.contactEmail)}</a>` : '—'],
              ['Điện thoại',    customer.contactPhone ? `<a href="tel:${ASMS.Utils.escapeHtml(customer.contactPhone)}" style="color:var(--color-accent);">${ASMS.Utils.escapeHtml(customer.contactPhone)}</a>` : '—'],
              ['Người LH phụ',  customer.contact2Person || '—'],
              ['Email phụ',     customer.contact2Email || '—'],
              ['ĐT phụ',        customer.contact2Phone || '—'],
            ].map(([l,v]) => `
              <div class="detail-info-row">
                <span class="detail-info-row__label">${l}</span>
                <span class="detail-info-row__value">${v}</span>
              </div>`).join('')}
          </div>
        </div>` : ''}
      </div>

      ${(customer.workloadItems && customer.workloadItems.length) ? `
        <div class="detail-info-card" style="margin-top:16px">
          <h4><i data-lucide="layers"></i> Phần hành xử lý & khối lượng</h4>
          <div class="detail-info-rows">
            ${customer.workloadItems.map(w => `
              <div class="detail-info-row">
                <span class="detail-info-row__label">${ASMS.Utils.escapeHtml(w.label || w.key)}</span>
                <span class="detail-info-row__value">${ASMS.Utils.escapeHtml(w.volume || '✓ Có phát sinh')}</span>
              </div>`).join('')}
          </div>
        </div>` : ''}

      ${customer.notes ? `
        <div class="detail-info-card" style="margin-top:16px">
          <h4><i data-lucide="file-text"></i> Ghi chú / Mô tả</h4>
          <p style="padding:10px 12px;color:var(--color-text-secondary);white-space:pre-wrap;font-size:0.85rem;">${ASMS.Utils.escapeHtml(customer.notes)}</p>
        </div>` : ''}`;
  },

  // ─── Tab: Hợp đồng ──────────────────────────────────────────────────────

  _renderTabContracts(customer) {
    const contracts = customer.contracts || [];
    const showFees = ASMS.Auth.canViewSection('customers_fees');
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div style="font-size:0.85rem;font-weight:600;color:var(--color-text-secondary);">
          ${contracts.length} hợp đồng
        </div>
        ${ASMS.Auth.canEdit('customers') ? `<button class="btn btn--primary btn--sm" id="btn-add-contract" data-cust-id="${customer.id}">
          <i data-lucide="plus"></i> Thêm hợp đồng
        </button>` : ''}
      </div>
      ${contracts.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="file-signature"></i></div>
          <div class="empty-state__title">Chưa có hợp đồng</div>
          <div class="empty-state__text">Thêm hợp đồng để theo dõi lịch sử và thay đổi</div>
        </div>` : `
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${contracts.map(ct => `
            <div class="detail-info-card" style="border-left:3px solid ${ct.status==='active'?'var(--color-success)':ct.status==='expired'?'var(--color-warning)':'var(--color-danger)'};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;">
                <div>
                  <div style="font-weight:700;font-size:0.9rem;">${ASMS.Utils.escapeHtml(ct.name || 'Hợp đồng')}</div>
                  <div style="font-size:0.75rem;color:var(--color-text-tertiary);">Số HĐ: ${ASMS.Utils.escapeHtml(ct.number || '—')} · Loại: ${ASMS.Utils.escapeHtml(ct.type || '—')}</div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                  ${this._getContractStatusBadge(ct.status)}
                  <button class="btn btn--sm btn--icon btn-edit-contract" data-cust-id="${customer.id}" data-contract-id="${ct.id}" title="Sửa"><i data-lucide="pencil" style="width:13px;height:13px;"></i></button>
                  <button class="btn btn--sm btn--icon btn--danger btn-delete-contract" data-cust-id="${customer.id}" data-contract-id="${ct.id}" title="Xóa"><i data-lucide="trash-2" style="width:13px;height:13px;"></i></button>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-top:10px;">
                ${[
                  ...(showFees ? [['Giá trị HĐ', ct.value ? ASMS.Utils.formatCurrency(ct.value) : '—']] : []),
                  ['Bắt đầu',    ct.startDate ? ASMS.Utils.formatDate(ct.startDate) : '—'],
                  ['Kết thúc',   ct.endDate   ? ASMS.Utils.formatDate(ct.endDate)   : '—'],
                  ['Ký ngày',    ct.signDate  ? ASMS.Utils.formatDate(ct.signDate)  : '—'],
                ].map(([l,v]) => `
                  <div style="background:var(--color-bg-tertiary);border-radius:6px;padding:6px 10px;">
                    <div style="font-size:0.65rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;">${l}</div>
                    <div style="font-size:0.78rem;font-weight:600;">${v}</div>
                  </div>`).join('')}
              </div>
              ${ct.notes ? `<p style="margin-top:8px;font-size:0.78rem;color:var(--color-text-secondary);font-style:italic;">${ASMS.Utils.escapeHtml(ct.notes)}</p>` : ''}
              ${(ct.amendments||[]).length > 0 ? `
                <details style="margin-top:10px;">
                  <summary style="font-size:0.75rem;font-weight:700;color:var(--color-accent);cursor:pointer;list-style:none;">
                    🔄 ${ct.amendments.length} lần thay đổi phụ lục
                  </summary>
                  <div style="margin-top:8px;display:flex;flex-direction:column;gap:6px;">
                    ${ct.amendments.map(am => `
                      <div style="padding:6px 10px;background:var(--color-bg-tertiary);border-radius:6px;font-size:0.75rem;">
                        <span style="font-weight:700;">${ASMS.Utils.formatDate(am.date)}</span> —
                        <span style="color:var(--color-text-secondary);">${ASMS.Utils.escapeHtml(am.description)}</span>
                        ${am.value ? `<span style="color:var(--color-success);font-weight:600;"> → ${ASMS.Utils.formatCurrency(am.value)}</span>` : ''}
                      </div>`).join('')}
                  </div>
                </details>` : ''}
            </div>`).join('')}
        </div>`}`;
  },

  // ─── Tab: Dịch vụ ───────────────────────────────────────────────────────

  _renderTabServices(customer, { tasks }) {
    const categories = ASMS.Store.getAll('categories');
    const getCatName = id => (categories.find(c => c.id === id) || {}).name || id;

    const byService = {};
    tasks.forEach(t => {
      if (!t.serviceType) return;
      if (!byService[t.serviceType]) byService[t.serviceType] = { tasks: [], done: 0, revenue: 0 };
      byService[t.serviceType].tasks.push(t);
      if (t.status === 'completed') byService[t.serviceType].done++;
    });

    const invoices = ASMS.Store.query('invoices', inv => inv.customerId === customer.id && inv.status === 'paid');
    const contractServices = (customer.services || []);
    const svcItems   = Array.isArray(customer.serviceItems) ? customer.serviceItems : null;
    const canSeeFees = ASMS.Auth.canViewSection('customers_fees');
    const svcMrr     = (svcItems || []).filter(s => s.billingType !== 'one-time').reduce((a, s) => a + (+s.agreedPrice || 0), 0);
    const svcOneTime = (svcItems || []).filter(s => s.billingType === 'one-time').reduce((a, s) => a + (+s.agreedPrice || 0), 0);

    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-bottom:20px;">
        ${Object.entries(byService).map(([svcId, data]) => {
          const total = data.tasks.length;
          const pct = total > 0 ? Math.round(data.done / total * 100) : 0;
          return `
            <div class="detail-info-card" style="padding:14px;">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
                <div style="width:32px;height:32px;border-radius:8px;background:var(--color-accent-bg);display:flex;align-items:center;justify-content:center;">
                  <i data-lucide="briefcase" style="width:16px;height:16px;color:var(--color-accent);"></i>
                </div>
                <div>
                  <div style="font-weight:700;font-size:0.85rem;">${ASMS.Utils.escapeHtml(getCatName(svcId))}</div>
                  <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${total} công việc</div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:0.72rem;margin-bottom:4px;">
                <span>Hoàn thành</span>
                <span style="font-weight:700;color:var(--color-success);">${data.done}/${total} (${pct}%)</span>
              </div>
              <div style="height:6px;background:var(--color-border);border-radius:3px;overflow:hidden;">
                <div style="height:100%;width:${pct}%;background:var(--color-success);border-radius:3px;transition:width 0.3s;"></div>
              </div>
            </div>`;
        }).join('') || `
          <div class="empty-state" style="grid-column:1/-1;">
            <div class="empty-state__icon"><i data-lucide="briefcase"></i></div>
            <div class="empty-state__title">Chưa có dịch vụ nào</div>
          </div>`}
      </div>
      ${svcItems && svcItems.length && canSeeFees ? `
        <div class="detail-info-card">
          <h4 style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span><i data-lucide="list"></i> Dịch vụ đăng ký & Phí</span>
            ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--secondary" style="padding:3px 10px;font-size:0.76rem;font-weight:600;" onclick="ASMS.Pages.Customers._showGenerateInvoicesModal('${customer.id}')"><i data-lucide="file-plus" style="width:13px;height:13px;"></i> Lập hóa đơn</button>` : ''}
          </h4>
          <table style="width:100%;border-collapse:collapse;font-size:0.84rem;margin-top:6px;">
            <thead>
              <tr style="background:rgba(127,127,127,0.07);">
                <th style="text-align:left;padding:6px 8px;">Dịch vụ</th>
                <th style="padding:6px 8px;">Loại phí</th>
                <th style="text-align:right;padding:6px 8px;">Mức phí</th>
              </tr>
            </thead>
            <tbody>
              ${svcItems.map(s => `
                <tr style="border-bottom:1px solid var(--color-border);">
                  <td style="padding:6px 8px;">${ASMS.Utils.escapeHtml(s.serviceName || '—')}</td>
                  <td style="padding:6px 8px;text-align:center;">${s.billingType==='one-time'?'⚡ 1 lần':'📅 Hàng tháng'}</td>
                  <td style="padding:6px 8px;text-align:right;font-weight:600;">${s.agreedPrice?ASMS.Utils.formatCurrency(s.agreedPrice):'—'}</td>
                </tr>`).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" style="padding:6px 8px;text-align:right;color:var(--color-text-tertiary);">Tổng phí tháng (MRR)</td>
                <td style="padding:6px 8px;text-align:right;font-weight:700;color:var(--color-success);">${ASMS.Utils.formatCurrency(svcMrr)}</td>
              </tr>
              ${svcOneTime > 0 ? `
              <tr>
                <td colspan="2" style="padding:6px 8px;text-align:right;color:var(--color-text-tertiary);">Tổng phí 1 lần</td>
                <td style="padding:6px 8px;text-align:right;font-weight:700;color:var(--color-accent);">${ASMS.Utils.formatCurrency(svcOneTime)}</td>
              </tr>` : ''}
            </tfoot>
          </table>
        </div>`
      : contractServices.length > 0 ? `
        <div class="detail-info-card">
          <h4><i data-lucide="list"></i> Dịch vụ đăng ký theo hợp đồng</h4>
          <div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px 0;">
            ${contractServices.map(s => `
              <span style="padding:4px 12px;border-radius:12px;background:var(--color-accent-bg);color:var(--color-accent);font-size:0.78rem;font-weight:600;">
                ${ASMS.Utils.escapeHtml(s)}
              </span>`).join('')}
          </div>
        </div>` : ''}`;
  },

  // ─── Tab: Ngân sách doanh thu (theo hợp đồng) ───────────────────────────

  _getBudgetDraft(customer) {
    const year = this._budgetYear || (new Date().getFullYear());
    if (this._budgetDraft && this._budgetDraft.customerId === customer.id && this._budgetDraft.year === year) {
      return this._budgetDraft;
    }
    const plan = ASMS.Store.query('revenuePlans', p => p.customerId === customer.id && p.year === year)[0];
    const lines = [];
    if (plan && Array.isArray(plan.lines)) {
      plan.lines.forEach(l => {
        const months = Array.from({ length: 12 }, (_, i) => Math.max(0, Math.round(+((l.months || [])[i]) || 0)));
        lines.push({ service: l.service, months });
      });
    }
    (customer.services || []).forEach(s => {
      if (!lines.some(l => l.service === s)) lines.push({ service: s, months: Array(12).fill(0) });
    });
    this._budgetDraft = { customerId: customer.id, year, note: plan ? (plan.note || '') : '', lines };
    return this._budgetDraft;
  },

  _renderTabBudget(customer) {
    const year = this._budgetYear || (new Date().getFullYear());
    const draft = this._getBudgetDraft(customer);
    const categories = ASMS.Store.getAll('categories');
    const used = draft.lines.map(l => l.service);
    const available = categories.map(c => c.name).filter(n => !used.includes(n));

    const monthTotals = Array(12).fill(0);
    draft.lines.forEach(l => l.months.forEach((m, i) => monthTotals[i] += (+m || 0)));
    const grand = monthTotals.reduce((s, m) => s + m, 0);

    const yearOpts = [year - 1, year, year + 1].map(y =>
      `<option value="${y}" ${y === year ? 'selected' : ''}>Năm ${y}</option>`).join('');
    const monthHeads = Array.from({ length: 12 }, (_, i) => `<th style="text-align:right;min-width:84px;">T${i + 1}</th>`).join('');

    const numInput = (cls, row, month, val) =>
      `<input type="number" min="0" step="100000" class="form-input ${cls}" data-row="${row}"${month != null ? ` data-month="${month}"` : ''} value="${val || ''}" style="width:84px;text-align:right;padding:4px 6px;font-size:0.75rem;">`;

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="font-size:0.85rem;font-weight:600;color:var(--color-text-secondary);">
            <i data-lucide="target" style="width:15px;height:15px;vertical-align:-2px;"></i> Ngân sách doanh thu theo hợp đồng
          </div>
          <select class="form-select" id="budget-year" style="width:auto;padding:4px 10px;font-size:0.8rem;">${yearOpts}</select>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${ASMS.Auth.canEdit('finance') ? `
          ${available.length ? `
            <select class="form-select" id="budget-add-service-select" style="width:auto;padding:4px 10px;font-size:0.8rem;">
              ${available.map(n => `<option value="${ASMS.Utils.escapeHtml(n)}">${ASMS.Utils.escapeHtml(n)}</option>`).join('')}
            </select>
            <button class="btn btn--secondary btn--sm" id="btn-budget-add-service"><i data-lucide="plus"></i> Thêm dịch vụ</button>` : ''}
          <button class="btn btn--primary btn--sm" id="btn-budget-save" data-cust-id="${customer.id}"><i data-lucide="save"></i> Lưu ngân sách</button>` : '<span style="font-size:0.78rem;color:var(--color-text-tertiary);">Chỉ xem — không có quyền sửa ngân sách</span>'}
        </div>
      </div>

      <p style="font-size:0.75rem;color:var(--color-text-tertiary);margin-bottom:10px;">
        Nhập <strong>Tổng năm</strong> cho mỗi dịch vụ để hệ thống tự chia đều 12 tháng, hoặc nhập trực tiếp từng tháng. Số liệu này được tổng hợp tại <strong>Tài chính → Doanh thu kế hoạch</strong>.
      </p>

      ${draft.lines.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="target"></i></div>
          <div class="empty-state__title">Chưa có dịch vụ trong ngân sách</div>
          <div class="empty-state__text">Khách hàng chưa đăng ký dịch vụ nào. Dùng "Thêm dịch vụ" để bắt đầu lập ngân sách.</div>
        </div>` : `
        <div class="table-responsive" style="overflow-x:auto;">
          <table class="data-table" style="font-size:0.78rem;min-width:1100px;">
            <thead>
              <tr>
                <th style="min-width:150px;position:sticky;left:0;background:var(--color-bg-secondary);z-index:1;">Dịch vụ</th>
                <th style="text-align:right;min-width:120px;">Tổng năm</th>
                ${monthHeads}
                <th style="width:40px;"></th>
              </tr>
            </thead>
            <tbody>
              ${draft.lines.map((l, row) => `
                <tr>
                  <td style="font-weight:600;position:sticky;left:0;background:var(--color-bg-primary);">${ASMS.Utils.escapeHtml(l.service)}</td>
                  <td style="text-align:right;">${numInput('budget-annual-input', row, null, l.months.reduce((s, m) => s + (+m || 0), 0))}</td>
                  ${l.months.map((m, i) => `<td style="text-align:right;">${numInput('budget-month-input', row, i, m)}</td>`).join('')}
                  <td style="text-align:center;">
                    ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--sm btn--icon btn--danger btn-budget-del-row" data-row="${row}" title="Xóa dòng"><i data-lucide="trash-2" style="width:13px;height:13px;"></i></button>` : ''}
                  </td>
                </tr>`).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight:700;background:var(--color-bg-tertiary);">
                <td style="position:sticky;left:0;background:var(--color-bg-tertiary);">Tổng cộng</td>
                <td style="text-align:right;color:var(--color-success);" id="budget-grand-total">${ASMS.Utils.formatCurrency(grand)}</td>
                ${monthTotals.map((t, i) => `<td style="text-align:right;" class="budget-foot-month" data-month="${i}">${ASMS.Utils.formatNumber(t)}</td>`).join('')}
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>`}`;
  },

  _updateBudgetComputed() {
    const draft = this._budgetDraft;
    if (!draft) return;
    const monthTotals = Array(12).fill(0);
    draft.lines.forEach((l, row) => {
      const rowSum = l.months.reduce((s, m) => s + (+m || 0), 0);
      l.months.forEach((m, i) => monthTotals[i] += (+m || 0));
      const annualInp = document.querySelector(`.budget-annual-input[data-row="${row}"]`);
      if (annualInp && document.activeElement !== annualInp) annualInp.value = rowSum || '';
    });
    monthTotals.forEach((t, i) => {
      const el = document.querySelector(`.budget-foot-month[data-month="${i}"]`);
      if (el) el.textContent = ASMS.Utils.formatNumber(t);
    });
    const grand = monthTotals.reduce((s, m) => s + m, 0);
    const ge = document.getElementById('budget-grand-total');
    if (ge) ge.textContent = ASMS.Utils.formatCurrency(grand);
  },

  _refreshBudgetTab() {
    const c = document.getElementById('tab-budget');
    const cust = ASMS.Store.getById('customers', this._detailCustomerId);
    if (!c || !cust) return;
    c.innerHTML = this._renderTabBudget(cust);
    if (typeof lucide !== 'undefined') lucide.createIcons();
  },

  _saveBudget(custId) {
    const draft = this._budgetDraft;
    if (!draft) return;
    const lines = draft.lines
      .filter(l => l.service)
      .map(l => ({ service: l.service, months: l.months.map(n => Math.max(0, Math.round(+n || 0))) }));
    const existing = ASMS.Store.query('revenuePlans', p => p.customerId === custId && p.year === draft.year)[0];
    const payload = { customerId: custId, year: draft.year, note: draft.note || '', lines };
    if (existing) ASMS.Store.update('revenuePlans', existing.id, payload);
    else ASMS.Store.add('revenuePlans', payload);
    this._budgetDraft = null;
    ASMS.Utils.showNotification('Đã lưu ngân sách doanh thu năm ' + draft.year, 'success');
    if (ASMS.ActivityLog) ASMS.ActivityLog.log('Cập nhật ngân sách DT', 'finance', `Cập nhật ngân sách doanh thu năm ${draft.year} cho KH ${custId}`, custId, 'customer');
    this._refreshBudgetTab();
  },

  // ─── Tab: Dự án ─────────────────────────────────────────────────────────

  _renderTabProjects(customer, { projects, tasks }) {
    if (projects.length === 0) return `
      <div class="empty-state">
        <div class="empty-state__icon"><i data-lucide="folder-open"></i></div>
        <div class="empty-state__title">Chưa có dự án nào</div>
        <div class="empty-state__text">Các dự án liên kết với khách hàng này sẽ hiển thị ở đây</div>
      </div>`;

    return `
      <table class="data-table">
        <thead>
          <tr>
            <th>Tên dự án</th>
            <th>Quản lý</th>
            <th style="text-align:center">Công việc</th>
            <th style="text-align:center">Tiến độ</th>
            <th>Deadline</th>
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          ${projects.map(p => {
            const employees = ASMS.Store.getAll('employees');
            const mgr = employees.find(e => e.id === p.managerId);
            const pTasks = tasks.filter(t => t.projectId === p.id);
            const done = pTasks.filter(t => t.status === 'completed').length;
            const pct = pTasks.length > 0 ? Math.round(done / pTasks.length * 100) : 0;
            const now = new Date();
            const isOverdue = p.status !== 'completed' && p.dueDate && new Date(p.dueDate) < now;
            const stBadge = p.status === 'completed'
              ? '<span class="badge badge--success">Hoàn thành</span>'
              : isOverdue ? '<span class="badge badge--danger">Trễ hạn</span>'
              : '<span class="badge badge--info">Đang thực hiện</span>';
            return `
              <tr>
                <td><strong>${ASMS.Utils.escapeHtml(p.name)}</strong></td>
                <td>${mgr ? ASMS.Utils.escapeHtml(mgr.fullName) : '—'}</td>
                <td style="text-align:center">${done}/${pTasks.length}</td>
                <td style="text-align:center;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <div style="flex:1;height:6px;background:var(--color-border);border-radius:3px;overflow:hidden;min-width:60px;">
                      <div style="height:100%;width:${pct}%;background:var(--color-success);border-radius:3px;"></div>
                    </div>
                    <span style="font-size:0.72rem;font-weight:600;">${pct}%</span>
                  </div>
                </td>
                <td style="color:${isOverdue?'var(--color-danger)':'inherit'}">${p.dueDate ? ASMS.Utils.formatDate(p.dueDate) : '—'}</td>
                <td>${stBadge}</td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  },

  // ─── Tab: Nhân sự ───────────────────────────────────────────────────────

  _renderTabStaff(customer, { tasks, staff }) {
    const canManage    = ASMS.Auth.canEdit('customers');
    const employees    = ASMS.Store.getAll('employees');
    const empById      = new Map(employees.map(e => [e.id, e]));
    const assignedEmps = (customer.assignedStaffIds || []).map(id => empById.get(id)).filter(Boolean);

    const assignedSection = `
      <div class="detail-info-card" style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h4 style="margin:0;font-size:0.9rem;"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;margin-right:5px;"></i>Nhân viên được phân công</h4>
          ${canManage ? `<button class="btn btn--primary btn--sm" data-action="manage-staff" data-cust-id="${customer.id}">
            <i data-lucide="users" style="width:14px;height:14px;"></i> Phân công nhân viên
          </button>` : ''}
        </div>
        ${assignedEmps.length === 0
          ? `<div class="subs-empty">Chưa có nhân viên được phân công${canManage ? ' — nhấn "Phân công nhân viên" để thêm' : ''}</div>`
          : `<div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${assignedEmps.map(e => `
                <div style="display:flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid var(--color-border);border-radius:20px;background:var(--color-card-bg);">
                  ${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
                  <span style="font-size:0.82rem;font-weight:600;">${ASMS.Utils.escapeHtml(e.fullName)}</span>
                  ${e.position ? `<span style="font-size:0.7rem;color:var(--color-text-tertiary);">${ASMS.Utils.escapeHtml(e.position)}</span>` : ''}
                </div>`).join('')}
             </div>`}
      </div>`;

    const tasksSection = staff.length === 0
      ? `<div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="users"></i></div>
          <div class="empty-state__title">Chưa có nhân sự xử lý công việc</div>
          <div class="empty-state__text">Nhân sự được giao công việc cho khách hàng này sẽ hiển thị ở đây</div>
         </div>`
      : `<div class="detail-info-card">
          <h4 style="margin:0 0 10px;font-size:0.9rem;"><i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;margin-right:5px;"></i>Nhân sự từ công việc</h4>
          <table class="data-table">
            <thead>
              <tr>
                <th>Nhân sự</th>
                <th>Chức vụ / Phòng ban</th>
                <th style="text-align:center">Công việc</th>
                <th style="text-align:center">Đang làm</th>
                <th style="text-align:right">Giờ thực tế</th>
              </tr>
            </thead>
            <tbody>
              ${staff.map(emp => {
                const empTasks = tasks.filter(t => t.assigneeId === emp.id);
                const active   = empTasks.filter(t => t.status !== 'completed').length;
                const totalHrs = empTasks.reduce((s, t) => s + (t.actualHours || 0), 0);
                return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        ${ASMS.Utils.getAvatarHtml ? ASMS.Utils.getAvatarHtml(emp.fullName, null, 'sm') : `<div style="width:28px;height:28px;border-radius:50%;background:var(--color-accent-bg);display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;color:var(--color-accent);">${(emp.fullName||'?').charAt(0)}</div>`}
                        <div>
                          <div style="font-weight:600;font-size:0.82rem;">${ASMS.Utils.escapeHtml(emp.fullName)}</div>
                          <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${ASMS.Utils.escapeHtml(emp.id)}</div>
                        </div>
                      </div>
                    </td>
                    <td style="font-size:0.78rem;">${ASMS.Utils.escapeHtml(emp.position || '—')} / ${ASMS.Utils.escapeHtml(emp.department || '—')}</td>
                    <td style="text-align:center;font-weight:600;">${empTasks.length}</td>
                    <td style="text-align:center;">
                      <span class="badge ${active > 0 ? 'badge--info' : 'badge--success'}">${active}</span>
                    </td>
                    <td style="text-align:right;font-weight:600;">${totalHrs.toFixed(1)} h</td>
                  </tr>`;
              }).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight:700;background:var(--color-bg-tertiary);">
                <td colspan="4">Tổng cộng</td>
                <td style="text-align:right;">${tasks.reduce((s,t)=>s+(t.actualHours||0),0).toFixed(1)} h</td>
              </tr>
            </tfoot>
          </table>
        </div>`;

    return assignedSection + tasksSection;
  },

  // ─── Tab: Chi phí ───────────────────────────────────────────────────────

  _renderTabCosts(customer, { invoices }) {
    const expenses = ASMS.Store.query('expenses', e => e.customerId === customer.id);
    const totalRevenue  = invoices.filter(i => i.status === 'paid').reduce((s,i) => s+(i.amount||0), 0);
    const totalExpenses = expenses.reduce((s,e) => s+(e.amount||0), 0);
    const profit = totalRevenue - totalExpenses;

    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:20px;">
        ${[
          ['Doanh thu', totalRevenue, 'trending-up', 'var(--color-success)'],
          ['Chi phí khác', totalExpenses, 'receipt', 'var(--color-warning)'],
          ['Lợi nhuận', profit, 'wallet', profit>=0?'var(--color-success)':'var(--color-danger)'],
        ].map(([l,v,icon,color]) => `
          <div style="background:var(--color-card-bg);border-radius:10px;border:1px solid var(--color-border);padding:14px;">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
              <i data-lucide="${icon}" style="width:14px;height:14px;color:${color};"></i>
              <span style="font-size:0.7rem;text-transform:uppercase;font-weight:700;color:var(--color-text-tertiary);">${l}</span>
            </div>
            <div style="font-size:1.1rem;font-weight:800;color:${color};">${ASMS.Utils.formatCurrency(v)}</div>
          </div>`).join('')}
      </div>

      <!-- Hóa đơn -->
      <div class="detail-info-card" style="margin-bottom:16px;">
        <h4 style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span><i data-lucide="file-text"></i> Hóa đơn / Doanh thu</span>
          ${ASMS.Auth.canEdit('finance') ? `<button class="btn btn--secondary" style="padding:3px 10px;font-size:0.76rem;font-weight:600;" onclick="ASMS.Pages.Customers._showGenerateInvoicesModal('${customer.id}')"><i data-lucide="file-plus" style="width:13px;height:13px;"></i> Lập hóa đơn từ dịch vụ</button>` : ''}
        </h4>
        ${invoices.length === 0 ? '<p style="padding:10px;color:var(--color-text-tertiary);font-size:0.82rem;">Chưa có hóa đơn nào</p>' : `
          <table class="data-table">
            <thead><tr><th>Mã HĐ</th><th style="text-align:right">Số tiền</th><th>Ngày phát hành</th><th>Hạn TT</th><th>Trạng thái</th></tr></thead>
            <tbody>
              ${invoices.sort((a,b)=>new Date(b.issueDate)-new Date(a.issueDate)).map(inv => {
                const stm = {paid:{cls:'badge--success',l:'Đã thanh toán'},unpaid:{cls:'badge--warning',l:'Chưa thanh toán'},overdue:{cls:'badge--danger',l:'Quá hạn'}};
                const s = stm[inv.status]||{cls:'',l:inv.status};
                return `<tr>
                  <td><code>${ASMS.Utils.escapeHtml(inv.id)}</code></td>
                  <td style="text-align:right;font-weight:600;">${ASMS.Utils.formatCurrency(inv.amount)}</td>
                  <td>${ASMS.Utils.formatDate(inv.issueDate)}</td>
                  <td>${inv.dueDate?ASMS.Utils.formatDate(inv.dueDate):'—'}</td>
                  <td><span class="badge ${s.cls}">${s.l}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>`}
      </div>

      <!-- Chi phí khác -->
      <div class="detail-info-card">
        <h4><i data-lucide="receipt"></i> Chi phí phát sinh khác</h4>
        ${expenses.length === 0 ? '<p style="padding:10px;color:var(--color-text-tertiary);font-size:0.82rem;">Chưa có chi phí phát sinh nào</p>' : `
          <table class="data-table">
            <thead><tr><th>Mô tả</th><th>Danh mục</th><th style="text-align:right">Số tiền</th><th>Ngày</th></tr></thead>
            <tbody>
              ${expenses.sort((a,b)=>new Date(b.date||0)-new Date(a.date||0)).map(exp => `
                <tr>
                  <td>${ASMS.Utils.escapeHtml(exp.description||'—')}</td>
                  <td>${ASMS.Utils.escapeHtml(exp.category||'—')}</td>
                  <td style="text-align:right;font-weight:600;color:var(--color-danger);">${ASMS.Utils.formatCurrency(exp.amount)}</td>
                  <td>${exp.date?ASMS.Utils.formatDate(exp.date):'—'}</td>
                </tr>`).join('')}
            </tbody>
          </table>`}
      </div>`;
  },

  // ─── Tab: Phân tích ─────────────────────────────────────────────────────

  _renderTabAnalytics(customer, { tasks, invoices }) {
    const showFin = ASMS.Auth.canViewSection('customers_financials');
    const now = new Date();
    const totalT   = tasks.length;
    const doneT    = tasks.filter(t => t.status === 'completed').length;
    const overdueT = tasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now).length;
    const compRate = totalT > 0 ? Math.round(doneT / totalT * 100) : 0;

    // Revenue trend last 6 months
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const mS = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mE = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
      const rev = invoices.filter(inv => {
        const d = new Date(inv.issueDate);
        return inv.status === 'paid' && d >= mS && d <= mE;
      }).reduce((s,inv) => s + (inv.amount||0), 0);
      months.push({ label: `T${mS.getMonth()+1}`, value: rev });
    }
    const maxRev = Math.max(...months.map(m => m.value), 1);

    // Task status breakdown
    const statusGroups = {
      pending:     { l: 'Chờ làm',       c: '#94a3b8', count: 0 },
      in_progress: { l: 'Đang làm',      c: '#f59e0b', count: 0 },
      review:      { l: 'Chờ duyệt',     c: '#8b5cf6', count: 0 },
      completed:   { l: 'Hoàn thành',    c: '#22c55e', count: 0 },
    };
    tasks.forEach(t => { if (statusGroups[t.status]) statusGroups[t.status].count++; });

    // Tasks approaching deadline (next 7 days)
    const soon = tasks.filter(t => {
      if (t.status === 'completed' || !t.dueDate) return false;
      const d = new Date(t.dueDate); d.setHours(0,0,0,0);
      const diff = Math.ceil((d - now) / 86400000);
      return diff >= 0 && diff <= 7;
    });

    return `
      <!-- KPI tóm tắt -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:20px;">
        ${[
          ['Tổng công việc', totalT, '#3b82f6', 'clipboard-list'],
          ['Hoàn thành', doneT, '#22c55e', 'check-circle'],
          ['Trễ hạn', overdueT, '#ef4444', 'alert-circle'],
          ['Tỷ lệ HT', compRate + '%', '#f59e0b', 'trending-up'],
        ].map(([l,v,color,icon]) => `
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px;text-align:center;">
            <i data-lucide="${icon}" style="width:20px;height:20px;color:${color};margin-bottom:6px;"></i>
            <div style="font-size:1.4rem;font-weight:800;color:${color};">${v}</div>
            <div style="font-size:0.7rem;color:var(--color-text-tertiary);font-weight:600;text-transform:uppercase;">${l}</div>
          </div>`).join('')}
      </div>

      <div style="display:grid;grid-template-columns:${showFin ? '1fr 1fr' : '1fr'};gap:16px;flex-wrap:wrap;">
        ${showFin ? `
        <!-- Revenue trend -->
        <div class="detail-info-card">
          <h4><i data-lucide="bar-chart-2"></i> Doanh thu 6 tháng gần nhất</h4>
          <div style="display:flex;align-items:flex-end;gap:6px;height:80px;padding:8px 0;">
            ${months.map(m => {
              const h = maxRev > 0 ? Math.max(Math.round((m.value / maxRev) * 70), 4) : 4;
              return `
                <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;">
                  <div title="${ASMS.Utils.formatCurrency(m.value)}" style="width:100%;height:${h}px;background:var(--color-accent);border-radius:3px 3px 0 0;opacity:${m.value>0?1:0.2};transition:height 0.3s;"></div>
                  <div style="font-size:0.65rem;color:var(--color-text-tertiary);white-space:nowrap;">${m.label}</div>
                </div>`;
            }).join('')}
          </div>
          <div style="text-align:right;font-size:0.72rem;color:var(--color-text-tertiary);">Tổng: ${ASMS.Utils.formatCurrency(months.reduce((s,m)=>s+m.value,0))}</div>
        </div>` : ''}

        <!-- Task breakdown -->
        <div class="detail-info-card">
          <h4><i data-lucide="pie-chart"></i> Phân bổ công việc theo trạng thái</h4>
          <div style="display:flex;flex-direction:column;gap:8px;padding:4px 0;">
            ${Object.values(statusGroups).map(g => {
              const pct = totalT > 0 ? Math.round(g.count / totalT * 100) : 0;
              return `
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.75rem;margin-bottom:3px;">
                    <span style="color:${g.c};font-weight:600;">${g.l}</span>
                    <span>${g.count} (${pct}%)</span>
                  </div>
                  <div style="height:6px;background:var(--color-border);border-radius:3px;overflow:hidden;">
                    <div style="height:100%;width:${pct}%;background:${g.c};border-radius:3px;transition:width 0.4s;"></div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Sắp đến hạn -->
      ${soon.length > 0 ? `
        <div class="detail-info-card" style="margin-top:16px;border-left:3px solid var(--color-warning);">
          <h4><i data-lucide="clock"></i> Công việc sắp đến hạn (7 ngày tới)</h4>
          <div style="display:flex;flex-direction:column;gap:6px;padding:4px 0;">
            ${soon.map(t => {
              const employees = ASMS.Store.getAll('employees');
              const emp = employees.find(e => e.id === t.assigneeId);
              const diff = Math.ceil((new Date(t.dueDate) - now) / 86400000);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;background:var(--color-bg-tertiary);border-radius:6px;">
                  <div>
                    <div style="font-size:0.82rem;font-weight:600;">${ASMS.Utils.escapeHtml(t.title)}</div>
                    <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${emp ? emp.fullName : '—'}</div>
                  </div>
                  <span class="badge badge--warning">${diff === 0 ? 'Hôm nay' : `Còn ${diff} ngày`}</span>
                </div>`;
            }).join('')}
          </div>
        </div>` : ''}`;
  },

  // ─── Events ─────────────────────────────────────────────────────────────

  _bindEvents() {
    this._bindPageButtons();
    this._bindFilters();
    this._bindContentEvents();  // registers document click handler ONCE
    this._bindTabs();
  },

  _bindFilters() {
    const si = document.getElementById('cust-filter-search');
    if (si) si.addEventListener('input', ASMS.Utils.debounce(e => { this._filters.search = e.target.value; this._refreshTable(); }, 300));
    const ss = document.getElementById('cust-filter-status');
    if (ss) ss.addEventListener('change', e => { this._filters.status = e.target.value; this._refreshTable(); });
  },

  _bindContentEvents() {
    // Remove any previously registered handler before adding a new one
    if (this._clickHandler) {
      document.removeEventListener('click', this._clickHandler);
    }

    this._clickHandler = (e) => {
      // View customer (company name link)
      const viewLink = e.target.closest('.link-view-customer');
      if (viewLink) {
        e.preventDefault();
        this._detailCustomerId = viewLink.dataset.id;
        this._reRenderPage();
        return;
      }

      // View button (eye icon)
      const viewBtn = e.target.closest('.btn-view-customer');
      if (viewBtn) {
        this._detailCustomerId = viewBtn.dataset.id;
        this._reRenderPage();
        return;
      }

      // Edit customer
      const editBtn = e.target.closest('.btn-edit-customer');
      if (editBtn) { this._showCustomerModal(editBtn.dataset.id); return; }

      // Delete customer
      const deleteBtn = e.target.closest('.btn-delete-customer');
      if (deleteBtn) { this._deleteCustomer(deleteBtn.dataset.id); return; }

      // Xuất hóa đơn từ dịch vụ (ngoài danh sách)
      const genInvBtn = e.target.closest('.btn-gen-invoice');
      if (genInvBtn) { this._showGenerateInvoicesModal(genInvBtn.dataset.id); return; }

      // Thu tiền & gạch nợ nhanh
      const collectBtn = e.target.closest('.btn-collect-payment');
      if (collectBtn) { this._autoReceiptCustomer(collectBtn.dataset.id); return; }

      // Contract actions
      const addCtBtn = e.target.closest('#btn-add-contract');
      if (addCtBtn) { this._showContractModal(addCtBtn.dataset.custId); return; }

      const editCtBtn = e.target.closest('.btn-edit-contract');
      if (editCtBtn) { this._showContractModal(editCtBtn.dataset.custId, editCtBtn.dataset.contractId); return; }

      const delCtBtn = e.target.closest('.btn-delete-contract');
      if (delCtBtn) { this._deleteContract(delCtBtn.dataset.custId, delCtBtn.dataset.contractId); return; }

      // Staff assignment
      const manageStaffBtn = e.target.closest('[data-action="manage-staff"]');
      if (manageStaffBtn) { this._showStaffModal(manageStaffBtn.dataset.custId); return; }

      // Budget (Ngân sách DT) actions
      const addSvcBtn = e.target.closest('#btn-budget-add-service');
      if (addSvcBtn) {
        const sel = document.getElementById('budget-add-service-select');
        const svc = sel && sel.value;
        if (svc && this._budgetDraft && !this._budgetDraft.lines.some(l => l.service === svc)) {
          this._budgetDraft.lines.push({ service: svc, months: Array(12).fill(0) });
          this._refreshBudgetTab();
        }
        return;
      }

      const delRowBtn = e.target.closest('.btn-budget-del-row');
      if (delRowBtn) {
        const row = +delRowBtn.dataset.row;
        if (this._budgetDraft) { this._budgetDraft.lines.splice(row, 1); this._refreshBudgetTab(); }
        return;
      }

      const saveBudgetBtn = e.target.closest('#btn-budget-save');
      if (saveBudgetBtn) { this._saveBudget(saveBudgetBtn.dataset.custId); return; }

      // Sort columns (list view)
      const sortTh = e.target.closest('.sortable');
      if (sortTh && sortTh.closest('#customers-table-container')) {
        const field = sortTh.dataset.sort;
        if (this._sortField === field) this._sortDir = this._sortDir === 'asc' ? 'desc' : 'asc';
        else { this._sortField = field; this._sortDir = 'asc'; }
        this._refreshTable();
        return;
      }

      // Click on table row (not button/link) → open detail
      const tr = e.target.closest('tr');
      if (tr && tr.closest('#customers-table-container') && !e.target.closest('button') && !e.target.closest('a')) {
        const vl = tr.querySelector('.link-view-customer');
        if (vl) {
          e.preventDefault();
          this._detailCustomerId = vl.dataset.id;
          this._reRenderPage();
        }
      }
    };

    document.addEventListener('click', this._clickHandler);

    // Budget inputs (month / annual) — live recompute without re-render to keep focus
    if (this._inputHandler) document.removeEventListener('input', this._inputHandler);
    this._inputHandler = (e) => {
      const monthInp = e.target.closest('.budget-month-input');
      if (monthInp && this._budgetDraft) {
        const row = +monthInp.dataset.row, month = +monthInp.dataset.month;
        if (this._budgetDraft.lines[row]) {
          this._budgetDraft.lines[row].months[month] = Math.max(0, Math.round(+monthInp.value || 0));
          this._updateBudgetComputed();
        }
        return;
      }
      const annualInp = e.target.closest('.budget-annual-input');
      if (annualInp && this._budgetDraft) {
        const row = +annualInp.dataset.row;
        if (this._budgetDraft.lines[row]) {
          const annual = Math.max(0, Math.round(+annualInp.value || 0));
          const per = Math.floor(annual / 12);
          const months = Array(12).fill(per);
          months[0] += annual - per * 12; // dồn phần dư vào tháng 1 để tổng khớp
          this._budgetDraft.lines[row].months = months;
          document.querySelectorAll(`.budget-month-input[data-row="${row}"]`).forEach(inp => {
            inp.value = (months[+inp.dataset.month] || '') || '';
          });
          this._updateBudgetComputed();
        }
        return;
      }
    };
    document.addEventListener('input', this._inputHandler);

    // Budget year selector
    if (this._changeHandler) document.removeEventListener('change', this._changeHandler);
    this._changeHandler = (e) => {
      const yearSel = e.target.closest('#budget-year');
      if (yearSel) { this._budgetYear = +yearSel.value; this._budgetDraft = null; this._refreshBudgetTab(); }
    };
    document.addEventListener('change', this._changeHandler);
  },

  _bindTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tabId = e.target.closest('.tab-btn').dataset.tab;
        this._detailTab = tabId;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('tab-btn--active'));
        e.target.closest('.tab-btn').classList.add('tab-btn--active');
        document.querySelectorAll('.tab-content').forEach(tc => { tc.style.display = 'none'; tc.classList.remove('tab-content--active'); });
        const active = document.getElementById('tab-' + tabId);
        if (active) { active.style.display = 'block'; active.classList.add('tab-content--active'); }
        if (typeof lucide !== 'undefined') lucide.createIcons();
      });
    });
  },

  _refreshTable() {
    const c = document.getElementById('customers-table-container');
    if (!c) return;
    c.innerHTML = this._renderTable();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  },

  _reRenderPage() {
    const app = document.getElementById('app-content');
    if (!app) return;
    try {
      app.innerHTML = this.render();
      // Re-wire only what changes with each render (tabs, filters, buttons)
      // Do NOT call this.init() again — the document click handler is already live
      this._bindFilters();
      this._bindTabs();
      this._bindPageButtons();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    } catch (err) {
      console.error('[Customers] Render error:', err);
      ASMS.Utils.showNotification('Lỗi hiển thị: ' + err.message, 'error');
    }
  },

  // Wire buttons that change between list/detail views
  _bindPageButtons() {
    document.getElementById('btn-add-customer')?.addEventListener('click', () => this._showCustomerModal());
    document.getElementById('btn-export-customers')?.addEventListener('click', () => this._exportCustomers());
    document.getElementById('btn-back-to-list')?.addEventListener('click', () => {
      this._detailCustomerId = null; this._detailTab = 'info'; this._reRenderPage();
    });
    document.getElementById('btn-add-contract')?.addEventListener('click', (e) => {
      this._showContractModal(e.currentTarget.dataset.custId);
    });
  },

  // ─── Customer Modal ──────────────────────────────────────────────────────

  _showCustomerModal(customerId) {
    const isEdit = !!customerId;
    const c = isEdit ? (ASMS.Store.getById('customers', customerId) || {}) : {};
    this._modalStaff = isEdit ? [...(c.assignedStaffIds || [])] : [];
    this._svcEditable = ASMS.Auth.canEditSection('customers_fees');
    this._svcItems = this._migrateServiceItems(c);

    const content = `
      <form id="customer-form">
        <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:var(--color-accent);margin-bottom:12px;padding-bottom:6px;border-bottom:1px solid var(--color-border);">
          📋 Thông tin doanh nghiệp
        </div>
        <div class="form-row">
          <div class="form-group" style="flex:2">
            <label class="form-label">Tên công ty <span style="color:red">*</span></label>
            <input type="text" class="form-input" id="cust-companyName" value="${ASMS.Utils.escapeHtml(c.companyName||'')}" placeholder="VD: Công ty TNHH ABC" required>
          </div>
          <div class="form-group" style="flex:1">
            <label class="form-label">Tên viết tắt</label>
            <input type="text" class="form-input" id="cust-shortName" value="${ASMS.Utils.escapeHtml(c.shortName||'')}" placeholder="VD: ABC">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Mã số thuế</label>
            <input type="text" class="form-input" id="cust-taxCode" value="${ASMS.Utils.escapeHtml(c.taxCode||'')}">
          </div>
          <div class="form-group">
            <label class="form-label">Văn phòng / Chi nhánh quản lý</label>
            <input type="text" class="form-input" id="cust-managingOffice" value="${ASMS.Utils.escapeHtml(c.managingOffice||'')}" placeholder="VD: Chi nhánh Hà Nội">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Địa chỉ</label>
          <input type="text" class="form-input" id="cust-address" value="${ASMS.Utils.escapeHtml(c.address||'')}">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Trạng thái hợp đồng</label>
            <select class="form-select" id="cust-status">
              <option value="active"    ${(c.status==='active'   ||!c.status)?'selected':''}>Đang hoạt động</option>
              <option value="inactive"  ${c.status==='inactive'  ?'selected':''}>Tạm ngưng</option>
              <option value="suspended" ${c.status==='suspended' ?'selected':''}>Đã ngưng</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Trạng thái doanh nghiệp</label>
            <select class="form-select" id="cust-businessStatus">
              <option value="operating"  ${(c.businessStatus==='operating'||!c.businessStatus)?'selected':''}>Đang hoạt động</option>
              <option value="suspended"  ${c.businessStatus==='suspended' ?'selected':''}>Tạm ngưng</option>
              <option value="dissolved"  ${c.businessStatus==='dissolved' ?'selected':''}>Giải thể</option>
              <option value="bankrupt"   ${c.businessStatus==='bankrupt'  ?'selected':''}>Phá sản</option>
            </select>
          </div>
        </div>

        <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:var(--color-accent);margin:16px 0 12px;padding-bottom:6px;border-bottom:1px solid var(--color-border);">
          📞 Thông tin liên lạc
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Người liên hệ chính</label>
            <input type="text" class="form-input" id="cust-contactPerson" value="${ASMS.Utils.escapeHtml(c.contactPerson||'')}">
          </div>
          <div class="form-group">
            <label class="form-label">Chức vụ</label>
            <input type="text" class="form-input" id="cust-contactTitle" value="${ASMS.Utils.escapeHtml(c.contactTitle||'')}" placeholder="VD: Giám đốc, Kế toán trưởng">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Email liên hệ</label>
            <input type="email" class="form-input" id="cust-contactEmail" value="${ASMS.Utils.escapeHtml(c.contactEmail||'')}">
          </div>
          <div class="form-group">
            <label class="form-label">Điện thoại</label>
            <input type="tel" class="form-input" id="cust-contactPhone" value="${ASMS.Utils.escapeHtml(c.contactPhone||'')}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Người liên hệ phụ</label>
            <input type="text" class="form-input" id="cust-contact2Person" value="${ASMS.Utils.escapeHtml(c.contact2Person||'')}">
          </div>
          <div class="form-group">
            <label class="form-label">Email phụ</label>
            <input type="email" class="form-input" id="cust-contact2Email" value="${ASMS.Utils.escapeHtml(c.contact2Email||'')}">
          </div>
          <div class="form-group">
            <label class="form-label">ĐT phụ</label>
            <input type="tel" class="form-input" id="cust-contact2Phone" value="${ASMS.Utils.escapeHtml(c.contact2Phone||'')}">
          </div>
        </div>

        <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:var(--color-accent);margin:16px 0 12px;padding-bottom:6px;border-bottom:1px solid var(--color-border);">
          💼 Hợp đồng & Dịch vụ
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ngày bắt đầu HĐ</label>
            <input type="date" class="form-input" id="cust-contractStart" value="${c.contractStart?c.contractStart.substring(0,10):''}">
          </div>
          <div class="form-group">
            <label class="form-label">Ngày kết thúc HĐ</label>
            <input type="date" class="form-input" id="cust-contractEnd" value="${c.contractEnd?c.contractEnd.substring(0,10):''}">
          </div>
        </div>
        ${ASMS.Auth.canViewSection('customers_fees') ? `
        <div class="form-group" id="cust-svc-section">
          <label class="form-label" style="display:flex;align-items:center;justify-content:space-between;">
            <span>Dịch vụ đăng ký & Phí</span>
            ${ASMS.Auth.canEditSection('customers_fees') ? `<button type="button" class="btn btn--secondary" id="cust-add-svc" style="padding:3px 10px;font-size:0.78rem;"><i data-lucide="plus" style="width:13px;height:13px;"></i> Thêm dịch vụ</button>` : ''}
          </label>
          <table style="width:100%;border-collapse:collapse;font-size:0.82rem;" id="cust-svc-table">
            <thead>
              <tr style="background:rgba(127,127,127,0.07);">
                <th style="padding:6px 8px;text-align:left;">Dịch vụ</th>
                <th style="padding:6px 8px;width:130px;">Loại phí</th>
                <th style="padding:6px 8px;width:150px;text-align:right;">Mức phí (VNĐ)</th>
                ${ASMS.Auth.canEditSection('customers_fees') ? `<th style="width:34px;"></th>` : ''}
              </tr>
            </thead>
            <tbody id="cust-svc-body"></tbody>
          </table>
          <div style="display:flex;gap:24px;flex-wrap:wrap;margin-top:10px;padding:8px 12px;background:var(--color-accent-bg);border-radius:6px;font-size:0.82rem;">
            <span>📅 Tổng phí tháng (MRR): <strong id="cust-svc-mrr" style="color:var(--color-success);">—</strong></span>
            <span>⚡ Tổng phí 1 lần: <strong id="cust-svc-onetime" style="color:var(--color-accent);">—</strong></span>
          </div>
        </div>` : ''}
        <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:var(--color-accent);margin:16px 0 12px;padding-bottom:6px;border-bottom:1px solid var(--color-border);">
          📊 Độ phức tạp & phần hành
        </div>
        <div class="form-row">
          <div class="form-group" style="max-width:300px;">
            <label class="form-label">Cấp độ phức tạp</label>
            <select class="form-select" id="cust-complexity">
              <option value="">— Chưa đánh giá —</option>
              ${[1,2,3,4].map(l => `<option value="${l}" ${c.complexityLevel === l ? 'selected' : ''}>${this.COMPLEXITY_LEVELS[l].label}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Phần hành xử lý & khối lượng <span style="font-weight:400;color:var(--color-text-tertiary);font-size:0.74rem;">(tích phần hành có phát sinh; ghi số lượng/tháng hoặc lưu ý phần tốn thời gian)</span></label>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px 16px;">
            ${this.WORKLOAD_CATALOG.map(w => {
              const cur = (c.workloadItems || []).find(x => x.key === w.key);
              return `
              <div style="display:flex;align-items:center;gap:8px;">
                <label style="display:flex;align-items:center;gap:6px;min-width:150px;font-size:0.82rem;cursor:pointer;white-space:nowrap;">
                  <input type="checkbox" class="cwl-check" data-key="${w.key}" data-label="${w.label}" ${cur ? 'checked' : ''}> ${w.label}
                </label>
                <input type="text" class="form-input cwl-vol" data-key="${w.key}" value="${ASMS.Utils.escapeHtml(cur ? (cur.volume || '') : '')}" placeholder="VD: ~200 ct/tháng" style="flex:1;padding:4px 8px;font-size:0.78rem;" ${cur ? '' : 'disabled'}>
              </div>`;
            }).join('')}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Ghi chú / Mô tả</label>
          <textarea class="form-textarea" id="cust-notes" rows="3" placeholder="Thông tin bổ sung về khách hàng...">${ASMS.Utils.escapeHtml(c.notes||'')}</textarea>
        </div>

        ${ASMS.Auth.canEdit('customers') ? `
        <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:var(--color-accent);margin:16px 0 12px;padding-bottom:6px;border-bottom:1px solid var(--color-border);">
          👤 Nhân viên phụ trách
        </div>
        <div class="form-group">
          <label class="form-label">Nhân viên phụ trách
            <span style="font-size:0.74rem;font-weight:400;color:var(--color-text-tertiary);">(kiểm soát quyền xem KH này)</span>
          </label>
          <div class="subs-list" id="cust-modal-staff-list"></div>
          <div class="subs-add-wrap">
            <button type="button" class="subs-add-btn" id="cust-modal-staff-add-btn">
              <i data-lucide="plus" style="width:14px;height:14px;"></i> Thêm nhân viên
            </button>
            <div class="subs-popover" id="cust-modal-staff-pop" style="display:none;">
              <input type="text" class="ms-search" id="cust-modal-staff-search"
                     placeholder="Tìm nhân viên..." autocomplete="off"
                     style="border:none;border-bottom:1px solid var(--color-border);border-radius:0;">
              <div class="ms-options" id="cust-modal-staff-opts"></div>
            </div>
          </div>
        </div>` : ''}
      </form>`;

    const modal = ASMS.Utils.createModal({
      title: isEdit ? 'Chỉnh sửa khách hàng' : 'Thêm khách hàng mới',
      content,
      onSave: () => this._saveCustomer(customerId, modal),
      onCancel: () => modal.hide()
    });
    modal.show();
    // Phần hành: tích checkbox mới cho nhập khối lượng
    document.querySelectorAll('#customer-form .cwl-check').forEach(cb => {
      cb.addEventListener('change', () => {
        const inp = document.querySelector(`#customer-form .cwl-vol[data-key="${cb.dataset.key}"]`);
        if (inp) { inp.disabled = !cb.checked; if (cb.checked) inp.focus(); else inp.value = ''; }
      });
    });

    // Wire bảng dịch vụ & phí (chỉ khi có quyền xem phí)
    if (ASMS.Auth.canViewSection('customers_fees')) {
      const tbl = document.getElementById('cust-svc-table');
      if (tbl && this._svcEditable) {
        tbl.addEventListener('change', e => {
          const idx = +e.target.dataset.idx;
          if (Number.isNaN(idx) || !this._svcItems[idx]) return;
          if (e.target.classList.contains('svc-name-sel')) {
            const opt = e.target.selectedOptions[0];
            const val = e.target.value;
            this._svcItems[idx].serviceId   = val && val !== '__legacy__' ? val : '';
            this._svcItems[idx].serviceName = val ? opt.textContent.trim() : '';
            if (!this._svcItems[idx].agreedPrice && opt.dataset.price) {
              this._svcItems[idx].agreedPrice = +opt.dataset.price || 0;
            }
            if (opt.dataset.billing) this._svcItems[idx].billingType = opt.dataset.billing;
            this._renderSvcRows();
          } else if (e.target.classList.contains('svc-billing-sel')) {
            this._svcItems[idx].billingType = e.target.value;
            this._updateSvcSummary();
          } else if (e.target.classList.contains('svc-price-inp')) {
            this._svcItems[idx].agreedPrice = parseFloat(e.target.value) || 0;
            this._updateSvcSummary();
          }
        });
        tbl.addEventListener('click', e => {
          const del = e.target.closest('.svc-del-btn');
          if (del) { this._svcItems.splice(+del.dataset.idx, 1); this._renderSvcRows(); }
        });
        document.getElementById('cust-add-svc')?.addEventListener('click', () => {
          this._svcItems.push({ serviceId: '', serviceName: '', billingType: 'monthly', agreedPrice: 0 });
          this._renderSvcRows();
        });
      }
      this._renderSvcRows();
    }

    // Wire nhân viên phụ trách multi-select (chỉ chạy khi canEdit)
    if (ASMS.Auth.canEdit('customers')) {
      const employees = ASMS.Store.getAll('employees');
      const empById   = new Map(employees.map(e => [e.id, e]));
      const mListEl   = document.getElementById('cust-modal-staff-list');
      const mAddBtn   = document.getElementById('cust-modal-staff-add-btn');
      const mPopEl    = document.getElementById('cust-modal-staff-pop');
      const mSearchEl = document.getElementById('cust-modal-staff-search');
      const mOptsEl   = document.getElementById('cust-modal-staff-opts');

      const renderMList = () => {
        if (!mListEl) return;
        mListEl.innerHTML = this._modalStaff.length
          ? this._modalStaff.map(id => {
              const e = empById.get(id); if (!e) return '';
              return `<div class="subs-row">
                <span class="subs-row-main">
                  ${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
                  <span>${ASMS.Utils.escapeHtml(e.fullName)}</span>
                </span>
                <button type="button" class="subs-x" data-id="${id}">
                  <i data-lucide="x" style="width:13px;height:13px;"></i>
                </button>
              </div>`;
            }).join('')
          : '<div class="subs-empty">Chưa có nhân viên phụ trách</div>';
        if (typeof lucide !== 'undefined') lucide.createIcons({ nodes: [mListEl] });
      };

      const renderMOpts = (filter = '') => {
        if (!mOptsEl) return;
        const f = filter.trim().toLowerCase();
        const filtered = employees.filter(e => !f
          || (e.fullName || '').toLowerCase().includes(f)
          || (e.department || '').toLowerCase().includes(f));
        mOptsEl.innerHTML = filtered.map(e => {
          const sel = this._modalStaff.includes(e.id);
          return `<div class="ms-opt${sel ? ' selected' : ''}" data-id="${e.id}">
            ${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
            <span class="ms-opt-name">${ASMS.Utils.escapeHtml(e.fullName)}</span>
            ${e.position ? `<span class="ms-opt-tag">${ASMS.Utils.escapeHtml(e.position)}</span>` : ''}
            ${sel ? '<i data-lucide="check" class="ms-opt-check"></i>' : ''}
          </div>`;
        }).join('') || '<div class="ms-empty">Không tìm thấy</div>';
        if (typeof lucide !== 'undefined') lucide.createIcons({ nodes: [mOptsEl] });
      };

      const toggleMStaff = (id) => {
        const idx = this._modalStaff.indexOf(id);
        if (idx >= 0) this._modalStaff.splice(idx, 1); else this._modalStaff.push(id);
        renderMList(); renderMOpts(mSearchEl ? mSearchEl.value : '');
      };

      const closeMPop = () => { if (mPopEl) mPopEl.style.display = 'none'; };
      mAddBtn?.addEventListener('click', () => {
        if (!mPopEl) return;
        const isOpen = mPopEl.style.display !== 'none';
        mPopEl.style.display = isOpen ? 'none' : 'block';
        if (!isOpen) { renderMOpts(''); if (mSearchEl) { mSearchEl.value = ''; mSearchEl.focus(); } }
      });
      mSearchEl?.addEventListener('input', () => renderMOpts(mSearchEl.value));
      mSearchEl?.addEventListener('blur', () => setTimeout(closeMPop, 150));
      mOptsEl?.addEventListener('mousedown', e => {
        const row = e.target.closest('.ms-opt'); if (!row) return;
        e.preventDefault(); toggleMStaff(row.dataset.id);
      });
      mListEl?.addEventListener('click', e => {
        const x = e.target.closest('.subs-x'); if (!x) return;
        toggleMStaff(x.dataset.id);
      });
      renderMList();
    }
  },

  // ─── Dịch vụ & phí (line items) ──────────────────────────────────────────

  // Chuẩn hóa serviceItems từ KH; migrate dữ liệu cũ (services[] + monthlyFee) nếu cần.
  _migrateServiceItems(c) {
    if (Array.isArray(c.serviceItems)) {
      return c.serviceItems.map(x => ({
        serviceId:   x.serviceId   || '',
        serviceName: x.serviceName || '',
        billingType: x.billingType === 'one-time' ? 'one-time' : 'monthly',
        agreedPrice: +x.agreedPrice || 0
      }));
    }
    // Migrate từ dữ liệu cũ: services[] (tên) + monthlyFee (tổng phí tháng)
    const items   = [];
    const names   = Array.isArray(c.services) ? c.services.filter(Boolean) : [];
    const fee     = +c.monthlyFee || 0;
    const catalog = ASMS.Store.getAll('services');
    if (names.length) {
      // Gán toàn bộ phí cũ vào dòng đầu để giữ MRR = monthlyFee; admin chia lại sau.
      names.forEach((nm, i) => {
        const match = catalog.find(sv => sv.name === nm);
        items.push({
          serviceId:   match ? match.id : '',
          serviceName: nm,
          billingType: 'monthly',
          agreedPrice: i === 0 ? fee : 0
        });
      });
    } else if (fee > 0) {
      items.push({ serviceId: '', serviceName: 'Phí dịch vụ', billingType: 'monthly', agreedPrice: fee });
    }
    return items;
  },

  _renderSvcRows() {
    const tbody = document.getElementById('cust-svc-body');
    if (!tbody) return;
    const editable = this._svcEditable;
    const colspan  = editable ? 4 : 3;
    const catalog  = ASMS.Store.getAll('services').filter(s => s.isActive !== false);

    if (!this._svcItems.length) {
      tbody.innerHTML = `<tr><td colspan="${colspan}" style="padding:14px;text-align:center;color:var(--color-text-tertiary);">
        Chưa có dịch vụ nào${editable ? ' — bấm “+ Thêm dịch vụ”' : ''}</td></tr>`;
      this._updateSvcSummary();
      return;
    }

    const dis = editable ? '' : 'disabled';
    tbody.innerHTML = this._svcItems.map((s, i) => {
      const inCatalog = s.serviceId && catalog.some(sv => sv.id === s.serviceId);
      let opts = `<option value="">— Chọn dịch vụ —</option>` +
        catalog.map(sv => `<option value="${sv.id}" data-price="${sv.defaultPrice||0}" data-billing="${sv.defaultBilling||'monthly'}" ${s.serviceId===sv.id?'selected':''}>${ASMS.Utils.escapeHtml(sv.name)}</option>`).join('');
      // Dịch vụ cũ (free-text) hoặc đã xóa khỏi danh mục → vẫn hiện tên đã lưu
      if (!inCatalog && s.serviceName) {
        opts = `<option value="__legacy__" selected>${ASMS.Utils.escapeHtml(s.serviceName)} (cũ — chọn lại)</option>` + opts;
      }
      return `
      <tr data-idx="${i}" style="border-bottom:1px solid var(--color-border);">
        <td style="padding:5px 8px;">
          <select class="form-select svc-name-sel" data-idx="${i}" style="font-size:0.82rem;padding:4px 8px;width:100%;" ${dis}>${opts}</select>
        </td>
        <td style="padding:5px 8px;">
          <select class="form-select svc-billing-sel" data-idx="${i}" style="font-size:0.82rem;padding:4px 8px;width:100%;" ${dis}>
            <option value="monthly"  ${s.billingType!=='one-time'?'selected':''}>📅 Hàng tháng</option>
            <option value="one-time" ${s.billingType==='one-time'?'selected':''}>⚡ 1 lần</option>
          </select>
        </td>
        <td style="padding:5px 8px;">
          <input type="number" class="form-input svc-price-inp" data-idx="${i}" value="${s.agreedPrice||''}" min="0" step="100000" style="text-align:right;font-size:0.82rem;padding:4px 8px;width:100%;" ${dis}>
        </td>
        ${editable ? `<td style="text-align:center;">
          <button type="button" class="svc-del-btn" data-idx="${i}" title="Xóa dòng"
            style="background:none;border:none;cursor:pointer;color:var(--color-danger);font-size:1.2rem;line-height:1;padding:0 4px;">×</button>
        </td>` : ''}
      </tr>`;
    }).join('');

    this._updateSvcSummary();
    if (window.lucide) lucide.createIcons();
  },

  _updateSvcSummary() {
    const items = this._svcItems || [];
    const mrr = items.filter(s => s.billingType !== 'one-time').reduce((a, s) => a + (+s.agreedPrice || 0), 0);
    const one = items.filter(s => s.billingType === 'one-time').reduce((a, s) => a + (+s.agreedPrice || 0), 0);
    const mrrEl = document.getElementById('cust-svc-mrr');
    const oneEl = document.getElementById('cust-svc-onetime');
    if (mrrEl) mrrEl.textContent = mrr ? ASMS.Utils.formatCurrency(mrr) : '—';
    if (oneEl) oneEl.textContent = one ? ASMS.Utils.formatCurrency(one) : '—';
  },

  // ─── Lập hóa đơn từ dịch vụ KH (bridge serviceItems → invoices) ───────────
  _showGenerateInvoicesModal(customerId) {
    if (!ASMS.Auth.canEdit('finance')) {
      ASMS.Utils.showNotification('Bạn không có quyền lập hóa đơn', 'error');
      return;
    }
    const c = ASMS.Store.getById('customers', customerId);
    if (!c) return;
    const items = (Array.isArray(c.serviceItems) ? c.serviceItems : [])
      .filter(s => (s.serviceName || s.serviceId) && (+s.agreedPrice > 0));
    if (!items.length) {
      ASMS.Utils.showNotification('KH chưa có dịch vụ có phí. Bấm "Chỉnh sửa" → mục "Dịch vụ đăng ký & Phí" để thêm dịch vụ trước.', 'warning');
      return;
    }

    const now    = new Date();
    const ym     = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const today  = now.toISOString().split('T')[0];
    const due    = new Date(now.getTime() + 15 * 86400000).toISOString().split('T')[0];
    const fmtMY  = v => { const [y, m] = v.split('-'); return `${m}/${y}`; };
    const existing = ASMS.Store.query('invoices', inv => inv.customerId === customerId);
    const CAT_LABEL = { accounting: 'Dịch vụ kế toán', tax: 'Tư vấn thuế', insurance: 'BHXH', payroll: 'Tính lương', consulting: 'Tư vấn', other: 'Khác' };

    const rows = items.map((s, i) => {
      const isMonthly = s.billingType !== 'one-time';
      const dupe = isMonthly && s.serviceId && existing.some(inv => inv.serviceId === s.serviceId && inv.period === ym);
      return `
        <tr style="border-bottom:1px solid var(--color-border);">
          <td style="padding:6px 8px;text-align:center;">
            <input type="checkbox" class="gi-check" data-idx="${i}" ${dupe ? '' : 'checked'}>
          </td>
          <td style="padding:6px 8px;">${ASMS.Utils.escapeHtml(s.serviceName || '—')}
            ${dupe ? `<div style="font-size:0.7rem;color:#d97706;">⚠ đã có HĐ kỳ ${fmtMY(ym)}</div>` : ''}
          </td>
          <td style="padding:6px 8px;text-align:center;font-size:0.78rem;">${isMonthly ? '📅 Hàng tháng' : '⚡ 1 lần'}</td>
          <td style="padding:6px 8px;">
            <input type="number" class="form-input gi-amount" data-idx="${i}" value="${+s.agreedPrice || 0}" min="0" step="100000"
              style="width:130px;text-align:right;font-size:0.82rem;padding:4px 8px;">
          </td>
        </tr>`;
    }).join('');

    const content = `
      <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:12px;">
        Tạo hóa đơn cho <strong>${ASMS.Utils.escapeHtml(c.companyName || c.name)}</strong> từ dịch vụ đã đăng ký.
        Mỗi dòng được tích → 1 hóa đơn, sẽ xuất hiện trong phân hệ Tài chính.
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Kỳ hóa đơn (cho phí hàng tháng)</label>
          <input type="month" class="form-input" id="gi-period" value="${ym}">
        </div>
        <div class="form-group">
          <label class="form-label">Trạng thái</label>
          <select class="form-select" id="gi-status">
            <option value="pending">Chờ thanh toán</option>
            <option value="paid">Đã thanh toán</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Ngày phát hành</label>
          <input type="date" class="form-input" id="gi-issue" value="${today}">
        </div>
        <div class="form-group">
          <label class="form-label">Hạn thanh toán</label>
          <input type="date" class="form-input" id="gi-due" value="${due}">
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:0.82rem;margin-top:6px;">
        <thead>
          <tr style="background:rgba(127,127,127,0.07);">
            <th style="width:34px;"></th>
            <th style="text-align:left;padding:6px 8px;">Dịch vụ</th>
            <th style="padding:6px 8px;">Loại phí</th>
            <th style="padding:6px 8px;text-align:right;">Số tiền</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;

    const modal = ASMS.Utils.createModal({
      title: '<i data-lucide="file-plus" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Lập hóa đơn từ dịch vụ',
      body: content,
      size: 'lg',
      saveText: 'Tạo hóa đơn',
      onSave: (overlay, hide) => {
        const period    = overlay.querySelector('#gi-period').value || ym;
        const status    = overlay.querySelector('#gi-status').value;
        const issueDate = overlay.querySelector('#gi-issue').value || today;
        const dueDate   = overlay.querySelector('#gi-due').value || '';
        const paidDate  = status === 'paid' ? issueDate : null;
        const existNow  = ASMS.Store.query('invoices', inv => inv.customerId === customerId);

        let created = 0, skipped = 0;
        overlay.querySelectorAll('.gi-check:checked').forEach(cb => {
          const i = +cb.dataset.idx;
          const s = items[i];
          if (!s) return;
          const amount = parseFloat(overlay.querySelector(`.gi-amount[data-idx="${i}"]`)?.value) || 0;
          if (amount <= 0) { skipped++; return; }
          const isMonthly = s.billingType !== 'one-time';
          // Dedup lần cuối khi tạo (phí tháng theo serviceId + kỳ)
          if (isMonthly && s.serviceId && existNow.some(inv => inv.serviceId === s.serviceId && inv.period === period)) {
            skipped++; return;
          }
          const svc = s.serviceId ? ASMS.Store.getById('services', s.serviceId) : null;
          const category = svc ? (CAT_LABEL[svc.category] || 'Khác') : 'Dịch vụ';
          const description = isMonthly
            ? `Phí ${s.serviceName} - kỳ ${fmtMY(period)}`
            : `Phí ${s.serviceName} (thu 1 lần)`;
          ASMS.Store.add('invoices', {
            customerId, description, amount, category, status, issueDate, dueDate, paidDate,
            billingType: isMonthly ? 'monthly' : 'one-time',
            serviceId:   s.serviceId || '',
            serviceName: s.serviceName || '',
            period:      isMonthly ? period : null
          });
          created++;
        });

        if (created) {
          ASMS.ActivityLog.log(`Lập ${created} hóa đơn từ dịch vụ KH "${c.companyName || c.name}"`, 'finance', { customerId, created });
          ASMS.Utils.showNotification(`Đã tạo ${created} hóa đơn${skipped ? `, bỏ qua ${skipped} dòng (trùng kỳ / tiền = 0)` : ''}`, 'success');
          hide();
          if (this._detailCustomerId === customerId) this._reRenderPage();
        } else {
          ASMS.Utils.showNotification(skipped ? `Bỏ qua ${skipped} dòng (trùng kỳ / tiền = 0)` : 'Chưa chọn dịch vụ nào', 'warning');
        }
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  },

  // ─── Thu tiền nhanh & gạch nợ (settle toàn bộ hóa đơn chưa thu của KH) ─────
  _autoReceiptCustomer(customerId) {
    if (!ASMS.Auth.canEdit('finance')) {
      ASMS.Utils.showNotification('Bạn không có quyền thu tiền', 'error');
      return;
    }
    const c = ASMS.Store.getById('customers', customerId);
    if (!c) return;
    const unpaid = ASMS.Store.query('invoices', inv => inv.customerId === customerId && inv.status !== 'paid');
    if (!unpaid.length) {
      ASMS.Utils.showNotification('Khách hàng này không có công nợ cần thu', 'info');
      return;
    }
    const remOf = inv => Math.max(0, (inv.amount || 0) - (inv.paidAmount || 0));
    const totalDebt = unpaid.reduce((s, inv) => s + remOf(inv), 0);
    const today = new Date().toISOString().split('T')[0];

    const listHtml = unpaid.map(inv => `
      <tr style="border-bottom:1px solid var(--color-border);">
        <td style="padding:5px 8px;"><code>${ASMS.Utils.escapeHtml(inv.id)}</code></td>
        <td style="padding:5px 8px;">${ASMS.Utils.escapeHtml(inv.description || '—')}</td>
        <td style="padding:5px 8px;text-align:right;font-weight:600;">${ASMS.Utils.formatCurrency(remOf(inv))}</td>
      </tr>`).join('');

    const content = `
      <div style="font-size:0.85rem;margin-bottom:12px;">
        Thu tiền & gạch nợ toàn bộ hóa đơn chưa thanh toán của
        <strong>${ASMS.Utils.escapeHtml(c.companyName || c.name)}</strong>:
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:0.82rem;margin-bottom:12px;">
        <thead>
          <tr style="background:rgba(127,127,127,0.07);">
            <th style="text-align:left;padding:6px 8px;">Mã HĐ</th>
            <th style="text-align:left;padding:6px 8px;">Diễn giải</th>
            <th style="text-align:right;padding:6px 8px;">Còn nợ</th>
          </tr>
        </thead>
        <tbody>${listHtml}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:8px;text-align:right;font-weight:700;">Tổng thu</td>
            <td style="padding:8px;text-align:right;font-weight:800;color:var(--color-success);">${ASMS.Utils.formatCurrency(totalDebt)}</td>
          </tr>
        </tfoot>
      </table>
      <div class="form-group">
        <label class="form-label">Ngày thu tiền</label>
        <input type="date" class="form-input" id="ar-date" value="${today}" style="max-width:200px;">
      </div>`;

    const modal = ASMS.Utils.createModal({
      title: '<i data-lucide="hand-coins" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;color:var(--color-success);"></i>Thu tiền & gạch nợ',
      body: content,
      size: 'lg',
      saveText: `Xác nhận thu ${ASMS.Utils.formatCurrency(totalDebt)}`,
      onSave: (overlay, hide) => {
        const payDate = overlay.querySelector('#ar-date').value || today;
        let count = 0, sum = 0;
        unpaid.forEach(inv => {
          const rem = remOf(inv);
          if (rem <= 0) return;
          ASMS.Store.update('invoices', inv.id, { status: 'paid', paidDate: payDate, paidAmount: (inv.amount || 0) });
          ASMS.Store.add('payments', {
            invoiceId: inv.id, customerId, amount: rem, paymentDate: payDate,
            type: 'full', notes: 'Thu nhanh & gạch nợ từ danh sách KH'
          });
          count++; sum += rem;
        });
        ASMS.ActivityLog.log(`Thu tiền & gạch nợ ${count} hóa đơn KH "${c.companyName || c.name}" — ${ASMS.Utils.formatCurrency(sum)}`, 'debt', { customerId, count, sum });
        ASMS.Utils.showNotification(`Đã thu ${ASMS.Utils.formatCurrency(sum)}, gạch nợ ${count} hóa đơn`, 'success');
        hide();
        this._refreshTable();
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  },

  _saveCustomer(customerId, modal) {
    const g = id => document.getElementById(id);
    const companyName = g('cust-companyName')?.value.trim();
    if (!companyName) { ASMS.Utils.showNotification('Vui lòng nhập tên công ty', 'error'); return; }

    const data = {
      companyName,
      shortName:       g('cust-shortName')?.value.trim() || '',
      taxCode:         g('cust-taxCode')?.value.trim() || '',
      managingOffice:  g('cust-managingOffice')?.value.trim() || '',
      address:         g('cust-address')?.value.trim() || '',
      status:          g('cust-status')?.value || 'active',
      businessStatus:  g('cust-businessStatus')?.value || 'operating',
      contactPerson:   g('cust-contactPerson')?.value.trim() || '',
      contactTitle:    g('cust-contactTitle')?.value.trim() || '',
      contactEmail:    g('cust-contactEmail')?.value.trim() || '',
      contactPhone:    g('cust-contactPhone')?.value.trim() || '',
      contact2Person:  g('cust-contact2Person')?.value.trim() || '',
      contact2Email:   g('cust-contact2Email')?.value.trim() || '',
      contact2Phone:   g('cust-contact2Phone')?.value.trim() || '',
      contractStart:   g('cust-contractStart')?.value || null,
      contractEnd:     g('cust-contractEnd')?.value || null,
      notes:           g('cust-notes')?.value.trim() || ''
    };

    // Dịch vụ & phí: chỉ ghi khi có quyền SỬA phí — tránh xóa dữ liệu khi NV thường lưu form.
    // Ghi đồng thời: serviceItems (nguồn chuẩn), services[] (cache tên — giữ tương thích reader cũ),
    // monthlyFee (cache tổng phí tháng — giữ tương thích báo cáo).
    if (this._svcEditable && Array.isArray(this._svcItems)) {
      const items = this._svcItems
        .map(s => ({
          serviceId:   s.serviceId || '',
          serviceName: s.serviceName || '',
          billingType: s.billingType === 'one-time' ? 'one-time' : 'monthly',
          agreedPrice: +s.agreedPrice || 0
        }))
        .filter(s => s.serviceName || s.serviceId);
      data.serviceItems = items;
      data.services     = items.map(s => s.serviceName).filter(Boolean);
      data.monthlyFee   = items
        .filter(s => s.billingType !== 'one-time')
        .reduce((a, s) => a + (+s.agreedPrice || 0), 0);
    }

    // Độ phức tạp (4 cấp) + phần hành xử lý
    const lvlEl = g('cust-complexity');
    if (lvlEl) data.complexityLevel = parseInt(lvlEl.value) || null;
    data.workloadItems = [...document.querySelectorAll('#customer-form .cwl-check:checked')].map(cb => ({
      key:    cb.dataset.key,
      label:  cb.dataset.label,
      volume: (document.querySelector(`#customer-form .cwl-vol[data-key="${cb.dataset.key}"]`)?.value || '').trim()
    }));

    // Chỉ ghi assignedStaffIds khi có quyền — tránh overwrite khi nhân viên lưu form
    if (ASMS.Auth.canEdit('customers')) {
      data.assignedStaffIds = this._modalStaff || [];
    }

    if (customerId) {
      ASMS.Store.update('customers', customerId, data);
      ASMS.ActivityLog.log(`Cập nhật khách hàng "${data.companyName}"`, 'customer', { customerId, ...data });
      ASMS.Utils.showNotification('Đã cập nhật khách hàng thành công', 'success');
    } else {
      const newC = ASMS.Store.add('customers', data);
      ASMS.ActivityLog.log(`Thêm khách hàng mới "${data.companyName}"`, 'customer', { customerId: newC.id, ...data });
      ASMS.Utils.showNotification('Đã thêm khách hàng mới thành công', 'success');
    }
    modal.hide();
    this._modalStaff = [];
    this._svcItems = [];
    if (this._detailCustomerId === customerId) this._reRenderPage();
    else {
      const se = document.getElementById('customer-stats');
      if (se) se.innerHTML = this._renderStatCards();
      this._refreshTable();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  },

  // ─── Contract Modal ──────────────────────────────────────────────────────

  _showContractModal(customerId, contractId) {
    const customer = ASMS.Store.getById('customers', customerId);
    if (!customer) return;
    const isEdit = !!contractId;
    const contracts = customer.contracts || [];
    const ct = isEdit ? (contracts.find(c => c.id === contractId) || {}) : {};

    const amendHtml = (ct.amendments||[]).map((am, i) => `
      <div class="form-row" style="background:var(--color-bg-tertiary);padding:8px;border-radius:6px;margin-bottom:6px;">
        <div class="form-group" style="flex:1">
          <input type="date" class="form-input form-input--sm" name="am-date-${i}" value="${am.date||''}">
        </div>
        <div class="form-group" style="flex:3">
          <input type="text" class="form-input form-input--sm" name="am-desc-${i}" value="${ASMS.Utils.escapeHtml(am.description||'')}" placeholder="Mô tả thay đổi">
        </div>
        <div class="form-group" style="flex:1">
          <input type="number" class="form-input form-input--sm" name="am-val-${i}" value="${am.value||''}" placeholder="Giá trị mới">
        </div>
        <button type="button" class="btn btn--sm btn--danger btn--icon rm-amendment" data-idx="${i}" style="flex-shrink:0;align-self:center;"><i data-lucide="x" style="width:12px;height:12px;"></i></button>
      </div>`).join('');

    const content = `
      <form id="contract-form">
        <div class="form-row">
          <div class="form-group" style="flex:2">
            <label class="form-label">Tên / Tiêu đề hợp đồng <span style="color:red">*</span></label>
            <input type="text" class="form-input" id="ct-name" value="${ASMS.Utils.escapeHtml(ct.name||'')}" placeholder="VD: HĐ dịch vụ kế toán 2025">
          </div>
          <div class="form-group" style="flex:1">
            <label class="form-label">Số hợp đồng</label>
            <input type="text" class="form-input" id="ct-number" value="${ASMS.Utils.escapeHtml(ct.number||'')}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Loại hợp đồng</label>
            <input type="text" class="form-input" id="ct-type" value="${ASMS.Utils.escapeHtml(ct.type||'')}" placeholder="VD: Dịch vụ kế toán, Tư vấn thuế">
          </div>
          <div class="form-group">
            <label class="form-label">Trạng thái</label>
            <select class="form-select" id="ct-status">
              <option value="active"   ${(ct.status==='active'  ||!ct.status)?'selected':''}>Còn hiệu lực</option>
              <option value="pending"  ${ct.status==='pending'  ?'selected':''}>Chờ ký</option>
              <option value="expired"  ${ct.status==='expired'  ?'selected':''}>Hết hạn</option>
              <option value="canceled" ${ct.status==='canceled' ?'selected':''}>Đã hủy</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Giá trị hợp đồng (VNĐ)</label>
            <input type="number" class="form-input" id="ct-value" value="${ct.value||''}" min="0">
          </div>
          <div class="form-group">
            <label class="form-label">Ngày ký</label>
            <input type="date" class="form-input" id="ct-signDate" value="${ct.signDate||''}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ngày bắt đầu</label>
            <input type="date" class="form-input" id="ct-startDate" value="${ct.startDate||''}">
          </div>
          <div class="form-group">
            <label class="form-label">Ngày kết thúc</label>
            <input type="date" class="form-input" id="ct-endDate" value="${ct.endDate||''}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Ghi chú</label>
          <textarea class="form-textarea" id="ct-notes" rows="2">${ASMS.Utils.escapeHtml(ct.notes||'')}</textarea>
        </div>

        <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:var(--color-accent);margin:14px 0 10px;padding-bottom:6px;border-bottom:1px solid var(--color-border);">
          🔄 Lịch sử thay đổi / Phụ lục
        </div>
        <div id="amendments-list">${amendHtml}</div>
        <button type="button" class="btn btn--secondary btn--sm" id="btn-add-amendment">
          <i data-lucide="plus"></i> Thêm phụ lục
        </button>
      </form>`;

    const modal = ASMS.Utils.createModal({
      title: isEdit ? 'Chỉnh sửa hợp đồng' : 'Thêm hợp đồng mới',
      content,
      onSave: () => {
        const name = document.getElementById('ct-name')?.value.trim();
        if (!name) { ASMS.Utils.showNotification('Vui lòng nhập tên hợp đồng', 'warning'); return; }
        const form = document.getElementById('contract-form');
        const amRows = form.querySelectorAll('#amendments-list > div');
        const amendments = [...amRows].map((_, i) => ({
          date:        form.querySelector(`[name="am-date-${i}"]`)?.value || '',
          description: form.querySelector(`[name="am-desc-${i}"]`)?.value.trim() || '',
          value:       parseFloat(form.querySelector(`[name="am-val-${i}"]`)?.value) || 0,
        })).filter(a => a.description || a.date);

        const ctData = {
          id:        ct.id || ASMS.Utils.generateId('CT'),
          name,
          number:    document.getElementById('ct-number')?.value.trim() || '',
          type:      document.getElementById('ct-type')?.value.trim() || '',
          status:    document.getElementById('ct-status')?.value || 'active',
          value:     parseFloat(document.getElementById('ct-value')?.value) || 0,
          signDate:  document.getElementById('ct-signDate')?.value || null,
          startDate: document.getElementById('ct-startDate')?.value || null,
          endDate:   document.getElementById('ct-endDate')?.value || null,
          notes:     document.getElementById('ct-notes')?.value.trim() || '',
          amendments
        };

        const updContracts = isEdit
          ? contracts.map(c => c.id === contractId ? ctData : c)
          : [...contracts, ctData];
        ASMS.Store.update('customers', customerId, { contracts: updContracts });
        ASMS.Utils.showNotification(isEdit ? 'Đã cập nhật hợp đồng' : 'Đã thêm hợp đồng mới', 'success');
        modal.hide();
        this._reRenderPage();
      },
      onCancel: () => modal.hide()
    });
    modal.show();

    // Wire amendment buttons
    document.getElementById('btn-add-amendment')?.addEventListener('click', () => {
      const list = document.getElementById('amendments-list');
      const idx = list.children.length;
      const div = document.createElement('div');
      div.className = 'form-row';
      div.style.cssText = 'background:var(--color-bg-tertiary);padding:8px;border-radius:6px;margin-bottom:6px;';
      div.innerHTML = `
        <div class="form-group" style="flex:1"><input type="date" class="form-input form-input--sm" name="am-date-${idx}"></div>
        <div class="form-group" style="flex:3"><input type="text" class="form-input form-input--sm" name="am-desc-${idx}" placeholder="Mô tả thay đổi"></div>
        <div class="form-group" style="flex:1"><input type="number" class="form-input form-input--sm" name="am-val-${idx}" placeholder="Giá trị mới"></div>
        <button type="button" class="btn btn--sm btn--danger btn--icon rm-amendment" data-idx="${idx}" style="flex-shrink:0;align-self:center;"><i data-lucide="x" style="width:12px;height:12px;"></i></button>`;
      list.appendChild(div);
      if (typeof lucide !== 'undefined') lucide.createIcons({ nodes: [div] });
    });

    document.getElementById('amendments-list')?.addEventListener('click', e => {
      const rm = e.target.closest('.rm-amendment');
      if (rm) rm.closest('div.form-row').remove();
    });
  },

  // ─── Staff Modal ────────────────────────────────────────────────────────

  _showStaffModal(customerId) {
    const customer = ASMS.Store.getById('customers', customerId);
    if (!customer || !ASMS.Auth.canEdit('customers')) return;

    const employees = ASMS.Store.getAll('employees');
    const empById   = new Map(employees.map(e => [e.id, e]));
    let selIds = (customer.assignedStaffIds || []).filter(id => empById.has(id));

    const content = `
      <div style="margin-bottom:12px;font-size:0.82rem;color:var(--color-text-secondary);">
        Chọn nhân viên phụ trách cho <strong>${ASMS.Utils.escapeHtml(customer.companyName)}</strong>.
        Danh sách này kiểm soát nhân viên nào có thể xem KH này.
      </div>
      <div class="subs-list" id="staff-modal-list"></div>
      <div class="subs-add-wrap">
        <button type="button" class="subs-add-btn" id="staff-modal-add-btn">
          <i data-lucide="plus" style="width:14px;height:14px;"></i> Thêm nhân viên
        </button>
        <div class="subs-popover" id="staff-modal-pop" style="display:none;">
          <input type="text" class="ms-search" id="staff-modal-search" placeholder="Tìm nhân viên..."
                 autocomplete="off" style="border:none;border-bottom:1px solid var(--color-border);border-radius:0;">
          <div class="ms-options" id="staff-modal-options"></div>
        </div>
      </div>`;

    const modal = ASMS.Utils.createModal({
      title: 'Phân công nhân viên phụ trách',
      content,
      onSave: () => {
        ASMS.Store.update('customers', customerId, { assignedStaffIds: [...selIds] });
        ASMS.ActivityLog.log(`Cập nhật nhân viên phụ trách KH "${customer.companyName}"`, 'customer', { customerId, assignedStaffIds: selIds });
        ASMS.Utils.showNotification('Đã cập nhật nhân viên phụ trách', 'success');
        modal.hide();
        this._reRenderPage();
      },
      onCancel: () => modal.hide()
    });
    modal.show();

    const listEl   = document.getElementById('staff-modal-list');
    const addBtn   = document.getElementById('staff-modal-add-btn');
    const popEl    = document.getElementById('staff-modal-pop');
    const searchEl = document.getElementById('staff-modal-search');
    const optsEl   = document.getElementById('staff-modal-options');

    const renderList = () => {
      if (!listEl) return;
      listEl.innerHTML = selIds.length
        ? selIds.map(id => {
            const e = empById.get(id); if (!e) return '';
            return `<div class="subs-row">
              <span class="subs-row-main">
                ${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
                <span style="font-size:0.85rem;">${ASMS.Utils.escapeHtml(e.fullName)}</span>
                ${e.position ? `<span style="font-size:0.72rem;color:var(--color-text-tertiary);">${ASMS.Utils.escapeHtml(e.position)}</span>` : ''}
              </span>
              <button type="button" class="subs-x" data-id="${id}" title="Bỏ phân công">
                <i data-lucide="x" style="width:13px;height:13px;"></i>
              </button>
            </div>`;
          }).join('')
        : '<div class="subs-empty">Chưa có nhân viên phụ trách</div>';
      if (typeof lucide !== 'undefined') lucide.createIcons({ nodes: [listEl] });
    };

    const renderOpts = (filter = '') => {
      if (!optsEl) return;
      const f = filter.trim().toLowerCase();
      const filtered = employees.filter(e => !f
        || (e.fullName || '').toLowerCase().includes(f)
        || (e.department || '').toLowerCase().includes(f));
      optsEl.innerHTML = filtered.length
        ? filtered.map(e => {
            const sel = selIds.includes(e.id);
            return `<div class="ms-opt${sel ? ' selected' : ''}" data-id="${e.id}">
              ${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
              <span class="ms-opt-name">${ASMS.Utils.escapeHtml(e.fullName)}</span>
              ${e.position ? `<span class="ms-opt-tag">${ASMS.Utils.escapeHtml(e.position)}</span>` : ''}
              ${sel ? '<i data-lucide="check" class="ms-opt-check"></i>' : ''}
            </div>`;
          }).join('')
        : '<div class="ms-empty">Không tìm thấy</div>';
      if (typeof lucide !== 'undefined') lucide.createIcons({ nodes: [optsEl] });
    };

    const toggleStaff = (id) => {
      const idx = selIds.indexOf(id);
      if (idx >= 0) selIds.splice(idx, 1); else selIds.push(id);
      renderList();
      renderOpts(searchEl ? searchEl.value : '');
    };

    const closePop = () => { if (popEl) popEl.style.display = 'none'; };
    addBtn?.addEventListener('click', () => {
      if (!popEl) return;
      const isOpen = popEl.style.display !== 'none';
      popEl.style.display = isOpen ? 'none' : 'block';
      if (!isOpen) { renderOpts(''); if (searchEl) { searchEl.value = ''; searchEl.focus(); } }
    });
    searchEl?.addEventListener('input', () => renderOpts(searchEl.value));
    searchEl?.addEventListener('blur', () => setTimeout(closePop, 150));
    optsEl?.addEventListener('mousedown', e => {
      const row = e.target.closest('.ms-opt'); if (!row) return;
      e.preventDefault();
      toggleStaff(row.dataset.id);
    });
    listEl?.addEventListener('click', e => {
      const x = e.target.closest('.subs-x'); if (!x) return;
      toggleStaff(x.dataset.id);
    });

    renderList();
  },

  async _deleteContract(customerId, contractId) {
    const customer = ASMS.Store.getById('customers', customerId);
    if (!customer) return;
    const ct = (customer.contracts||[]).find(c => c.id === contractId);
    if (!ct) return;
    const confirmed = await ASMS.Utils.showConfirm(`Xóa hợp đồng "${ct.name}"?`);
    if (!confirmed) return;
    const updated = (customer.contracts||[]).filter(c => c.id !== contractId);
    ASMS.Store.update('customers', customerId, { contracts: updated });
    ASMS.Utils.showNotification('Đã xóa hợp đồng', 'success');
    this._reRenderPage();
  },

  // ─── Delete Customer ────────────────────────────────────────────────────

  async _deleteCustomer(customerId) {
    const customer = ASMS.Store.getById('customers', customerId);
    if (!customer) return;
    const relTasks    = ASMS.Store.query('tasks', t => t.customerId === customerId);
    const relInvoices = ASMS.Store.query('invoices', inv => inv.customerId === customerId);
    let msg = `Bạn có chắc muốn xóa khách hàng "${customer.companyName}"?`;
    if (relTasks.length > 0 || relInvoices.length > 0)
      msg += `\n\nKhách hàng có ${relTasks.length} công việc và ${relInvoices.length} hóa đơn liên quan.`;
    const confirmed = await ASMS.Utils.showConfirm(msg);
    if (!confirmed) return;
    ASMS.Store.remove('customers', customerId);
    ASMS.ActivityLog.log(`Xóa khách hàng "${customer.companyName}"`, 'customer', { customerId });
    ASMS.Utils.showNotification('Đã xóa khách hàng thành công', 'success');
    if (this._detailCustomerId === customerId) this._detailCustomerId = null;
    this._reRenderPage();
  },

  // ─── Export ─────────────────────────────────────────────────────────────

  _exportCustomers() {
    const showFees = ASMS.Auth.canViewSection('customers_fees');
    const showContacts = ASMS.Auth.canViewSection('customers_contacts');
    const customers = this._getSortedCustomers(this._getFilteredCustomers());
    const exportData = customers.map(c => ({
      'Mã KH': c.id,
      'Tên công ty': c.companyName,
      'Tên viết tắt': c.shortName || '',
      'MST': c.taxCode || '',
      'Văn phòng QL': c.managingOffice || '',
      'Địa chỉ': c.address || '',
      ...(showContacts ? {
        'Người liên hệ': c.contactPerson || '',
        'Chức vụ': c.contactTitle || '',
        'Email': c.contactEmail || '',
        'Điện thoại': c.contactPhone || '',
      } : {}),
      ...(showFees ? { 'Phí hàng tháng': c.monthlyFee || 0 } : {}),
      'Trạng thái HĐ': { active: 'Đang HĐ', inactive: 'Tạm ngưng', suspended: 'Đã ngưng' }[c.status] || 'Đang HĐ',
      'Trạng thái DN': { operating: 'Đang HĐ', suspended: 'Tạm ngưng', dissolved: 'Giải thể', bankrupt: 'Phá sản' }[c.businessStatus] || 'Đang HĐ',
      'Số nhân sự': this._getCustomerStaff(c.id).length,
      'Dịch vụ': (c.services || []).join(', ')
    }));
    const columns = [
      { header: 'Mã KH',         key: 'Mã KH',         width: 10 },
      { header: 'Tên công ty',   key: 'Tên công ty',   width: 28 },
      { header: 'Tên viết tắt', key: 'Tên viết tắt', width: 14 },
      { header: 'MST',           key: 'MST',           width: 14 },
      { header: 'Văn phòng QL', key: 'Văn phòng QL', width: 20 },
      { header: 'Địa chỉ',      key: 'Địa chỉ',      width: 28 },
      ...(showContacts ? [
        { header: 'Người liên hệ',key: 'Người liên hệ',width: 18 },
        { header: 'Chức vụ',      key: 'Chức vụ',      width: 16 },
        { header: 'Email',         key: 'Email',         width: 24 },
        { header: 'Điện thoại',   key: 'Điện thoại',   width: 14 },
      ] : []),
      ...(showFees ? [{ header: 'Phí hàng tháng',key:'Phí hàng tháng',width:14 }] : []),
      { header: 'Trạng thái HĐ',key: 'Trạng thái HĐ',width:14 },
      { header: 'Trạng thái DN',key: 'Trạng thái DN',width:14 },
      { header: 'Số nhân sự',   key: 'Số nhân sự',   width: 12 },
      { header: 'Dịch vụ',      key: 'Dịch vụ',      width: 24 },
    ];
    ASMS.Utils.exportToExcel(exportData, columns, 'Danh_sach_khach_hang');
    ASMS.ActivityLog.log('Xuất Excel danh sách khách hàng', 'customer', { count: exportData.length });
    ASMS.Utils.showNotification('Đã xuất file Excel thành công', 'success');
  }
};
