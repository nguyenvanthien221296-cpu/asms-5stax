/* ========================================
   ASMS - Employees & Payroll Page
   Employee management, performance & payroll
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Employees = {
  _viewMode: 'card', // 'card' or 'table'
  _currentTab: 'employees', // 'employees' or 'payroll'

  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Nhân viên & Lương</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Quản lý nhân sự và bảng lương</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--secondary" id="emp-export-btn">
            <i data-lucide="download"></i> Xuất Excel
          </button>
          <button class="btn btn--primary" id="emp-add-btn">
            <i data-lucide="user-plus"></i> Thêm nhân viên
          </button>
        </div>
      </div>

      <div class="page-content">
        <!-- Stat Cards -->
        <div class="stats-grid stats-grid--4" id="emp-stats"></div>

        <!-- Tabs -->
        <div class="tabs" style="margin-top: 24px;">
          <button class="tab-btn tab-btn--active" data-tab="employees">
            <i data-lucide="users" style="width:16px;height:16px;"></i> Nhân viên
          </button>
          <button class="tab-btn" data-tab="payroll">
            <i data-lucide="banknote" style="width:16px;height:16px;"></i> Bảng lương
          </button>
        </div>

        <!-- Employees Tab -->
        <div class="tab-content" id="tab-employees">
          <!-- View Toggle + Filter -->
          <div class="filter-bar" style="margin-top: 16px;">
            <div class="filter-group">
              <div class="search-box">
                <i data-lucide="search" style="width:16px;height:16px;color:var(--text-muted);"></i>
                <input type="text" class="form-input" placeholder="Tìm nhân viên..." id="emp-search">
              </div>
            </div>
            <div class="filter-group">
              <select class="form-select" id="emp-status-filter">
                <option value="">Tất cả trạng thái</option>
                <option value="active">✅ Đang làm việc</option>
                <option value="on_leave">⏸ Tạm dừng</option>
                <option value="resigned">🚫 Ngưng làm việc</option>
                <option value="pending_activation">⏳ Chờ xác nhận</option>
              </select>
              <div class="view-toggle">
                <button class="btn btn--sm btn--icon view-toggle-btn active" data-view="card" title="Xem dạng thẻ">
                  <i data-lucide="layout-grid" style="width:16px;height:16px;"></i>
                </button>
                <button class="btn btn--sm btn--icon view-toggle-btn" data-view="table" title="Xem dạng bảng">
                  <i data-lucide="list" style="width:16px;height:16px;"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- Card View -->
          <div id="emp-card-view" style="margin-top: 16px;"></div>
          <!-- Table View -->
          <div id="emp-table-view" style="margin-top: 16px; display:none;"></div>
        </div>

        <!-- Payroll Tab -->
        <div class="tab-content" id="tab-payroll" style="display:none;">
          <div style="margin-top:16px;">
            <div class="filter-bar">
              <div class="filter-group">
                <select class="form-select" id="payroll-month">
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
                <select class="form-select" id="payroll-year">
                  <option value="2025">2025</option>
                  <option value="2026" selected>2026</option>
                </select>
                <button class="btn btn--primary btn--sm" id="payroll-load-btn">
                  <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i> Tải bảng lương
                </button>
              </div>
            </div>
            <div class="table-container" style="margin-top:16px;" id="payroll-table-container">
              <p style="text-align:center;color:var(--text-muted);padding:40px;">Nhấn "Tải bảng lương" để xem bảng lương</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    this._renderStats();
    this._renderEmployeeCards();
    this._renderEmployeeTable();

    // Search
    document.getElementById('emp-search')?.addEventListener('input', ASMS.Utils.debounce(() => {
      this._renderEmployeeCards();
      this._renderEmployeeTable();
    }, 300));

    // Status filter
    document.getElementById('emp-status-filter')?.addEventListener('change', () => {
      this._renderEmployeeCards();
      this._renderEmployeeTable();
    });

    // View toggle
    document.querySelectorAll('.view-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.view-toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._viewMode = btn.dataset.view;
        document.getElementById('emp-card-view').style.display = this._viewMode === 'card' ? '' : 'none';
        document.getElementById('emp-table-view').style.display = this._viewMode === 'table' ? '' : 'none';
      });
    });

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('tab-btn--active'));
        tab.classList.add('tab-btn--active');
        this._currentTab = tab.dataset.tab;
        document.getElementById('tab-employees').style.display = this._currentTab === 'employees' ? '' : 'none';
        document.getElementById('tab-payroll').style.display = this._currentTab === 'payroll' ? '' : 'none';
      });
    });

    // Add employee
    document.getElementById('emp-add-btn')?.addEventListener('click', () => this._showEmployeeModal());

    // Export
    document.getElementById('emp-export-btn')?.addEventListener('click', () => this._exportToExcel());

    // Payroll
    document.getElementById('payroll-load-btn')?.addEventListener('click', () => this._loadPayroll());

    if (window.lucide) lucide.createIcons();
  },

  destroy() {
    // cleanup
  },

  _getFilteredEmployees() {
    let employees = ASMS.Store.getAll('employees');
    const search = document.getElementById('emp-search')?.value?.toLowerCase() || '';
    const status = document.getElementById('emp-status-filter')?.value || '';

    if (search) {
      employees = employees.filter(e =>
        e.fullName.toLowerCase().includes(search) ||
        e.email.toLowerCase().includes(search) ||
        e.id.toLowerCase().includes(search)
      );
    }
    if (status) {
      employees = employees.filter(e => e.status === status);
    }

    return employees;
  },

  _getEmployeePerformance(empId) {
    const tasks = ASMS.Store.getAll('tasks');
    const empTasks = tasks.filter(t => t.assigneeId === empId);
    const completed = empTasks.filter(t => t.status === 'completed');
    const onTime = completed.filter(t => {
      if (!t.completedDate || !t.dueDate) return true;
      return new Date(t.completedDate) <= new Date(t.dueDate);
    });
    const totalHours = empTasks.reduce((sum, t) => sum + (t.actualHours || 0), 0);
    const avgHours = completed.length > 0 ? (totalHours / completed.length).toFixed(1) : 0;

    return {
      total: empTasks.length,
      completed: completed.length,
      onTimeRate: completed.length > 0 ? Math.round((onTime.length / completed.length) * 100) : 0,
      avgHours: parseFloat(avgHours)
    };
  },

  _getEmpStatusInfo(status) {
    const map = {
      'pending_activation': { label: 'Chờ xác nhận', badge: 'badge--warning',  icon: 'clock'        },
      'active':             { label: 'Đang làm việc', badge: 'badge--success',  icon: 'check-circle' },
      'on_leave':           { label: 'Tạm dừng',      badge: 'badge--info',     icon: 'pause-circle' },
      'resigned':           { label: 'Ngưng làm việc',badge: 'badge--danger',   icon: 'user-x'       },
      'inactive':           { label: 'Ngưng làm việc',badge: 'badge--danger',   icon: 'user-x'       }, // compat cũ
    };
    return map[status] || { label: 'Không rõ', badge: 'badge--neutral', icon: 'circle' };
  },

  _getLinkedUser(empId) {
    return ASMS.Store.query('users', u => u.employeeId === empId)[0] || null;
  },

  _renderStats() {
    const employees = ASMS.Store.getAll('employees');
    const active   = employees.filter(e => e.status === 'active');
    const pending  = employees.filter(e => e.status === 'pending_activation');
    const onLeave  = employees.filter(e => e.status === 'on_leave');
    const totalSalary = active.reduce((sum, e) => sum + (e.salary || 0), 0);

    const container = document.getElementById('emp-stats');
    if (!container) return;

    container.innerHTML = `
      <div class="stat-card stat-card--info">
        <div class="stat-card__icon"><i data-lucide="users"></i></div>
        <div class="stat-card__value">${employees.length}</div>
        <div class="stat-card__label">Tổng nhân viên</div>
      </div>
      <div class="stat-card stat-card--success">
        <div class="stat-card__icon"><i data-lucide="user-check"></i></div>
        <div class="stat-card__value">${active.length}</div>
        <div class="stat-card__label">Đang làm việc</div>
      </div>
      <div class="stat-card stat-card--warning">
        <div class="stat-card__icon"><i data-lucide="clock"></i></div>
        <div class="stat-card__value">${pending.length + onLeave.length}</div>
        <div class="stat-card__label">Chờ xác nhận / Tạm dừng</div>
      </div>
      <div class="stat-card stat-card--warning">
        <div class="stat-card__icon"><i data-lucide="banknote"></i></div>
        <div class="stat-card__value">${ASMS.Utils.formatCurrency(totalSalary)}</div>
        <div class="stat-card__label">Tổng quỹ lương tháng</div>
      </div>
    `;
  },

  _renderEmployeeCards() {
    const container = document.getElementById('emp-card-view');
    if (!container) return;

    const employees = this._getFilteredEmployees();

    if (employees.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="users"></i></div>
          <h3 class="empty-state__title">Không tìm thấy nhân viên</h3>
          <p class="empty-state__text">Thay đổi bộ lọc hoặc thêm nhân viên mới</p>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    container.innerHTML = `
      <div class="employee-cards-grid">
        ${employees.map(emp => {
          const perf   = this._getEmployeePerformance(emp.id);
          const si     = this._getEmpStatusInfo(emp.status);
          const linked = this._getLinkedUser(emp.id);
          const isPending  = emp.status === 'pending_activation';
          const isResigned = emp.status === 'resigned';
          return `
            <div class="employee-card${isResigned ? ' employee-card--resigned' : ''}">
              <div class="employee-card__header">
                ${ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'lg')}
                <div class="employee-card__info">
                  <h4>${ASMS.Utils.escapeHtml(emp.fullName)}</h4>
                  <p style="color:var(--text-secondary);font-size:0.85rem;">${ASMS.Utils.escapeHtml(emp.position)}</p>
                  <span class="badge ${si.badge}" style="margin-top:3px;">${si.label}</span>
                </div>
                <button class="btn btn--sm btn--icon btn--secondary emp-edit-btn" data-id="${emp.id}" title="Chỉnh sửa">
                  <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
                </button>
              </div>
              ${isPending ? `
              <div style="margin:8px 0;padding:8px 10px;background:rgba(210,153,34,0.1);border:1px dashed var(--color-warning);border-radius:8px;font-size:0.78rem;color:var(--color-warning);display:flex;align-items:center;gap:6px;">
                <i data-lucide="clock" style="width:13px;height:13px;flex-shrink:0;"></i>
                Chờ nhân viên xác nhận tài khoản qua email
                <button class="btn btn--xs btn--ghost emp-resend-btn" data-id="${emp.id}" style="margin-left:auto;font-size:0.72rem;padding:2px 6px;color:var(--color-warning);border:1px solid var(--color-warning);border-radius:4px;">Gửi lại</button>
              </div>` : ''}
              <div class="employee-card__stats">
                <div class="employee-card__stat">
                  <span class="employee-card__stat-value">${perf.completed}/${perf.total}</span>
                  <span class="employee-card__stat-label">Hoàn thành</span>
                </div>
                <div class="employee-card__stat">
                  <span class="employee-card__stat-value" style="color:${perf.onTimeRate >= 80 ? 'var(--color-success)' : perf.onTimeRate >= 50 ? 'var(--color-warning)' : 'var(--color-danger)'}">${perf.onTimeRate}%</span>
                  <span class="employee-card__stat-label">Đúng hạn</span>
                </div>
                <div class="employee-card__stat">
                  <span class="employee-card__stat-value">${perf.avgHours}h</span>
                  <span class="employee-card__stat-label">TB giờ/task</span>
                </div>
              </div>
              <div class="employee-card__footer" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                <span style="color:var(--text-muted);font-size:0.8rem;">
                  <i data-lucide="mail" style="width:12px;height:12px;vertical-align:middle;"></i> ${ASMS.Utils.escapeHtml(emp.email)}
                </span>
                <div style="display:flex;gap:4px;">
                  ${emp.status === 'active' ? `
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="on_leave" title="Chuyển sang Tạm dừng" style="font-size:0.7rem;padding:2px 6px;color:var(--color-info);border:1px solid var(--color-info);border-radius:4px;">⏸ Tạm dừng</button>
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="resigned" title="Ngưng làm việc" style="font-size:0.7rem;padding:2px 6px;color:var(--color-danger);border:1px solid var(--color-danger);border-radius:4px;">🚫 Ngưng</button>
                  ` : emp.status === 'on_leave' ? `
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="active" title="Khôi phục làm việc" style="font-size:0.7rem;padding:2px 6px;color:var(--color-success);border:1px solid var(--color-success);border-radius:4px;">✅ Kích hoạt</button>
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="resigned" title="Ngưng làm việc" style="font-size:0.7rem;padding:2px 6px;color:var(--color-danger);border:1px solid var(--color-danger);border-radius:4px;">🚫 Ngưng</button>
                  ` : emp.status === 'resigned' ? `
                    <span style="font-size:0.72rem;color:var(--color-danger);opacity:0.7;">Tài khoản đã bị vô hiệu hoá</span>
                  ` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('.emp-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => this._showEmployeeModal(btn.dataset.id));
    });
    container.querySelectorAll('.emp-status-btn').forEach(btn => {
      btn.addEventListener('click', () => this._changeEmployeeStatus(btn.dataset.id, btn.dataset.status));
    });
    container.querySelectorAll('.emp-resend-btn').forEach(btn => {
      btn.addEventListener('click', () => this._resendActivation(btn.dataset.id));
    });

    if (window.lucide) lucide.createIcons();
  },

  _renderEmployeeTable() {
    const container = document.getElementById('emp-table-view');
    if (!container) return;

    const employees = this._getFilteredEmployees();

    container.innerHTML = `
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>NV ID</th>
              <th>Họ tên</th>
              <th>Chức vụ</th>
              <th>Email</th>
              <th>SĐT</th>
              <th>Ngày vào</th>
              <th>Lương cơ bản</th>
              <th>Trạng thái</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            ${employees.length === 0 ? `
              <tr><td colspan="9" style="text-align:center;padding:40px;color:var(--text-muted);">Không tìm thấy nhân viên</td></tr>
            ` : employees.map(emp => `
              <tr>
                <td><strong>${emp.id}</strong></td>
                <td>
                  <div style="display:flex;align-items:center;gap:8px;">
                    ${ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'sm')}
                    ${ASMS.Utils.escapeHtml(emp.fullName)}
                  </div>
                </td>
                <td>${ASMS.Utils.escapeHtml(emp.position)}</td>
                <td>${ASMS.Utils.escapeHtml(emp.email)}</td>
                <td>${ASMS.Utils.escapeHtml(emp.phone)}</td>
                <td>${ASMS.Utils.formatDate(emp.startDate)}</td>
                <td>${ASMS.Utils.formatCurrency(emp.salary)}</td>
                <td>${(() => { const si = this._getEmpStatusInfo(emp.status); return `<span class="badge ${si.badge}">${si.label}</span>`; })()}</td>
                <td style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
                  <button class="btn btn--sm btn--secondary emp-tbl-edit-btn" data-id="${emp.id}" title="Chỉnh sửa">
                    <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
                  </button>
                  ${emp.status === 'pending_activation' ? `<button class="btn btn--xs btn--ghost emp-resend-btn" data-id="${emp.id}" style="font-size:0.7rem;color:var(--color-warning);border:1px solid var(--color-warning);border-radius:4px;padding:2px 6px;">Gửi lại OTP</button>` : ''}
                  ${emp.status === 'active' ? `<button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="on_leave" style="font-size:0.7rem;color:var(--color-info);border:1px solid var(--color-info);border-radius:4px;padding:2px 6px;">⏸</button><button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="resigned" style="font-size:0.7rem;color:var(--color-danger);border:1px solid var(--color-danger);border-radius:4px;padding:2px 6px;">🚫</button>` : ''}
                  ${emp.status === 'on_leave' ? `<button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="active" style="font-size:0.7rem;color:var(--color-success);border:1px solid var(--color-success);border-radius:4px;padding:2px 6px;">✅</button><button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="resigned" style="font-size:0.7rem;color:var(--color-danger);border:1px solid var(--color-danger);border-radius:4px;padding:2px 6px;">🚫</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    container.querySelectorAll('.emp-tbl-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => this._showEmployeeModal(btn.dataset.id));
    });
    container.querySelectorAll('.emp-status-btn').forEach(btn => {
      btn.addEventListener('click', () => this._changeEmployeeStatus(btn.dataset.id, btn.dataset.status));
    });
    container.querySelectorAll('.emp-resend-btn').forEach(btn => {
      btn.addEventListener('click', () => this._resendActivation(btn.dataset.id));
    });

    if (window.lucide) lucide.createIcons();
  },

  _showEmployeeModal(empId) {
    const isEdit = !!empId;
    const emp    = isEdit ? ASMS.Store.getById('employees', empId) : {};
    const colors = ['#58a6ff', '#3fb950', '#a371f7', '#d29922', '#f85149', '#f778ba', '#79c0ff'];

    // Get salary details if editing
    const salaryDetail = isEdit && emp.currentSalaryDetailId
      ? ASMS.Store.getById('employeeSalaryDetails', emp.currentSalaryDetailId)
      : null;

    const content = `
      <!-- Tab Selector -->
      <div style="display:flex;gap:8px;border-bottom:1px solid var(--color-border);margin-bottom:20px;padding-bottom:12px;">
        <button type="button" class="emp-modal-tab-btn active" data-tab="basic" style="padding:6px 12px;border:none;background:transparent;border-bottom:2px solid var(--color-accent);color:var(--color-accent);cursor:pointer;font-weight:600;font-size:0.85rem;">📋 Cơ bản</button>
        <button type="button" class="emp-modal-tab-btn" data-tab="salary" style="padding:6px 12px;border:none;background:transparent;color:var(--color-text-secondary);cursor:pointer;font-weight:500;font-size:0.85rem;">💰 Lương & Phụ cấp</button>
        <button type="button" class="emp-modal-tab-btn" data-tab="benefits" style="padding:6px 12px;border:none;background:transparent;color:var(--color-text-secondary);cursor:pointer;font-weight:500;font-size:0.85rem;">🎁 Phúc lợi</button>
      </div>

      <!-- TAB 1: Thông Tin Cơ Bản -->
      <div class="emp-modal-tab-content" data-tab="basic">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Họ và tên <span style="color:var(--color-danger)">*</span></label>
            <input type="text" class="form-input" id="emp-modal-name" value="${ASMS.Utils.escapeHtml(emp.fullName || '')}" placeholder="Nguyễn Văn A">
          </div>
          <div class="form-group">
            <label class="form-label">Chức vụ <span style="color:var(--color-danger)">*</span></label>
            <input type="text" class="form-input" id="emp-modal-position" value="${ASMS.Utils.escapeHtml(emp.position || '')}" placeholder="VD: Kế toán viên">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Email <span style="color:var(--color-danger)">*</span></label>
            <input type="email" class="form-input" id="emp-modal-email" value="${ASMS.Utils.escapeHtml(emp.email || '')}" placeholder="email@asms.vn" ${isEdit ? 'disabled style="opacity:0.6;"' : ''}>
          </div>
          <div class="form-group">
            <label class="form-label">Số điện thoại</label>
            <input type="text" class="form-input" id="emp-modal-phone" value="${ASMS.Utils.escapeHtml(emp.phone || '')}" placeholder="0901234567">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Vai trò hệ thống</label>
            <select class="form-select" id="emp-modal-role">
              <option value="staff"   ${(emp.role||'staff') === 'staff'   ? 'selected' : ''}>👤 Nhân viên</option>
              <option value="manager" ${emp.role === 'manager' ? 'selected' : ''}>👔 Quản lý</option>
              <option value="admin"   ${emp.role === 'admin'   ? 'selected' : ''}>👑 Admin</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Phòng ban</label>
            <input type="text" class="form-input" id="emp-modal-dept" value="${ASMS.Utils.escapeHtml(emp.department || 'Kế toán')}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ngày vào làm</label>
            <input type="date" class="form-input" id="emp-modal-start" value="${emp.startDate || ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Viết tắt Avatar</label>
            <input type="text" class="form-input" id="emp-modal-avatar" value="${ASMS.Utils.escapeHtml(emp.avatar || '')}" maxlength="2" placeholder="VD: NT">
          </div>
        </div>
        ${isEdit ? `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Trạng thái làm việc</label>
            <select class="form-select" id="emp-modal-status">
              <option value="active"             ${emp.status === 'active'             ? 'selected' : ''}>✅ Đang làm việc</option>
              <option value="on_leave"           ${emp.status === 'on_leave'           ? 'selected' : ''}>⏸ Tạm dừng</option>
              <option value="pending_activation" ${emp.status === 'pending_activation' ? 'selected' : ''}>⏳ Chờ xác nhận</option>
              <option value="resigned"           ${emp.status === 'resigned'           ? 'selected' : ''}>🚫 Ngưng làm việc</option>
            </select>
          </div>
        </div>
        ` : ''}
        ${!isEdit ? `
        <div style="border-top:1px solid var(--color-border);margin-top:16px;padding-top:14px;">
          <div style="display:flex;align-items:center;gap:7px;margin-bottom:10px;">
            <i data-lucide="shield-check" style="width:15px;height:15px;color:var(--color-accent);"></i>
            <span style="font-size:0.82rem;font-weight:600;">Tài khoản đăng nhập</span>
          </div>
          <div style="background:var(--color-bg-tertiary);border-radius:8px;padding:10px 14px;font-size:0.8rem;color:var(--color-text-secondary);line-height:1.6;">
            • Email nhập sẽ dùng làm tài khoản<br>
            • OTP gửi đến email nhân viên<br>
            • Nhân viên đổi mật khẩu lần đầu
          </div>
        </div>
        <div id="emp-modal-pwd-result" style="display:none;margin-top:12px;padding:12px;background:var(--color-success-bg);border-radius:6px;">
          <div style="font-size:0.75rem;font-weight:700;color:var(--color-success);margin-bottom:6px;">✅ Tài khoản đã tạo</div>
          <div style="display:flex;gap:6px;">
            <code id="emp-modal-pwd-code" style="flex:1;font-size:1rem;font-weight:700;padding:6px 10px;background:var(--color-card-bg);border-radius:4px;color:var(--color-accent);"></code>
            <button id="emp-modal-copy-pwd" type="button" class="btn btn--sm btn--secondary"><i data-lucide="copy" style="width:14px;height:14px;"></i></button>
          </div>
        </div>
        ` : ''}
      </div>

      <!-- TAB 2: Lương & Phụ Cấp -->
      <div class="emp-modal-tab-content" data-tab="salary" style="display:none;">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Lương cơ bản (VND) <span style="color:var(--color-danger)">*</span></label>
            <input type="number" class="form-input" id="emp-modal-base-salary" value="${salaryDetail?.baseSalary || emp.salary || ''}" step="500000" min="0" placeholder="10000000">
          </div>
          <div class="form-group">
            <label class="form-label">Ngày hiệu lực</label>
            <input type="date" class="form-input" id="emp-modal-salary-date" value="${salaryDetail?.effectiveDate || emp.startDate || ''}">
          </div>
        </div>
        <div style="margin-top:16px;padding:12px;background:var(--color-bg-tertiary);border-radius:6px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:12px;">
            <span style="font-weight:600;font-size:0.85rem;">Các thành phần lương</span>
            <button type="button" id="emp-modal-add-component" class="btn btn--sm btn--primary" style="padding:4px 8px;">+ Thêm</button>
          </div>
          <div id="emp-modal-components-list" style="display:flex;flex-direction:column;gap:8px;">
            ${salaryDetail && salaryDetail.components ? salaryDetail.components.map((comp, idx) => {
              const compObj = ASMS.Store.getById('salaryComponents', comp.componentId);
              return `<div style="display:flex;gap:6px;padding:8px;background:var(--color-card-bg);border-radius:4px;align-items:center;">
                <span style="flex:1;font-size:0.85rem;font-weight:500;">${compObj?.name || comp.componentId}</span>
                <input type="number" class="emp-comp-amount" value="${comp.amount}" step="100000" style="width:120px;padding:4px 8px;border:1px solid var(--color-border);border-radius:3px;">
                <button type="button" class="emp-remove-component" data-index="${idx}" class="btn btn--sm" style="padding:4px 8px;color:var(--color-danger);background:transparent;border:none;cursor:pointer;">✕</button>
              </div>`;
            }).join('') : '<p style="font-size:0.8rem;color:var(--color-text-tertiary);margin:0;">Chưa thêm thành phần</p>'}
          </div>
        </div>
        <div style="margin-top:12px;padding:12px;background:var(--color-accent-bg);border-radius:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-weight:600;font-size:0.9rem;">Tổng lương (dự tính):</span>
            <span id="emp-modal-total-salary" style="font-size:1.1rem;font-weight:700;color:var(--color-accent);">${ASMS.Utils.formatCurrency(salaryDetail?.baseSalary || emp.salary || 0)}</span>
          </div>
        </div>
      </div>

      <!-- TAB 3: Phúc Lợi -->
      <div class="emp-modal-tab-content" data-tab="benefits" style="display:none;">
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${(() => {
            const benefits = ASMS.Store.getAll('benefits');
            const empBenefits = isEdit ? ASMS.Store.query('employeeBenefits', b => b.employeeId === empId) : [];
            const enrolledBenefitIds = empBenefits.map(b => b.benefitId);

            return benefits.map(ben => `
              <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--color-bg-tertiary);border-radius:6px;cursor:pointer;">
                <input type="checkbox" class="emp-benefit-checkbox" data-benefit-id="${ben.id}" ${enrolledBenefitIds.includes(ben.id) ? 'checked' : ''} style="width:16px;height:16px;">
                <div style="flex:1;">
                  <div style="font-weight:600;font-size:0.85rem;">${ben.name}</div>
                  <div style="font-size:0.75rem;color:var(--color-text-tertiary);">${ASMS.Utils.formatCurrency(ben.costPerMonth)}/tháng • CT:${ben.employerCost}% | NV:${ben.employeeCost}%</div>
                </div>
              </label>
            `).join('');
          })()}
        </div>
      </div>
    `;

    const modal = ASMS.Utils.createModal({
      title: isEdit
        ? `<i data-lucide="edit-2" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Chỉnh sửa Nhân viên`
        : `<i data-lucide="user-plus" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Thêm Nhân viên & Tạo Tài khoản`,
      content,
      size: 'lg',
      saveText: isEdit ? 'Cập nhật' : 'Thêm & Tạo tài khoản',
      onSave: async (overlay, hide) => {
        const name     = document.getElementById('emp-modal-name').value.trim();
        const position = document.getElementById('emp-modal-position').value.trim();
        const email    = isEdit ? (emp.email || '') : document.getElementById('emp-modal-email').value.trim();

        if (!name || !position || !email) {
          ASMS.Utils.showNotification('Vui lòng điền đầy đủ: Họ tên, Chức vụ, Email', 'error');
          return;
        }

        const avatarInput = document.getElementById('emp-modal-avatar').value.trim();
        const baseSalary = parseFloat(document.getElementById('emp-modal-base-salary')?.value) || parseFloat(document.getElementById('emp-modal-salary')?.value) || 0;

        const empData = {
          fullName:   name,
          position,
          email,
          phone:      document.getElementById('emp-modal-phone').value.trim(),
          role:       document.getElementById('emp-modal-role').value,
          department: document.getElementById('emp-modal-dept').value.trim(),
          startDate:  document.getElementById('emp-modal-start').value,
          salary:     baseSalary,
          avatar:     avatarInput || name.split(' ').map(w => w[0]).slice(-2).join('').toUpperCase(),
        };

        // Collect salary components from form
        const components = [];
        document.querySelectorAll('.emp-comp-amount').forEach((inp, idx) => {
          const parent = inp.closest('div');
          const amount = parseFloat(inp.value) || 0;
          if (parent && parent.dataset.componentId) {
            components.push({ componentId: parent.dataset.componentId, amount, note: '' });
          }
        });

        // Collect selected benefits
        const selectedBenefits = [];
        document.querySelectorAll('.emp-benefit-checkbox:checked').forEach(cb => {
          selectedBenefits.push(cb.dataset.benefitId);
        });

        if (isEdit) {
          // --- Cập nhật nhân viên ---
          const newStatus = document.getElementById('emp-modal-status').value;
          empData.status = newStatus;
          ASMS.Store.update('employees', empId, empData);

          // Cập nhật salary details
          const salaryDetailId = emp.currentSalaryDetailId;
          if (salaryDetailId) {
            ASMS.Store.update('employeeSalaryDetails', salaryDetailId, {
              baseSalary,
              effectiveDate: document.getElementById('emp-modal-salary-date')?.value || emp.startDate || new Date().toISOString().split('T')[0],
              components
            });
          }

          // Cập nhật benefits
          const currentBenefits = ASMS.Store.query('employeeBenefits', b => b.employeeId === empId);
          currentBenefits.forEach(cb => {
            if (!selectedBenefits.includes(cb.benefitId)) {
              ASMS.Store.remove('employeeBenefits', cb.id);
            }
          });
          selectedBenefits.forEach(benefitId => {
            const exists = currentBenefits.find(cb => cb.benefitId === benefitId);
            if (!exists) {
              ASMS.Store.add('employeeBenefits', {
                employeeId: empId,
                benefitId,
                enrollmentDate: new Date().toISOString().split('T')[0],
                status: 'active',
                notes: ''
              });
            }
          });

          // Đồng bộ trạng thái user account nếu có
          const linkedUser = this._getLinkedUser(empId);
          if (linkedUser) {
            if (newStatus === 'resigned') {
              ASMS.Auth.setUserStatus(linkedUser.id, 'suspended');
            } else if (newStatus === 'active' && linkedUser.status === 'suspended') {
              ASMS.Auth.setUserStatus(linkedUser.id, 'active');
            }
          }

          ASMS.ActivityLog.log('Cập nhật nhân viên', 'employee', `Cập nhật thông tin nhân viên "${name}"`, empId);
          ASMS.Utils.showNotification('Đã cập nhật nhân viên thành công!', 'success');
          hide();
        } else {
          // --- Thêm mới nhân viên + tạo tài khoản ---
          empData.color  = colors[Math.floor(Math.random() * colors.length)];
          empData.status = 'pending_activation';

          const newEmp = ASMS.Store.add('employees', empData);

          // Tạo salary details
          const salaryDetail = ASMS.Store.add('employeeSalaryDetails', {
            employeeId: newEmp.id,
            baseSalary,
            effectiveDate: document.getElementById('emp-modal-salary-date')?.value || newEmp.startDate || new Date().toISOString().split('T')[0],
            components
          });

          // Cập nhật employee với salary detail reference
          ASMS.Store.update('employees', newEmp.id, { currentSalaryDetailId: salaryDetail.id });

          // Thêm benefits
          selectedBenefits.forEach(benefitId => {
            ASMS.Store.add('employeeBenefits', {
              employeeId: newEmp.id,
              benefitId,
              enrollmentDate: new Date().toISOString().split('T')[0],
              status: 'active',
              notes: ''
            });
          });

          // Tạo tài khoản đăng nhập
          const createResult = ASMS.Auth.createUser({
            email:      email,
            phone:      empData.phone,
            fullName:   name,
            role:       empData.role,
            employeeId: newEmp.id
          });

          if (!createResult.success) {
            ASMS.Store.remove('employees', newEmp.id);
            ASMS.Utils.showNotification('Lỗi tạo tài khoản: ' + createResult.error, 'error');
            return;
          }

          ASMS.ActivityLog.log('Thêm nhân viên mới', 'employee', `Thêm nhân viên "${name}" và tạo tài khoản`, newEmp.id);

          // Hiện mật khẩu tạm thời cho admin sao chép
          const pwdBox  = document.getElementById('emp-modal-pwd-result');
          const pwdCode = document.getElementById('emp-modal-pwd-code');
          if (pwdBox && pwdCode) {
            pwdCode.textContent = createResult.rawPassword;
            pwdBox.style.display = '';
            if (window.lucide) lucide.createIcons({ nodes: [pwdBox] });
          }
          // Nút sao chép mật khẩu
          const copyBtn = document.getElementById('emp-modal-copy-pwd');
          if (copyBtn) {
            copyBtn.addEventListener('click', () => {
              navigator.clipboard.writeText(createResult.rawPassword).then(() => {
                copyBtn.innerHTML = '<i data-lucide="check" style="width:14px;height:14px;color:var(--color-success);"></i>';
                if (window.lucide) lucide.createIcons({ nodes: [copyBtn] });
                setTimeout(() => {
                  copyBtn.innerHTML = '<i data-lucide="copy" style="width:14px;height:14px;"></i>';
                  if (window.lucide) lucide.createIcons({ nodes: [copyBtn] });
                }, 1500);
              }).catch(() => ASMS.Utils.showNotification('Không thể sao chép, hãy copy thủ công.', 'warning'));
            });
          }
          const saveBtn = overlay.querySelector('#modal-save-btn');
          if (saveBtn) { saveBtn.textContent = '✅ Đã tạo'; saveBtn.disabled = true; }
          ASMS.Utils.showNotification(`Đã tạo nhân viên "${name}" — Ghi lại mật khẩu tạm thời!`, 'success');
        }

        this._renderStats();
        this._renderEmployeeCards();
        this._renderEmployeeTable();
        if (window.lucide) lucide.createIcons();
      }
    });

    // Add tab switching logic
    setTimeout(() => {
      // Tab buttons
      document.querySelectorAll('.emp-modal-tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const tabName = e.target.dataset.tab;
          document.querySelectorAll('.emp-modal-tab-btn').forEach(b => {
            b.style.color = 'var(--color-text-secondary)';
            b.style.borderBottom = 'none';
            b.style.fontWeight = '500';
          });
          e.target.style.color = 'var(--color-accent)';
          e.target.style.borderBottom = '2px solid var(--color-accent)';
          e.target.style.fontWeight = '600';

          document.querySelectorAll('.emp-modal-tab-content').forEach(tab => {
            tab.style.display = tab.dataset.tab === tabName ? '' : 'none';
          });
        });
      });

      // Add component button
      const addCompBtn = document.getElementById('emp-modal-add-component');
      if (addCompBtn) {
        addCompBtn.addEventListener('click', () => {
          const components = ASMS.Store.getAll('salaryComponents');
          const options = components.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
          const select = document.createElement('select');
          select.innerHTML = options;
          select.style.padding = '6px';

          const choice = prompt('Chọn thành phần lương (hoặc nhập số):', components[0]?.id);
          if (choice) {
            const comp = ASMS.Store.getById('salaryComponents', choice);
            if (comp) {
              const list = document.getElementById('emp-modal-components-list');
              const idx = list.children.length;
              const div = document.createElement('div');
              div.style.cssText = 'display:flex;gap:6px;padding:8px;background:var(--color-card-bg);border-radius:4px;align-items:center;';
              div.innerHTML = `
                <span style="flex:1;font-size:0.85rem;font-weight:500;">${comp.name}</span>
                <input type="number" class="emp-comp-amount" value="${comp.defaultValue}" step="100000" style="width:120px;padding:4px 8px;border:1px solid var(--color-border);border-radius:3px;">
                <button type="button" class="emp-remove-component" style="padding:4px 8px;color:var(--color-danger);background:transparent;border:none;cursor:pointer;">✕</button>
              `;
              div.dataset.componentId = comp.id;
              list.appendChild(div);

              // Remove handler
              div.querySelector('.emp-remove-component').addEventListener('click', () => div.remove());
            }
          }
        });
      }

      // Remove component buttons
      document.querySelectorAll('.emp-remove-component').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.target.closest('div').remove();
        });
      });

      // Total salary calculation
      const updateTotal = () => {
        const baseSalary = parseFloat(document.getElementById('emp-modal-base-salary')?.value || 0);
        const components = Array.from(document.querySelectorAll('.emp-comp-amount')).reduce((sum, inp) => sum + (parseFloat(inp.value) || 0), 0);
        const total = baseSalary + components;
        const totalEl = document.getElementById('emp-modal-total-salary');
        if (totalEl) totalEl.textContent = ASMS.Utils.formatCurrency(total);
      };
      document.getElementById('emp-modal-base-salary')?.addEventListener('input', updateTotal);
      document.querySelectorAll('.emp-comp-amount').forEach(inp => inp.addEventListener('input', updateTotal));
      updateTotal();
    }, 100);

    modal.show();
    if (window.lucide) lucide.createIcons();
  },

  async _changeEmployeeStatus(empId, newStatus) {
    const emp = ASMS.Store.getById('employees', empId);
    if (!emp) return;

    const si = this._getEmpStatusInfo(newStatus);

    if (newStatus === 'resigned') {
      const confirmed = await ASMS.Utils.showConfirm(
        `Ngưng làm việc: ${emp.fullName}?`,
        `Nhân viên sẽ chuyển sang trạng thái "${si.label}" và tài khoản đăng nhập sẽ bị vô hiệu hoá ngay lập tức.`
      );
      if (!confirmed) return;

      // Vô hiệu hoá tài khoản
      const linkedUser = this._getLinkedUser(empId);
      if (linkedUser) {
        ASMS.Auth.setUserStatus(linkedUser.id, 'suspended');
      }
    } else if (newStatus === 'active') {
      // Kích hoạt lại tài khoản nếu đang bị suspended
      const linkedUser = this._getLinkedUser(empId);
      if (linkedUser && linkedUser.status === 'suspended') {
        ASMS.Auth.setUserStatus(linkedUser.id, 'active');
      }
    }

    ASMS.Store.update('employees', empId, { status: newStatus });
    ASMS.ActivityLog.log(
      'Đổi trạng thái nhân viên', 'employee',
      `${emp.fullName} → ${si.label}`, empId
    );
    ASMS.Utils.showNotification(`${emp.fullName}: ${si.label}`, newStatus === 'resigned' ? 'warning' : 'success');

    this._renderStats();
    this._renderEmployeeCards();
    this._renderEmployeeTable();
    if (window.lucide) lucide.createIcons();
  },

  async _resendActivation(empId) {
    const emp        = ASMS.Store.getById('employees', empId);
    const linkedUser = this._getLinkedUser(empId);
    if (!emp || !linkedUser) {
      ASMS.Utils.showNotification('Không tìm thấy tài khoản liên kết', 'error');
      return;
    }

    const result = ASMS.Auth.adminResetPassword(linkedUser.id);
    if (!result.success) { ASMS.Utils.showNotification(result.error, 'error'); return; }

    // Hiện modal với mật khẩu mới
    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="key" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Mật khẩu mới — ${ASMS.Utils.escapeHtml(emp.fullName)}`,
      body: `
        <p style="font-size:0.85rem;color:var(--color-text-secondary);margin-bottom:12px;">Mật khẩu tạm thời đã được tạo. Cấp cho nhân viên để đăng nhập lần đầu.</p>
        <div style="display:flex;align-items:center;gap:8px;">
          <code id="resend-pwd-code" style="flex:1;font-size:1.2rem;font-weight:700;letter-spacing:3px;padding:10px 14px;background:var(--color-bg-tertiary);border:1px solid var(--color-border);border-radius:8px;color:var(--color-accent);">${result.rawPassword}</code>
          <button id="resend-copy-btn" class="btn btn--sm btn--secondary"><i data-lucide="copy" style="width:14px;height:14px;"></i></button>
        </div>
        <p style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:10px;">⚠ Nhân viên sẽ phải đổi mật khẩu khi đăng nhập.</p>
      `,
      footer: `<button class="btn btn--primary" data-modal-close>Đã ghi nhận</button>`
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
    document.getElementById('resend-copy-btn')?.addEventListener('click', () => {
      navigator.clipboard.writeText(result.rawPassword).then(() => {
        ASMS.Utils.showNotification('Đã sao chép mật khẩu!', 'success');
      });
    });
  },

  async _loadPayroll() {
    const month = parseInt(document.getElementById('payroll-month').value);
    const year = parseInt(document.getElementById('payroll-year').value);
    const container = document.getElementById('payroll-table-container');

    container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:40px;"><i data-lucide="loader-2" style="width:24px;height:24px;animation:spin 1s linear infinite;"></i><br>Đang tải bảng lương...</p>`;
    if (window.lucide) lucide.createIcons();

    const employees = ASMS.Store.query('employees', e => e.status === 'active');
    const payrollData = [];

    for (const emp of employees) {
      const data = await ASMS.API.getPayrollData(emp.id, month, year);
      if (data) payrollData.push(data);
    }

    const totalNet = payrollData.reduce((sum, p) => sum + p.netSalary, 0);

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Nhân viên</th>
            <th style="text-align:right;">Lương CB</th>
            <th style="text-align:right;">Phụ cấp</th>
            <th style="text-align:right;">Tăng ca</th>
            <th style="text-align:right;">Khấu trừ BHXH</th>
            <th style="text-align:right;">Thuế TNCN</th>
            <th style="text-align:right;"><strong>Thực lãnh</strong></th>
          </tr>
        </thead>
        <tbody>
          ${payrollData.map(p => `
            <tr>
              <td><strong>${ASMS.Utils.escapeHtml(p.employeeName)}</strong></td>
              <td style="text-align:right;">${ASMS.Utils.formatCurrency(p.baseSalary)}</td>
              <td style="text-align:right;">${ASMS.Utils.formatCurrency(p.allowance)}</td>
              <td style="text-align:right;">${ASMS.Utils.formatCurrency(p.overtime)}</td>
              <td style="text-align:right;color:var(--color-danger);">-${ASMS.Utils.formatCurrency(p.deductions)}</td>
              <td style="text-align:right;color:var(--color-danger);">-${ASMS.Utils.formatCurrency(p.tax)}</td>
              <td style="text-align:right;"><strong style="color:var(--color-success);">${ASMS.Utils.formatCurrency(p.netSalary)}</strong></td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr style="border-top: 2px solid var(--border-primary);">
            <td><strong>TỔNG CỘNG</strong></td>
            <td style="text-align:right;"><strong>${ASMS.Utils.formatCurrency(payrollData.reduce((s, p) => s + p.baseSalary, 0))}</strong></td>
            <td style="text-align:right;"><strong>${ASMS.Utils.formatCurrency(payrollData.reduce((s, p) => s + p.allowance, 0))}</strong></td>
            <td style="text-align:right;"><strong>${ASMS.Utils.formatCurrency(payrollData.reduce((s, p) => s + p.overtime, 0))}</strong></td>
            <td style="text-align:right;color:var(--color-danger);"><strong>-${ASMS.Utils.formatCurrency(payrollData.reduce((s, p) => s + p.deductions, 0))}</strong></td>
            <td style="text-align:right;color:var(--color-danger);"><strong>-${ASMS.Utils.formatCurrency(payrollData.reduce((s, p) => s + p.tax, 0))}</strong></td>
            <td style="text-align:right;"><strong style="color:var(--color-success);font-size:1.1em;">${ASMS.Utils.formatCurrency(totalNet)}</strong></td>
          </tr>
        </tfoot>
      </table>
      <p style="color:var(--text-muted);font-size:0.8rem;margin-top:8px;text-align:right;">
        * Bảng lương tháng ${month}/${year} — Dữ liệu demo từ ASMS.API.getPayrollData
      </p>
    `;
  },

  _exportToExcel() {
    if (this._currentTab === 'payroll') {
      this._exportPayrollExcel();
      return;
    }
    const employees = this._getFilteredEmployees();
    const columns = [
      { label: 'Mã NV', key: 'id' },
      { label: 'Họ tên', key: 'fullName' },
      { label: 'Chức vụ', key: 'position' },
      { label: 'Email', key: 'email' },
      { label: 'SĐT', key: 'phone' },
      { label: 'Phòng ban', key: 'department' },
      { label: 'Ngày vào', value: e => ASMS.Utils.formatDate(e.startDate) },
      { label: 'Lương cơ bản', key: 'salary' },
      { label: 'Trạng thái', value: e => e.status === 'active' ? 'Hoạt động' : 'Ngừng' },
      { label: 'Hoàn thành', value: e => { const p = this._getEmployeePerformance(e.id); return `${p.completed}/${p.total}`; } },
      { label: 'Đúng hạn (%)', value: e => this._getEmployeePerformance(e.id).onTimeRate }
    ];
    ASMS.Utils.exportToExcel(employees, columns, 'DanhSach_NhanVien');
  },

  async _exportPayrollExcel() {
    const month = parseInt(document.getElementById('payroll-month').value);
    const year = parseInt(document.getElementById('payroll-year').value);
    const employees = ASMS.Store.query('employees', e => e.status === 'active');
    const payrollData = [];
    for (const emp of employees) {
      const data = await ASMS.API.getPayrollData(emp.id, month, year);
      if (data) payrollData.push(data);
    }
    const columns = [
      { label: 'Nhân viên', key: 'employeeName' },
      { label: 'Lương CB', key: 'baseSalary' },
      { label: 'Phụ cấp', key: 'allowance' },
      { label: 'Tăng ca', key: 'overtime' },
      { label: 'Khấu trừ BHXH', key: 'deductions' },
      { label: 'Thuế TNCN', key: 'tax' },
      { label: 'Thực lãnh', key: 'netSalary' }
    ];
    ASMS.Utils.exportToExcel(payrollData, columns, `BangLuong_T${month}_${year}`);
  }
};
