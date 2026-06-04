/* ========================================
   ASMS - Employees & Payroll Page
   Employee management, performance & payroll
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Employees = {
  _currentTab: 'employees',
  _sortCol:    'fullName',
  _sortDir:    'asc',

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
        <!-- Tabs -->
        <div class="tabs">
          <button class="tab-btn tab-btn--active" data-tab="employees">
            <i data-lucide="users" style="width:16px;height:16px;"></i> Nhân viên
          </button>
          <button class="tab-btn" data-tab="timesheet">
            <i data-lucide="calendar-check" style="width:16px;height:16px;"></i> Bảng công
          </button>
          <button class="tab-btn" data-tab="payroll">
            <i data-lucide="banknote" style="width:16px;height:16px;"></i> Bảng lương
          </button>
        </div>

        <!-- Employees Tab -->
        <div class="tab-content active" id="tab-employees">
          <div class="filter-bar" style="margin-top:16px;">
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
            </div>
          </div>
          <div id="emp-table-view" style="margin-top:12px;"></div>
        </div>

        <!-- Timesheet Tab (Bảng công) -->
        <div class="tab-content" id="tab-timesheet">
          <div style="margin-top:16px;">
            <div class="filter-bar" style="align-items:flex-end;flex-wrap:wrap;gap:12px;">
              <div class="filter-group">
                <select class="form-select" id="ts-month">
                  ${Array.from({length:12}, (_,i)=>`<option value="${i+1}" ${i+1===5?'selected':''}>Tháng ${i+1}</option>`).join('')}
                </select>
                <select class="form-select" id="ts-year">
                  <option value="2025">2025</option>
                  <option value="2026" selected>2026</option>
                </select>
              </div>
              <div class="filter-group" style="display:flex;align-items:center;gap:8px;">
                <label class="form-label" style="margin:0;white-space:nowrap;">Ngày công chuẩn</label>
                <input type="number" class="form-input" id="ts-standard-days" value="26" min="1" max="31" step="1" style="width:90px;">
              </div>
              <div class="filter-group" style="margin-left:auto;display:flex;gap:8px;">
                <button class="btn btn--secondary btn--sm" id="ts-load-btn">
                  <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i> Tải bảng công
                </button>
                <button class="btn btn--primary btn--sm" id="ts-calc-btn">
                  <i data-lucide="calculator" style="width:14px;height:14px;"></i> Lưu & Tính lương
                </button>
              </div>
            </div>
            <p style="color:var(--text-muted);font-size:0.8rem;margin:8px 0 0;">
              Nhập số liệu chấm công rồi nhấn <strong>"Lưu &amp; Tính lương"</strong> để xem bảng lương. Ngày nghỉ không lương sẽ tự trừ vào ngày công thực tế.
            </p>
            <div class="table-container" style="margin-top:12px;" id="ts-table-container"></div>
          </div>
        </div>

        <!-- Payroll Tab -->
        <div class="tab-content" id="tab-payroll">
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
              <p style="text-align:center;color:var(--text-muted);padding:40px;">Nhấn "Tải bảng lương" để xem</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    this._renderEmployeeTable();

    document.getElementById('emp-search')?.addEventListener('input', ASMS.Utils.debounce(() => {
      this._renderEmployeeTable();
    }, 250));

    document.getElementById('emp-status-filter')?.addEventListener('change', () => {
      this._renderEmployeeTable();
    });

    const tabIds = ['employees', 'timesheet', 'payroll'];
    document.querySelectorAll('[data-tab]').forEach(tab => {
      if (!tab.classList.contains('tab-btn')) return;
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('tab-btn--active'));
        tab.classList.add('tab-btn--active');
        this._currentTab = tab.dataset.tab;
        tabIds.forEach(id => {
          document.getElementById('tab-' + id)?.classList.toggle('active', this._currentTab === id);
        });
        if (this._currentTab === 'timesheet') this._renderTimesheet();
      });
    });

    document.getElementById('emp-add-btn')?.addEventListener('click', () => this._showEmployeeModal());
    document.getElementById('emp-export-btn')?.addEventListener('click', () => this._exportToExcel());
    document.getElementById('payroll-load-btn')?.addEventListener('click', () => this._loadPayroll());
    document.getElementById('ts-load-btn')?.addEventListener('click', () => this._renderTimesheet());
    document.getElementById('ts-calc-btn')?.addEventListener('click', () => this._saveTimesheetAndCalc());
    document.getElementById('ts-month')?.addEventListener('change', () => this._renderTimesheet());
    document.getElementById('ts-year')?.addEventListener('change', () => this._renderTimesheet());
    document.getElementById('ts-standard-days')?.addEventListener('input', () => this._recalcTimesheetRatios());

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
        e.id.toLowerCase().includes(search) ||
        (e.position || '').toLowerCase().includes(search)
      );
    }
    if (status) {
      employees = employees.filter(e => e.status === status);
    }

    // Apply sort
    const col = this._sortCol;
    const dir = this._sortDir === 'asc' ? 1 : -1;
    employees.sort((a, b) => {
      let va = a[col] ?? '';
      let vb = b[col] ?? '';
      if (col === 'salary' || col === 'startDate') {
        va = col === 'salary' ? (a.salary || 0) : (a.startDate || '');
        vb = col === 'salary' ? (b.salary || 0) : (b.startDate || '');
      }
      if (typeof va === 'number') return dir * (va - vb);
      return dir * String(va).localeCompare(String(vb), 'vi');
    });

    return employees;
  },

  _sortIcon(col) {
    if (this._sortCol !== col) return '<i data-lucide="chevrons-up-down" style="width:12px;height:12px;opacity:0.35;vertical-align:middle;margin-left:3px;"></i>';
    return this._sortDir === 'asc'
      ? '<i data-lucide="chevron-up"   style="width:12px;height:12px;vertical-align:middle;margin-left:3px;color:var(--color-accent);"></i>'
      : '<i data-lucide="chevron-down" style="width:12px;height:12px;vertical-align:middle;margin-left:3px;color:var(--color-accent);"></i>';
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

  _renderEmployeeTable() {
    const container = document.getElementById('emp-table-view');
    if (!container) return;

    const employees = this._getFilteredEmployees();

    const thStyle = 'cursor:pointer;user-select:none;white-space:nowrap;';
    const cols = [
      { key: 'id',        label: 'Mã NV'       },
      { key: 'fullName',  label: 'Họ tên'       },
      { key: 'position',  label: 'Chức vụ'      },
      { key: 'department',label: 'Phòng ban'    },
      { key: 'email',     label: 'Email'         },
      { key: 'phone',     label: 'SĐT'          },
      { key: 'startDate', label: 'Ngày vào'     },
      { key: 'salary',    label: 'Lương cơ bản' },
      { key: 'status',    label: 'Trạng thái'   },
    ];

    const theadCols = cols.map(c =>
      `<th style="${thStyle}" data-sort="${c.key}">${c.label}${this._sortIcon(c.key)}</th>`
    ).join('') + '<th>Hành động</th>';

    const rows = employees.length === 0
      ? `<tr><td colspan="${cols.length + 1}" style="text-align:center;padding:40px;color:var(--text-muted);">Không tìm thấy nhân viên</td></tr>`
      : employees.map(emp => {
          const si   = this._getEmpStatusInfo(emp.status);
          const perf = this._getEmployeePerformance(emp.id);
          return `
            <tr>
              <td><strong>${emp.id}</strong></td>
              <td>
                <div style="display:flex;align-items:center;gap:8px;">
                  ${ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'sm')}
                  <div>
                    <div>${ASMS.Utils.escapeHtml(emp.fullName)}</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);">${perf.completed}/${perf.total} task · ${perf.onTimeRate}% đúng hạn</div>
                  </div>
                </div>
              </td>
              <td>${ASMS.Utils.escapeHtml(emp.position)}</td>
              <td>${ASMS.Utils.escapeHtml(emp.department || '')}</td>
              <td style="font-size:0.85rem;">${ASMS.Utils.escapeHtml(emp.email)}</td>
              <td style="font-size:0.85rem;">${ASMS.Utils.escapeHtml(emp.phone || '')}</td>
              <td style="white-space:nowrap;">${ASMS.Utils.formatDate(emp.startDate)}</td>
              <td style="text-align:right;white-space:nowrap;">${ASMS.Utils.formatCurrency(emp.salary)}</td>
              <td><span class="badge ${si.badge}">${si.label}</span></td>
              <td style="white-space:nowrap;">
                <div style="display:flex;gap:4px;align-items:center;">
                  <button class="btn btn--sm btn--secondary emp-tbl-edit-btn" data-id="${emp.id}" title="Chỉnh sửa">
                    <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
                  </button>
                  ${emp.status === 'pending_activation' ? `<button class="btn btn--xs btn--ghost emp-resend-btn" data-id="${emp.id}" style="font-size:0.7rem;color:var(--color-warning);border:1px solid var(--color-warning);border-radius:4px;padding:2px 6px;">Gửi lại</button>` : ''}
                  ${emp.status === 'active' ? `
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="on_leave" style="font-size:0.7rem;color:var(--color-info);border:1px solid var(--color-info);border-radius:4px;padding:2px 6px;" title="Tạm dừng">⏸</button>
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="resigned" style="font-size:0.7rem;color:var(--color-danger);border:1px solid var(--color-danger);border-radius:4px;padding:2px 6px;" title="Ngưng">🚫</button>
                  ` : ''}
                  ${emp.status === 'on_leave' ? `
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="active" style="font-size:0.7rem;color:var(--color-success);border:1px solid var(--color-success);border-radius:4px;padding:2px 6px;" title="Kích hoạt">✅</button>
                    <button class="btn btn--xs btn--ghost emp-status-btn" data-id="${emp.id}" data-status="resigned" style="font-size:0.7rem;color:var(--color-danger);border:1px solid var(--color-danger);border-radius:4px;padding:2px 6px;" title="Ngưng">🚫</button>
                  ` : ''}
                </div>
              </td>
            </tr>`;
        }).join('');

    container.innerHTML = `
      <div class="table-container">
        <table class="data-table">
          <thead><tr>${theadCols}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;

    // Sort click on headers
    container.querySelectorAll('th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.sort;
        if (this._sortCol === col) {
          this._sortDir = this._sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          this._sortCol = col;
          this._sortDir = 'asc';
        }
        this._renderEmployeeTable();
      });
    });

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

  _renderTimesheet() {
    const container = document.getElementById('ts-table-container');
    if (!container) return;

    const month = parseInt(document.getElementById('ts-month').value);
    const year  = parseInt(document.getElementById('ts-year').value);

    // Đồng bộ ngày công chuẩn đã lưu (nếu có) vào ô nhập
    const stdInput = document.getElementById('ts-standard-days');
    stdInput.value = ASMS.PayrollCalculator.getStandardDays(month, year);
    const standardDays = parseInt(stdInput.value) || ASMS.PayrollCalculator.DEFAULT_STANDARD_DAYS;

    const employees = ASMS.Store.getAll('employees')
      .filter(e => e.status !== 'resigned' && e.status !== 'pending_activation');

    if (employees.length === 0) {
      container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:40px;">Không có nhân viên để chấm công</p>`;
      return;
    }

    const inpStyle = 'padding:5px 8px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-card-bg);color:var(--color-text);text-align:right;';

    const rows = employees.map(emp => {
      const ts     = ASMS.PayrollCalculator.getTimesheet(emp.id, month, year);
      const actual = ts ? (ts.actualDays ?? standardDays) : standardDays;
      const ot     = ts ? (ts.otHours || 0) : 0;
      const unpaid = ts ? (ts.unpaidLeaveDays || 0) : 0;
      const adj    = ts ? (ts.adjustment || 0) : 0;
      const note   = ts ? (ts.note || '') : '';
      return `
        <tr data-emp-id="${emp.id}">
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              ${ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'sm')}
              <div>
                <div><strong>${ASMS.Utils.escapeHtml(emp.fullName)}</strong></div>
                <div style="font-size:0.75rem;color:var(--text-muted);">${ASMS.Utils.escapeHtml(emp.position)}</div>
              </div>
            </div>
          </td>
          <td style="text-align:center;"><input class="ts-actual" type="number" min="0" max="31" step="0.5" value="${actual}" style="${inpStyle}width:72px;"></td>
          <td style="text-align:center;"><input class="ts-ot" type="number" min="0" step="0.5" value="${ot}" style="${inpStyle}width:72px;"></td>
          <td style="text-align:center;"><input class="ts-unpaid" type="number" min="0" max="31" step="0.5" value="${unpaid}" style="${inpStyle}width:72px;"></td>
          <td style="text-align:center;"><input class="ts-adj" type="number" step="100000" value="${adj}" style="${inpStyle}width:130px;"></td>
          <td><input class="ts-note" type="text" value="${ASMS.Utils.escapeHtml(note)}" placeholder="..." style="${inpStyle}text-align:left;width:100%;min-width:140px;"></td>
        </tr>`;
    }).join('');

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Nhân viên</th>
            <th style="text-align:center;">Ngày công thực tế</th>
            <th style="text-align:center;">Giờ OT</th>
            <th style="text-align:center;">Nghỉ không lương</th>
            <th style="text-align:center;">Thưởng (+) / Phạt (−)</th>
            <th>Ghi chú</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;

    this._wireTimesheetInputs();
    if (window.lucide) lucide.createIcons();
  },

  _wireTimesheetInputs() {
    const getStd = () => parseFloat(document.getElementById('ts-standard-days')?.value)
      || ASMS.PayrollCalculator.DEFAULT_STANDARD_DAYS;
    document.querySelectorAll('#ts-table-container tbody tr').forEach(tr => {
      const unpaidInp = tr.querySelector('.ts-unpaid');
      const actualInp = tr.querySelector('.ts-actual');
      // Nhập ngày nghỉ không lương → tự trừ vào ngày công thực tế
      unpaidInp?.addEventListener('input', () => {
        actualInp.value = Math.max(0, getStd() - (parseFloat(unpaidInp.value) || 0));
      });
    });
  },

  _recalcTimesheetRatios() {
    const std = parseFloat(document.getElementById('ts-standard-days')?.value)
      || ASMS.PayrollCalculator.DEFAULT_STANDARD_DAYS;
    document.querySelectorAll('#ts-table-container tbody tr').forEach(tr => {
      const unpaid = parseFloat(tr.querySelector('.ts-unpaid')?.value) || 0;
      const actualInp = tr.querySelector('.ts-actual');
      if (actualInp) actualInp.value = Math.max(0, std - unpaid);
    });
  },

  _saveTimesheetAndCalc() {
    const month        = parseInt(document.getElementById('ts-month').value);
    const year         = parseInt(document.getElementById('ts-year').value);
    const standardDays = parseInt(document.getElementById('ts-standard-days').value)
      || ASMS.PayrollCalculator.DEFAULT_STANDARD_DAYS;

    const trs = document.querySelectorAll('#ts-table-container tbody tr');
    if (trs.length === 0) {
      ASMS.Utils.showNotification('Chưa có dữ liệu chấm công để lưu', 'warning');
      return;
    }

    trs.forEach(tr => {
      ASMS.PayrollCalculator.saveTimesheet(tr.dataset.empId, month, year, {
        standardDays,
        actualDays:      parseFloat(tr.querySelector('.ts-actual').value) || 0,
        otHours:         parseFloat(tr.querySelector('.ts-ot').value)     || 0,
        unpaidLeaveDays: parseFloat(tr.querySelector('.ts-unpaid').value) || 0,
        adjustment:      parseFloat(tr.querySelector('.ts-adj').value)    || 0,
        note:            tr.querySelector('.ts-note').value.trim()
      });
    });

    ASMS.ActivityLog?.log('Lưu bảng công', 'payroll', `Chấm công tháng ${month}/${year} cho ${trs.length} nhân viên`);
    ASMS.Utils.showNotification(`Đã lưu bảng công tháng ${month}/${year} — đang tính lương...`, 'success');

    // Chuyển sang tab Bảng lương với cùng kỳ và tính lại
    const payMonth = document.getElementById('payroll-month');
    const payYear  = document.getElementById('payroll-year');
    if (payMonth) payMonth.value = month;
    if (payYear)  payYear.value  = year;

    document.querySelector('.tab-btn[data-tab="payroll"]')?.click();
    this._loadPayroll();
  },

  _loadPayroll() {
    const month     = parseInt(document.getElementById('payroll-month').value);
    const year      = parseInt(document.getElementById('payroll-year').value);
    const container = document.getElementById('payroll-table-container');

    const summary = ASMS.PayrollCalculator.calculatePayrollSummary(month, year);
    const payrolls = summary.payrolls || [];

    if (payrolls.length === 0) {
      container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:40px;">Không có dữ liệu nhân viên để tính lương</p>`;
      return;
    }

    const fmtAdj = (v) => {
      if (!v) return '<span style="color:var(--text-muted);">0 ₫</span>';
      const color = v > 0 ? 'var(--color-success)' : 'var(--color-danger)';
      const sign  = v > 0 ? '+' : '−';
      return `<span style="color:${color};">${sign}${ASMS.Utils.formatCurrency(Math.abs(v))}</span>`;
    };

    const rows = payrolls.map(p => {
      const partial = p.actualDays !== p.standardDays;
      return `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            ${(() => { const emp = ASMS.Store.getById('employees', p.employeeId); return emp ? ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'sm') : ''; })()}
            <div>
              <div><strong>${ASMS.Utils.escapeHtml(p.employeeName)}</strong></div>
              <div style="font-size:0.75rem;color:var(--text-muted);">${ASMS.Utils.escapeHtml(p.position)}</div>
            </div>
          </div>
        </td>
        <td style="text-align:center;white-space:nowrap;">
          <span style="${partial ? 'color:var(--color-warning);font-weight:600;' : ''}">${p.actualDays}</span>
          <span style="color:var(--text-muted);">/ ${p.standardDays}</span>
        </td>
        <td style="text-align:right;" title="Lương hợp đồng: ${ASMS.Utils.formatCurrency(p.baseSalary)}">${ASMS.Utils.formatCurrency(p.proratedBase)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(p.proratedAllowances)}</td>
        <td style="text-align:right;${p.otPay ? 'color:var(--color-success);' : 'color:var(--text-muted);'}" title="${p.otHours} giờ OT × ${ASMS.PayrollCalculator.OT_RATE}">${p.otPay ? '+' + ASMS.Utils.formatCurrency(p.otPay) : '0 ₫'}</td>
        <td style="text-align:right;">${fmtAdj(p.adjustment)}</td>
        <td style="text-align:right;color:var(--color-danger);">-${ASMS.Utils.formatCurrency(p.socialInsurance)}</td>
        <td style="text-align:right;color:var(--color-danger);">-${ASMS.Utils.formatCurrency(p.incomeTax)}</td>
        <td style="text-align:right;">${ASMS.Utils.formatCurrency(p.totalBenefitCost)}</td>
        <td style="text-align:right;"><strong style="color:var(--color-success);">${ASMS.Utils.formatCurrency(p.netSalary)}</strong></td>
        <td style="text-align:right;"><strong style="color:var(--color-accent);">${ASMS.Utils.formatCurrency(p.grossSalary + p.totalBenefitCost)}</strong></td>
      </tr>`;
    }).join('');

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Nhân viên</th>
            <th style="text-align:center;">Ngày công</th>
            <th style="text-align:right;">Lương CB</th>
            <th style="text-align:right;">Phụ cấp</th>
            <th style="text-align:right;">Tăng ca</th>
            <th style="text-align:right;">Thưởng/Phạt</th>
            <th style="text-align:right;">BHXH (10.5%)</th>
            <th style="text-align:right;">Thuế TNCN</th>
            <th style="text-align:right;">Phúc lợi CT</th>
            <th style="text-align:right;">Thực lãnh</th>
            <th style="text-align:right;">CP Sử dụng LĐ</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr style="font-weight:600;border-top:2px solid var(--border-primary);">
            <td>TỔNG CỘNG (${payrolls.length} người)</td>
            <td></td>
            <td style="text-align:right;">${ASMS.Utils.formatCurrency(summary.totalProratedBase)}</td>
            <td style="text-align:right;">${ASMS.Utils.formatCurrency(summary.totalProratedAllowances)}</td>
            <td style="text-align:right;color:var(--color-success);">${summary.totalOtPay ? '+' + ASMS.Utils.formatCurrency(summary.totalOtPay) : '0 ₫'}</td>
            <td style="text-align:right;">${fmtAdj(summary.totalAdjustment)}</td>
            <td style="text-align:right;color:var(--color-danger);">-${ASMS.Utils.formatCurrency(summary.totalSocialInsurance)}</td>
            <td style="text-align:right;color:var(--color-danger);">-${ASMS.Utils.formatCurrency(summary.totalIncomeTax)}</td>
            <td style="text-align:right;">${ASMS.Utils.formatCurrency(summary.totalBenefitCost)}</td>
            <td style="text-align:right;color:var(--color-success);">${ASMS.Utils.formatCurrency(summary.totalNetSalary)}</td>
            <td style="text-align:right;color:var(--color-accent);">${ASMS.Utils.formatCurrency(summary.totalGrossSalary + summary.totalBenefitCost)}</td>
          </tr>
        </tfoot>
      </table>
      <p style="color:var(--text-muted);font-size:0.8rem;margin-top:8px;text-align:right;">
        Bảng lương tháng ${month}/${year} · Lương CB &amp; phụ cấp chia theo ngày công · CP Sử dụng LĐ = Lương phát + Phúc lợi công ty
      </p>`;

    if (window.lucide) lucide.createIcons();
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

  _exportPayrollExcel() {
    const month   = parseInt(document.getElementById('payroll-month')?.value || new Date().getMonth() + 1);
    const year    = parseInt(document.getElementById('payroll-year')?.value  || new Date().getFullYear());
    const summary = ASMS.PayrollCalculator.calculatePayrollSummary(month, year);
    const columns = [
      { label: 'Nhân viên',         key: 'employeeName'   },
      { label: 'Chức vụ',           key: 'position'        },
      { label: 'Ngày công chuẩn',   key: 'standardDays'    },
      { label: 'Ngày công thực tế', key: 'actualDays'      },
      { label: 'Lương CB HĐ',       key: 'baseSalary'      },
      { label: 'Lương CB thực tế',  key: 'proratedBase'    },
      { label: 'Phụ cấp',           key: 'proratedAllowances' },
      { label: 'Giờ OT',            key: 'otHours'         },
      { label: 'Lương OT',          key: 'otPay'           },
      { label: 'Thưởng/Phạt',       key: 'adjustment'      },
      { label: 'BHXH',              key: 'socialInsurance' },
      { label: 'Thuế TNCN',         key: 'incomeTax'       },
      { label: 'Phúc lợi CT',       key: 'totalBenefitCost'},
      { label: 'Thực lãnh',         key: 'netSalary'       },
      { label: 'CP Sử dụng LĐ',     value: p => p.grossSalary + p.totalBenefitCost }
    ];
    ASMS.Utils.exportToExcel(summary.payrolls || [], columns, `BangLuong_T${month}_${year}`);
  }
};
